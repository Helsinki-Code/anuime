/** HTTP handlers for the MCP OAuth server and the sign-in gate in front of /mcp. */
import {
  approve,
  authorizationServerMetadata,
  checkAuthorize,
  denyUrl,
  digest,
  exchange,
  OAuthError,
  protectedResourceMetadata,
  registerClient,
  type AuthorizeParams,
} from "./oauth";
import { database, resolveCredential, siteOrigin, supabaseOAuthStore } from "./store.server";

const cors = {
  "access-control-allow-origin": "*",
  "access-control-allow-methods": "GET, POST, OPTIONS",
  "access-control-allow-headers": "authorization, content-type, mcp-protocol-version",
  "access-control-expose-headers": "www-authenticate",
};

const json = (data: unknown, status = 200, extra: Record<string, string> = {}) =>
  Response.json(data, {
    status,
    headers: { "cache-control": "no-store", ...cors, ...extra },
  });

export const preflight = () => new Response(null, { status: 204, headers: cors });

function failure(error: unknown) {
  if (error instanceof OAuthError)
    return json({ error: error.code, error_description: error.message }, error.status);
  console.error("OAuth failed", error instanceof Error ? error.name : "Unknown");
  return json({ error: "server_error", error_description: "Try again later." }, 503);
}

async function formBody(request: Request): Promise<Record<string, string | undefined>> {
  const text = await request.text();
  if (text.length > 10_000) throw new OAuthError("invalid_request", "Request too long.");
  if ((request.headers.get("content-type") || "").includes("application/json")) {
    const parsed: unknown = JSON.parse(text || "{}");
    if (!parsed || typeof parsed !== "object") return {};
    return Object.fromEntries(
      Object.entries(parsed).map(([k, v]) => [k, typeof v === "string" ? v : undefined]),
    );
  }
  return Object.fromEntries(new URLSearchParams(text));
}

// ── Discovery ─────────────────────────────────────────────────────────────────────

export const authorizationServer = (request: Request) =>
  json(authorizationServerMetadata(siteOrigin(request)), 200, {
    "cache-control": "public, max-age=3600",
  });

/** RFC 9728: `/.well-known/oauth-protected-resource/<path>` describes the resource at `<path>`. */
export function protectedResource(request: Request, path = "") {
  const resource = "/" + path.replace(/^\/+|\/+$/gu, "");
  return json(
    protectedResourceMetadata(siteOrigin(request), resource === "/" ? "/mcp" : resource),
    200,
    { "cache-control": "public, max-age=3600" },
  );
}

// ── Registration, token, revocation ───────────────────────────────────────────────

export async function register(request: Request) {
  try {
    const text = await request.text();
    if (text.length > 10_000) throw new OAuthError("invalid_client_metadata", "Request too long.");
    let body: unknown;
    try {
      body = JSON.parse(text);
    } catch {
      throw new OAuthError("invalid_client_metadata", "Send JSON.");
    }
    return json(await registerClient(supabaseOAuthStore(), body), 201);
  } catch (error) {
    return failure(error);
  }
}

export async function token(request: Request) {
  try {
    return json(await exchange(supabaseOAuthStore(), await formBody(request)));
  } catch (error) {
    return failure(error);
  }
}

/** RFC 7009: always 200, whether or not the token existed. */
export async function revoke(request: Request) {
  try {
    const form = await formBody(request);
    const value = form.token;
    if (value) {
      const column = value.startsWith("anu_ort_") ? "refresh_digest" : "access_digest";
      await database()
        .from("oauth_grants")
        .update({ revoked: new Date().toISOString() })
        .eq(column, digest(value))
        .throwOnError();
    }
    return json({});
  } catch (error) {
    if (error instanceof OAuthError) return failure(error);
    return json({});
  }
}

// ── The consent page's API (signed in with Supabase) ──────────────────────────────

async function signedIn(request: Request) {
  const bearer = request.headers.get("authorization")?.match(/^Bearer (.+)$/u)?.[1];
  if (!bearer) return undefined;
  const db = database();
  const {
    data: { user },
  } = await db.auth.getUser(bearer);
  if (!user?.email) return undefined;
  await db
    .from("shop_profiles")
    .upsert({ id: user.id, email: user.email.toLowerCase() })
    .throwOnError();
  return user;
}

const PARAMS = [
  "response_type",
  "client_id",
  "redirect_uri",
  "code_challenge",
  "code_challenge_method",
  "state",
  "scope",
  "resource",
] as const;

export async function consent(request: Request) {
  const noStore = { "cache-control": "private, no-store" };
  try {
    const body = await formBody(request);
    const params: AuthorizeParams = Object.fromEntries(
      PARAMS.map((k) => [k, body[k] || undefined]),
    );
    const store = supabaseOAuthStore();
    if (body.action === "describe") {
      const checked = await checkAuthorize(store, params);
      if (checked.error) return Response.json({ redirect: checked.error }, { headers: noStore });
      return Response.json(
        { client: checked.client.name, host: new URL(checked.redirectUri).host },
        { headers: noStore },
      );
    }
    const user = await signedIn(request);
    if (!user) return Response.json({ error: "Sign in first." }, { status: 401, headers: noStore });
    if (body.action === "deny") {
      const checked = await checkAuthorize(store, params);
      return Response.json(
        { redirect: checked.error ?? denyUrl(checked.redirectUri, params.state) },
        { headers: noStore },
      );
    }
    if (body.action === "approve")
      return Response.json(
        { redirect: await approve(store, user.id, params) },
        { headers: noStore },
      );
    return Response.json({ error: "Unknown action." }, { status: 400, headers: noStore });
  } catch (error) {
    if (error instanceof OAuthError)
      return Response.json({ error: error.message }, { status: 400, headers: noStore });
    console.error("Consent failed", error instanceof Error ? error.name : "Unknown");
    return Response.json(
      { error: "Sign-in is unavailable right now. Try again in a minute." },
      { status: 503, headers: noStore },
    );
  }
}

// ── The gate in front of /mcp and /mcp/account ────────────────────────────────────

function challenge(request: Request, resourcePath: string, error?: string) {
  const origin = siteOrigin(request);
  const parts = [
    `Bearer resource_metadata="${origin}/.well-known/oauth-protected-resource${resourcePath}"`,
    `scope="mcp"`,
  ];
  if (error) parts.push(`error="${error}"`);
  return json(
    {
      jsonrpc: "2.0",
      error: {
        code: -32001,
        message:
          error === "invalid_token"
            ? "This AnUIme sign-in or API key has expired or was revoked. Connect again."
            : "Sign in to AnUIme to use this MCP server.",
      },
      id: null,
    },
    401,
    { "www-authenticate": parts.join(", ") },
  );
}

/**
 * - /mcp works without sign-in (free tools). A bearer it cannot read gets 401, so clients that
 *   hold an expired OAuth token refresh it instead of silently losing the account.
 * - /mcp/account always needs sign-in: no bearer gets 401 + the metadata link, which is what makes
 *   Claude, Cursor and VS Code open the browser sign-in.
 */
export async function gateMcp(
  request: Request,
  resourcePath: "/mcp" | "/mcp/account",
  handle: (request: Request) => Promise<Response>,
) {
  if (request.method === "OPTIONS") return preflight();
  // A person who pastes the server address into a browser gets the setup page, not a bare 405.
  // MCP clients never ask for HTML (they send JSON or text/event-stream), so they still get 405.
  const accept = request.headers.get("accept") || "";
  if (
    request.method === "GET" &&
    accept.includes("text/html") &&
    !accept.includes("text/event-stream")
  )
    return Response.redirect(new URL("/account/connect", request.url).href, 302);
  const header = request.headers.get("authorization");
  const bearer = header?.match(/^Bearer\s+(.+)$/iu)?.[1];
  if (request.method === "POST") {
    if (!bearer) {
      if (resourcePath === "/mcp/account") return challenge(request, resourcePath);
    } else {
      let valid = false;
      try {
        valid = !!(await resolveCredential(bearer));
      } catch (error) {
        // Without the database the free tools still work; paid tools report it themselves.
        console.error("Credential lookup failed", error instanceof Error ? error.name : "Unknown");
        valid = true;
      }
      if (!valid) return challenge(request, resourcePath, "invalid_token");
    }
  }
  const response = await handle(request);
  const headers = new Headers(response.headers);
  for (const [k, v] of Object.entries(cors)) if (!headers.has(k)) headers.set(k, v);
  return new Response(response.body, { status: response.status, headers });
}
