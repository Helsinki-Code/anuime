/**
 * OAuth 2.1 authorization server for the AnUIme MCP connector.
 *
 * MCP clients (Claude, Cursor, VS Code…) register themselves (RFC 7591), send the person to
 * /oauth/authorize to sign in and click Allow, then swap the code for tokens with PKCE (S256).
 * Tokens are opaque random strings; only their SHA-256 digests are stored.
 *
 * Everything here is storage-agnostic so it can be tested with an in-memory store.
 */
import { createHash, randomBytes } from "node:crypto";

export const ACCESS_TOKEN_SECONDS = 60 * 60;
export const REFRESH_TOKEN_SECONDS = 60 * 60 * 24 * 60;
export const CODE_SECONDS = 5 * 60;
export const MCP_SCOPE = "mcp";

export const digest = (value: string) => createHash("sha256").update(value).digest("hex");
const token = (prefix: string) => prefix + randomBytes(32).toString("base64url");

export type OAuthClient = { id: string; name: string; redirectUris: string[] };
export type OAuthCode = {
  digest: string;
  client: string;
  owner: string;
  redirectUri: string;
  challenge: string;
  scope: string;
  resource?: string;
  expires: number;
  used?: number;
};
export type OAuthGrant = {
  id: string;
  client: string;
  owner: string;
  accessDigest: string;
  accessExpires: number;
  refreshDigest: string;
  refreshExpires: number;
  scope: string;
  revoked?: number;
};

export interface OAuthStore {
  saveClient(client: OAuthClient): Promise<void>;
  getClient(id: string): Promise<OAuthClient | undefined>;
  saveCode(code: OAuthCode): Promise<void>;
  /** Marks the code used and returns it, or undefined when it was already used or never existed. */
  takeCode(digest: string, now: number): Promise<OAuthCode | undefined>;
  saveGrant(grant: Omit<OAuthGrant, "id">): Promise<void>;
  grantByRefresh(digest: string): Promise<OAuthGrant | undefined>;
  /** Replaces both token digests in place, so one connection stays one row. */
  rotateGrant(
    id: string,
    next: Pick<OAuthGrant, "accessDigest" | "accessExpires" | "refreshDigest" | "refreshExpires">,
  ): Promise<void>;
  revokeGrant(id: string): Promise<void>;
}

export class OAuthError extends Error {
  constructor(
    readonly code: string,
    message: string,
    readonly status = 400,
  ) {
    super(message);
  }
}

// ── Redirect URIs ─────────────────────────────────────────────────────────────────

const LOOPBACK = new Set(["localhost", "127.0.0.1", "[::1]"]);

/** https anywhere, http only on loopback, or a native app's private scheme (cursor://…). */
export function validRedirectUri(value: string): boolean {
  if (value.length > 500) return false;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  if (url.hash || url.username || url.password) return false;
  if (url.protocol === "https:") return true;
  if (url.protocol === "http:") return LOOPBACK.has(url.hostname);
  // Private-use schemes (RFC 8252 7.1) contain a dot or are app names; never script schemes.
  return (
    /^[a-z][a-z0-9+.-]{1,40}:$/u.test(url.protocol) &&
    !["javascript:", "data:", "file:", "vbscript:", "blob:", "about:"].includes(url.protocol)
  );
}

/** Exact match, except a loopback redirect may use any port (RFC 8252 7.3). */
export function redirectMatches(registered: string[], requested: string): boolean {
  if (registered.includes(requested)) return true;
  let asked: URL;
  try {
    asked = new URL(requested);
  } catch {
    return false;
  }
  if (asked.protocol !== "http:" || !LOOPBACK.has(asked.hostname)) return false;
  return registered.some((r) => {
    try {
      const known = new URL(r);
      return (
        known.protocol === "http:" &&
        known.hostname === asked.hostname &&
        known.pathname === asked.pathname &&
        known.search === asked.search
      );
    } catch {
      return false;
    }
  });
}

// ── PKCE ───────────────────────────────────────────────────────────────────────────

export function s256(verifier: string) {
  return createHash("sha256").update(verifier).digest("base64url");
}
const VERIFIER = /^[A-Za-z0-9\-._~]{43,128}$/u;
const CHALLENGE = /^[A-Za-z0-9\-_]{43}$/u;

// ── Registration (RFC 7591) ───────────────────────────────────────────────────────

export async function registerClient(store: OAuthStore, body: unknown) {
  const input = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const uris = input.redirect_uris;
  if (
    !Array.isArray(uris) ||
    !uris.length ||
    uris.length > 10 ||
    !uris.every((u) => typeof u === "string" && validRedirectUri(u))
  )
    throw new OAuthError("invalid_redirect_uri", "Send one to ten valid redirect_uris.");
  const method = input.token_endpoint_auth_method;
  if (method !== undefined && method !== "none")
    throw new OAuthError(
      "invalid_client_metadata",
      "Only public clients are supported (token_endpoint_auth_method none).",
    );
  const grants = input.grant_types;
  if (
    grants !== undefined &&
    (!Array.isArray(grants) ||
      grants.some((g) => g !== "authorization_code" && g !== "refresh_token"))
  )
    throw new OAuthError("invalid_client_metadata", "Unsupported grant_types.");
  const rawName = typeof input.client_name === "string" ? input.client_name : "";
  // Client names are shown on the consent screen: keep them short and plain.
  const name =
    rawName
      .replace(/[\p{Cc}<>]/gu, "")
      .trim()
      .slice(0, 60) || "MCP client";
  const client: OAuthClient = {
    id: "anuime_c_" + randomBytes(18).toString("base64url"),
    name,
    redirectUris: uris as string[],
  };
  await store.saveClient(client);
  return {
    client_id: client.id,
    client_id_issued_at: Math.floor(Date.now() / 1000),
    client_name: client.name,
    redirect_uris: client.redirectUris,
    grant_types: ["authorization_code", "refresh_token"],
    response_types: ["code"],
    token_endpoint_auth_method: "none",
  };
}

// ── Authorization request ─────────────────────────────────────────────────────────

export type AuthorizeParams = {
  response_type?: string;
  client_id?: string;
  redirect_uri?: string;
  code_challenge?: string;
  code_challenge_method?: string;
  state?: string;
  scope?: string;
  resource?: string;
};

/**
 * Checks an authorization request. Errors that happen before the redirect URI is trusted are
 * shown on the page; the rest go back to the client as `?error=`.
 */
export async function checkAuthorize(store: OAuthStore, params: AuthorizeParams) {
  const client = params.client_id ? await store.getClient(params.client_id) : undefined;
  if (!client)
    throw new OAuthError(
      "invalid_client",
      "This app is not registered with AnUIme. Remove the connector and add it again.",
    );
  const redirectUri =
    params.redirect_uri || (client.redirectUris.length === 1 ? client.redirectUris[0] : "");
  if (!redirectUri || !redirectMatches(client.redirectUris, redirectUri))
    throw new OAuthError(
      "invalid_request",
      "The app sent a return address it did not register. Remove the connector and add it again.",
    );
  const back = (error: string, description: string) => {
    const url = new URL(redirectUri);
    url.searchParams.set("error", error);
    url.searchParams.set("error_description", description);
    if (params.state) url.searchParams.set("state", params.state);
    return url.href;
  };
  if (params.response_type !== "code")
    return {
      client,
      redirectUri,
      error: back("unsupported_response_type", "Use response_type=code."),
    };
  if (params.code_challenge_method !== "S256" || !CHALLENGE.test(params.code_challenge || ""))
    return { client, redirectUri, error: back("invalid_request", "PKCE with S256 is required.") };
  const scopes = (params.scope || MCP_SCOPE).split(/\s+/u).filter(Boolean);
  if (scopes.some((s) => s !== MCP_SCOPE))
    return { client, redirectUri, error: back("invalid_scope", "The only scope is mcp.") };
  return { client, redirectUri, error: undefined };
}

export function denyUrl(redirectUri: string, state?: string) {
  const url = new URL(redirectUri);
  url.searchParams.set("error", "access_denied");
  url.searchParams.set("error_description", "The person declined.");
  if (state) url.searchParams.set("state", state);
  return url.href;
}

/** The person clicked Allow: store a one-time code and return where to send them. */
export async function approve(
  store: OAuthStore,
  owner: string,
  params: AuthorizeParams,
  now = Date.now(),
) {
  const checked = await checkAuthorize(store, params);
  if (checked.error) return checked.error;
  const code = token("anu_code_");
  await store.saveCode({
    digest: digest(code),
    client: checked.client.id,
    owner,
    redirectUri: checked.redirectUri,
    challenge: params.code_challenge as string,
    scope: MCP_SCOPE,
    resource: params.resource,
    expires: now + CODE_SECONDS * 1000,
  });
  const url = new URL(checked.redirectUri);
  url.searchParams.set("code", code);
  if (params.state) url.searchParams.set("state", params.state);
  return url.href;
}

// ── Token endpoint ────────────────────────────────────────────────────────────────

function issue(now: number) {
  const access = token("anu_oat_"),
    refresh = token("anu_ort_");
  return {
    access,
    refresh,
    stored: {
      accessDigest: digest(access),
      accessExpires: now + ACCESS_TOKEN_SECONDS * 1000,
      refreshDigest: digest(refresh),
      refreshExpires: now + REFRESH_TOKEN_SECONDS * 1000,
    },
  };
}

const tokenResponse = (access: string, refresh: string) => ({
  access_token: access,
  token_type: "Bearer",
  expires_in: ACCESS_TOKEN_SECONDS,
  refresh_token: refresh,
  scope: MCP_SCOPE,
});

export async function exchange(
  store: OAuthStore,
  form: Record<string, string | undefined>,
  now = Date.now(),
) {
  if (form.grant_type === "authorization_code") {
    const { code, code_verifier: verifier, client_id: clientId, redirect_uri: redirectUri } = form;
    if (!code || !verifier || !clientId)
      throw new OAuthError("invalid_request", "Send code, code_verifier and client_id.");
    if (!VERIFIER.test(verifier)) throw new OAuthError("invalid_grant", "Bad code_verifier.");
    const stored = await store.takeCode(digest(code), now);
    if (
      !stored ||
      stored.expires < now ||
      stored.client !== clientId ||
      (redirectUri !== undefined && redirectUri !== stored.redirectUri) ||
      s256(verifier) !== stored.challenge
    )
      throw new OAuthError("invalid_grant", "The code is invalid, used or expired.");
    const next = issue(now);
    await store.saveGrant({
      client: clientId,
      owner: stored.owner,
      scope: stored.scope,
      ...next.stored,
    });
    return tokenResponse(next.access, next.refresh);
  }
  if (form.grant_type === "refresh_token") {
    const refresh = form.refresh_token;
    if (!refresh) throw new OAuthError("invalid_request", "Send refresh_token.");
    const grant = await store.grantByRefresh(digest(refresh));
    if (!grant || grant.revoked || grant.refreshExpires < now)
      throw new OAuthError("invalid_grant", "The refresh token is invalid or expired.");
    if (form.client_id && form.client_id !== grant.client)
      throw new OAuthError("invalid_grant", "The refresh token belongs to another client.");
    const next = issue(now);
    await store.rotateGrant(grant.id, next.stored);
    return tokenResponse(next.access, next.refresh);
  }
  throw new OAuthError("unsupported_grant_type", "Use authorization_code or refresh_token.");
}

// ── Discovery documents ───────────────────────────────────────────────────────────

export function authorizationServerMetadata(origin: string) {
  return {
    issuer: origin,
    authorization_endpoint: origin + "/oauth/authorize",
    token_endpoint: origin + "/oauth/token",
    registration_endpoint: origin + "/oauth/register",
    revocation_endpoint: origin + "/oauth/revoke",
    response_types_supported: ["code"],
    grant_types_supported: ["authorization_code", "refresh_token"],
    code_challenge_methods_supported: ["S256"],
    token_endpoint_auth_methods_supported: ["none"],
    revocation_endpoint_auth_methods_supported: ["none"],
    scopes_supported: [MCP_SCOPE],
    service_documentation: origin + "/docs/mcp-sign-in",
  };
}

export function protectedResourceMetadata(origin: string, resourcePath: string) {
  return {
    resource: origin + resourcePath,
    authorization_servers: [origin],
    scopes_supported: [MCP_SCOPE],
    bearer_methods_supported: ["header"],
    resource_name: "AnUIme MCP",
    resource_documentation: origin + "/docs/mcp-sign-in",
  };
}
