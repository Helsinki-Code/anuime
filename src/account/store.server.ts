/**
 * Supabase-backed storage for API keys and the MCP OAuth server, and the one function that
 * turns any bearer credential (API key or OAuth access token) into an account id.
 */
import { randomBytes } from "node:crypto";

import { createClient } from "@supabase/supabase-js";

import { digest, type OAuthStore } from "./oauth";

const env = process.env;

export function need(name: string) {
  const v = env[name];
  if (!v) throw new Error("Missing " + name);
  return v;
}

const connect = () =>
  createClient(need("VITE_SUPABASE_URL"), need("SUPABASE_SERVICE_ROLE_KEY"), {
    auth: { persistSession: false, autoRefreshToken: false },
  });
let cached: ReturnType<typeof connect> | undefined;
export function database() {
  return (cached ??= connect());
}

const SITE_HOSTS = new Set(["anuime.com", "www.anuime.com", "localhost", "127.0.0.1"]);

/**
 * The public origin used in OAuth metadata. It follows the host the client actually called, so a
 * connector added as anuime.com and one added as www.anuime.com each see their own address as the
 * resource (clients reject metadata whose resource differs from the URL they were given).
 */
export function siteOrigin(request?: Request) {
  if (request) {
    const url = new URL(request.url);
    const forwarded = request.headers.get("x-forwarded-host")?.split(",")[0]?.trim();
    const host = (forwarded || url.host).toLowerCase();
    const name = host.replace(/:\d+$/u, "");
    if (SITE_HOSTS.has(name))
      return (name === "localhost" || name === "127.0.0.1" ? "http://" : "https://") + host;
  }
  if (env.SHOP_ORIGIN) return env.SHOP_ORIGIN.replace(/\/$/u, "");
  return "https://anuime.com";
}

// ── API keys ───────────────────────────────────────────────────────────────────────

export const API_KEY_PREFIX = "anu_sk_";
export const MAX_KEYS = 20;

export function newApiKey() {
  const secret = API_KEY_PREFIX + randomBytes(30).toString("base64url");
  // The visible part identifies a key in the list without revealing it.
  return { secret, prefix: secret.slice(0, API_KEY_PREFIX.length + 6), digest: digest(secret) };
}

export type Credential = { owner: string; kind: "api_key" | "oauth"; id: string };

/**
 * Resolves a bearer value to its account. Accepts:
 * - OAuth access tokens (anu_oat_…) issued to MCP clients after browser sign-in;
 * - API keys (anu_sk_…) and registry tokens made before keys had names (64 hex chars).
 */
export async function resolveCredential(raw: string | undefined): Promise<Credential | undefined> {
  const value = raw?.trim();
  if (!value || value.length > 200) return undefined;
  const db = database();
  const hash = digest(value);
  const now = new Date().toISOString();
  if (value.startsWith("anu_oat_")) {
    const { data } = await db
      .from("oauth_grants")
      .select("id,owner,last_used")
      .eq("access_digest", hash)
      .is("revoked", null)
      .gt("access_expires", now)
      .maybeSingle()
      .throwOnError();
    if (!data) return undefined;
    await touch("oauth_grants", data.id, data.last_used);
    return { owner: data.owner, kind: "oauth", id: data.id };
  }
  const { data } = await db
    .from("account_api_keys")
    .select("id,owner,last_used")
    .eq("digest", hash)
    .is("revoked", null)
    .maybeSingle()
    .throwOnError();
  if (data) {
    await touch("account_api_keys", data.id, data.last_used);
    return { owner: data.owner, kind: "api_key", id: data.id };
  }
  return undefined;
}

/** Records last use at most every five minutes, so busy keys do not write on every call. */
async function touch(table: string, id: string, last: string | null) {
  if (last && Date.now() - Date.parse(last) < 5 * 60_000) return;
  await database()
    .from(table)
    .update({ last_used: new Date().toISOString() })
    .eq("id", id)
    .throwOnError();
}

// ── OAuth store ────────────────────────────────────────────────────────────────────

const iso = (ms: number) => new Date(ms).toISOString();
const ms = (value: string | null | undefined) => (value ? Date.parse(value) : undefined);

export function supabaseOAuthStore(): OAuthStore {
  const db = database();
  return {
    async saveClient(client) {
      await db
        .from("oauth_clients")
        .insert({ id: client.id, name: client.name, redirect_uris: client.redirectUris })
        .throwOnError();
    },
    async getClient(id) {
      if (!/^anuime_c_[A-Za-z0-9_-]{10,40}$/u.test(id)) return undefined;
      const { data } = await db
        .from("oauth_clients")
        .select("id,name,redirect_uris")
        .eq("id", id)
        .maybeSingle()
        .throwOnError();
      return data ? { id: data.id, name: data.name, redirectUris: data.redirect_uris } : undefined;
    },
    async saveCode(code) {
      await db
        .from("oauth_codes")
        .insert({
          digest: code.digest,
          client: code.client,
          owner: code.owner,
          redirect_uri: code.redirectUri,
          challenge: code.challenge,
          scope: code.scope,
          resource: code.resource ?? null,
          expires: iso(code.expires),
        })
        .throwOnError();
    },
    async takeCode(hash, now) {
      // The `used is null` filter makes the swap single-use even when two requests race.
      const { data } = await db
        .from("oauth_codes")
        .update({ used: iso(now) })
        .eq("digest", hash)
        .is("used", null)
        .select("*")
        .maybeSingle()
        .throwOnError();
      if (!data) return undefined;
      return {
        digest: data.digest,
        client: data.client,
        owner: data.owner,
        redirectUri: data.redirect_uri,
        challenge: data.challenge,
        scope: data.scope,
        resource: data.resource ?? undefined,
        expires: Date.parse(data.expires),
        used: now,
      };
    },
    async saveGrant(grant) {
      await db
        .from("oauth_grants")
        .insert({
          client: grant.client,
          owner: grant.owner,
          scope: grant.scope,
          access_digest: grant.accessDigest,
          access_expires: iso(grant.accessExpires),
          refresh_digest: grant.refreshDigest,
          refresh_expires: iso(grant.refreshExpires),
        })
        .throwOnError();
    },
    async grantByRefresh(hash) {
      const { data } = await db
        .from("oauth_grants")
        .select("*")
        .eq("refresh_digest", hash)
        .maybeSingle()
        .throwOnError();
      if (!data) return undefined;
      return {
        id: data.id,
        client: data.client,
        owner: data.owner,
        scope: data.scope,
        accessDigest: data.access_digest,
        accessExpires: Date.parse(data.access_expires),
        refreshDigest: data.refresh_digest,
        refreshExpires: Date.parse(data.refresh_expires),
        revoked: ms(data.revoked),
      };
    },
    async rotateGrant(id, next) {
      await db
        .from("oauth_grants")
        .update({
          access_digest: next.accessDigest,
          access_expires: iso(next.accessExpires),
          refresh_digest: next.refreshDigest,
          refresh_expires: iso(next.refreshExpires),
        })
        .eq("id", id)
        .throwOnError();
    },
    async revokeGrant(id) {
      await db
        .from("oauth_grants")
        .update({ revoked: iso(Date.now()) })
        .eq("id", id)
        .throwOnError();
    },
  };
}
