import { randomBytes } from "node:crypto";

import { describe, expect, it } from "vitest";

import {
  approve,
  checkAuthorize,
  exchange,
  OAuthError,
  redirectMatches,
  registerClient,
  s256,
  validRedirectUri,
  type OAuthClient,
  type OAuthCode,
  type OAuthGrant,
  type OAuthStore,
} from "./oauth";

const done = <T>(value: T) => Promise.resolve(value);

function memoryStore() {
  const clients = new Map<string, OAuthClient>();
  const codes = new Map<string, OAuthCode>();
  const grants: OAuthGrant[] = [];
  const store: OAuthStore = {
    saveClient: (c) => done(void clients.set(c.id, c)),
    getClient: (id) => done(clients.get(id)),
    saveCode: (c) => done(void codes.set(c.digest, c)),
    takeCode: (d, now) => {
      const c = codes.get(d);
      if (!c || c.used) return done(undefined);
      c.used = now;
      return done(c);
    },
    saveGrant: (g) => done(void grants.push({ ...g, id: String(grants.length + 1) })),
    grantByRefresh: (d) => done(grants.find((g) => g.refreshDigest === d)),
    rotateGrant: (id, next) => {
      const g = grants.find((x) => x.id === id);
      if (g) Object.assign(g, next);
      return done(undefined);
    },
    revokeGrant: (id) => {
      const g = grants.find((x) => x.id === id);
      if (g) g.revoked = Date.now();
      return done(undefined);
    },
  };
  return { store, grants };
}

const verifier = randomBytes(40).toString("base64url");
const challenge = s256(verifier);

async function setup() {
  const memory = memoryStore();
  const reg = await registerClient(memory.store, {
    client_name: "Claude <script>",
    redirect_uris: ["https://claude.ai/api/mcp/auth_callback"],
    token_endpoint_auth_method: "none",
  });
  const params = {
    response_type: "code",
    client_id: reg.client_id,
    redirect_uri: "https://claude.ai/api/mcp/auth_callback",
    code_challenge: challenge,
    code_challenge_method: "S256",
    state: "xyz",
    resource: "https://anuime.com/mcp/account",
  };
  return { ...memory, reg, params };
}

describe("redirect URIs", () => {
  it("accepts https, loopback http and private app schemes", () => {
    expect(validRedirectUri("https://claude.ai/api/mcp/auth_callback")).toBe(true);
    expect(validRedirectUri("http://127.0.0.1:33418/callback")).toBe(true);
    expect(validRedirectUri("cursor://anysphere.cursor-retrieval/oauth/callback")).toBe(true);
    expect(validRedirectUri("vscode://vscode.github-authentication/did-authenticate")).toBe(true);
  });
  it("refuses plain http, script schemes and fragments", () => {
    expect(validRedirectUri("http://evil.example/cb")).toBe(false);
    expect(validRedirectUri("javascript:alert(1)")).toBe(false);
    expect(validRedirectUri("data:text/html,hi")).toBe(false);
    expect(validRedirectUri("https://claude.ai/cb#x")).toBe(false);
  });
  it("lets loopback redirects change port only", () => {
    const known = ["http://127.0.0.1/callback"];
    expect(redirectMatches(known, "http://127.0.0.1:5555/callback")).toBe(true);
    expect(redirectMatches(known, "http://127.0.0.1:5555/other")).toBe(false);
    expect(redirectMatches(["https://a.example/cb"], "https://a.example/cb2")).toBe(false);
  });
});

describe("registration", () => {
  it("strips markup from client names and refuses confidential clients", async () => {
    const { reg } = await setup();
    expect(reg.client_name).toBe("Claude script");
    await expect(
      registerClient(memoryStore().store, {
        redirect_uris: ["https://a.example/cb"],
        token_endpoint_auth_method: "client_secret_basic",
      }),
    ).rejects.toBeInstanceOf(OAuthError);
  });
});

describe("authorization code flow", () => {
  it("issues tokens for the right verifier, once", async () => {
    const { store, params, reg, grants } = await setup();
    const redirect = new URL(await approve(store, "owner-1", params));
    expect(redirect.origin + redirect.pathname).toBe(params.redirect_uri);
    expect(redirect.searchParams.get("state")).toBe("xyz");
    const code = redirect.searchParams.get("code") as string;

    const tokens = await exchange(store, {
      grant_type: "authorization_code",
      code,
      code_verifier: verifier,
      client_id: reg.client_id,
      redirect_uri: params.redirect_uri,
    });
    expect(tokens.access_token.startsWith("anu_oat_")).toBe(true);
    expect(tokens.token_type).toBe("Bearer");
    expect(grants[0].owner).toBe("owner-1");

    await expect(
      exchange(store, {
        grant_type: "authorization_code",
        code,
        code_verifier: verifier,
        client_id: reg.client_id,
      }),
    ).rejects.toMatchObject({ code: "invalid_grant" });
  });

  it("refuses a wrong verifier", async () => {
    const { store, params, reg } = await setup();
    const code = new URL(await approve(store, "o", params)).searchParams.get("code") as string;
    await expect(
      exchange(store, {
        grant_type: "authorization_code",
        code,
        code_verifier: randomBytes(40).toString("base64url"),
        client_id: reg.client_id,
      }),
    ).rejects.toMatchObject({ code: "invalid_grant" });
  });

  it("refuses an expired code", async () => {
    const { store, params, reg } = await setup();
    const code = new URL(await approve(store, "o", params, 0)).searchParams.get("code") as string;
    await expect(
      exchange(store, {
        grant_type: "authorization_code",
        code,
        code_verifier: verifier,
        client_id: reg.client_id,
      }),
    ).rejects.toMatchObject({ code: "invalid_grant" });
  });

  it("sends protocol errors back to the client, not to the page", async () => {
    const { store, params } = await setup();
    const checked = await checkAuthorize(store, { ...params, code_challenge_method: "plain" });
    expect(checked.error).toContain("error=invalid_request");
    expect(checked.error).toContain("state=xyz");
    await expect(
      checkAuthorize(store, { ...params, redirect_uri: "https://evil.example/cb" }),
    ).rejects.toBeInstanceOf(OAuthError);
  });

  it("rotates refresh tokens and rejects the old one", async () => {
    const { store, params, reg } = await setup();
    const code = new URL(await approve(store, "o", params)).searchParams.get("code") as string;
    const first = await exchange(store, {
      grant_type: "authorization_code",
      code,
      code_verifier: verifier,
      client_id: reg.client_id,
    });
    const second = await exchange(store, {
      grant_type: "refresh_token",
      refresh_token: first.refresh_token,
      client_id: reg.client_id,
    });
    expect(second.refresh_token).not.toBe(first.refresh_token);
    await expect(
      exchange(store, { grant_type: "refresh_token", refresh_token: first.refresh_token }),
    ).rejects.toMatchObject({ code: "invalid_grant" });
  });
});

describe("MCP gate in a browser", () => {
  it("sends a browser GET to the setup page and keeps 405 for MCP clients", async () => {
    const { gateMcp } = await import("./oauth.server");
    const handle = () => Promise.resolve(new Response(null, { status: 405 }));
    const browser = await gateMcp(
      new Request("https://anuime.com/mcp/account", { headers: { accept: "text/html,*/*" } }),
      "/mcp/account",
      handle,
    );
    expect(browser.status).toBe(302);
    expect(browser.headers.get("location")).toBe("https://anuime.com/account/connect");
    const client = await gateMcp(
      new Request("https://anuime.com/mcp/account", { headers: { accept: "text/event-stream" } }),
      "/mcp/account",
      handle,
    );
    expect(client.status).toBe(405);
  });
});

describe("siteOrigin", () => {
  it("follows the host the client called", async () => {
    const { siteOrigin } = await import("./store.server");
    expect(siteOrigin(new Request("https://anuime.com/mcp/account"))).toBe("https://anuime.com");
    expect(siteOrigin(new Request("https://www.anuime.com/mcp/account"))).toBe(
      "https://www.anuime.com",
    );
    expect(siteOrigin(new Request("http://localhost:5199/x"))).toBe("http://localhost:5199");
    expect(siteOrigin(new Request("https://evil.example/x"))).not.toBe("https://evil.example");
  });
});
