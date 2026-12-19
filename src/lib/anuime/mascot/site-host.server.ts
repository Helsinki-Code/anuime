// Host side of the site builder: Supabase storage for builds, the Vercel
// Sandbox the agent works in, and Vercel hosting on <name>.sites.anuime.com.
// VERCEL_SITES_TOKEN is read here and nowhere else; it never reaches the
// sandbox, the agent or a tool response.

import { createHash } from "node:crypto";

import type { SupabaseClient } from "@supabase/supabase-js";

import type {
  AgentMessage,
  AgentTool,
  AgentUsage,
  DeployResult,
  SiteBuild,
  SiteBuildHost,
  Workspace,
} from "../../../../packages/mcp/src/site-build";

const env = process.env;

const TEAM = () => env.VERCEL_SITES_TEAM_ID || "team_yt8jdSR3qQRK6YN94ci4oIW1";
/** Sandboxes are billed to the AnUIme project; hosted sites get their own projects. */
const SANDBOX_PROJECT = () =>
  env.VERCEL_SITES_SANDBOX_PROJECT_ID ||
  env.VERCEL_PROJECT_ID ||
  "prj_MO6bnHYSjHgayzSQXPXAGOgzflbT";
export const SITES_DOMAIN = () => env.VERCEL_SITES_DOMAIN || "sites.anuime.com";
const HOME = "/vercel/sandbox";
const SANDBOX_TIMEOUT_MS = 45 * 60_000;

/** The sandbox may reach npm and AnUIme's registry, and nothing else. */
const SANDBOX_NETWORK = {
  allow: ["registry.npmjs.org", "*.npmjs.org", "anuime.com", "www.anuime.com"],
};

function token(): string {
  const value = env.VERCEL_SITES_TOKEN;
  if (!value) throw new Error("Missing VERCEL_SITES_TOKEN");
  return value;
}

const credentials = () => ({ token: token(), teamId: TEAM(), projectId: SANDBOX_PROJECT() });

// ---- Storage ----------------------------------------------------------------

type BuildRow = { build: SiteBuild };

export function siteBuildStore(db: () => SupabaseClient) {
  return {
    async saveBuild(build: SiteBuild) {
      await db()
        .from("site_builds")
        .upsert({
          id: build.id,
          owner: build.owner,
          plan: build.planId,
          status: build.status,
          build,
          lease_until: build.leaseUntil ?? null,
          created: build.createdAt,
          updated: build.updatedAt,
        })
        .throwOnError();
    },
    async getBuild(owner: string, buildId: string) {
      const { data } = await db()
        .from("site_builds")
        .select("build")
        .eq("id", buildId)
        .eq("owner", owner)
        .maybeSingle()
        .throwOnError();
      return (data as BuildRow | null)?.build;
    },
    async runningBuild(owner: string) {
      const { data } = await db()
        .from("site_builds")
        .select("build")
        .eq("owner", owner)
        .in("status", ["running", "paused", "needs_approval"])
        .limit(1)
        .maybeSingle()
        .throwOnError();
      return (data as BuildRow | null)?.build;
    },
    async buildsSince(owner: string | undefined, sinceIso: string) {
      let query = db()
        .from("site_builds")
        .select("*", { count: "exact", head: true })
        .gte("created", sinceIso);
      if (owner) query = query.eq("owner", owner);
      const { count } = await query.throwOnError();
      return count ?? 0;
    },
    async claimBuild(buildId: string, nowIso: string, leaseUntilIso: string) {
      const { data } = await db()
        .from("site_builds")
        .update({ lease_until: leaseUntilIso })
        .eq("id", buildId)
        .or(`lease_until.is.null,lease_until.lt.${nowIso}`)
        .select("id")
        .throwOnError();
      return (data ?? []).length > 0;
    },
  };
}

// ---- The agent with tools ---------------------------------------------------

type ChatProvider = { baseUrl: string; token: string; agentModel: string };

type ChatReply = {
  choices?: {
    message?: {
      content?: string | null;
      tool_calls?: { id: string; type?: string; function: { name: string; arguments: string } }[];
    };
  }[];
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
    prompt_tokens_details?: { cached_tokens?: number };
  };
};

function agentRequest(
  provider: ChatProvider,
  messages: readonly AgentMessage[],
  tools: readonly AgentTool[],
): Promise<Response> {
  return fetch(`${provider.baseUrl.replace(/\/+$/u, "")}/v1/chat/completions`, {
    method: "POST",
    headers: { Authorization: `Bearer ${provider.token}`, "Content-Type": "application/json" },
    body: JSON.stringify({
      model: provider.agentModel,
      max_tokens: 16_000,
      tools,
      tool_choice: "auto",
      messages: messages.map((message) =>
        message.role === "assistant" && message.tool_calls?.length && !message.content
          ? { ...message, content: null }
          : message,
      ),
    }),
    signal: AbortSignal.timeout(170_000),
  });
}

export async function agentTurnWith(
  provider: ChatProvider,
  messages: readonly AgentMessage[],
  tools: readonly AgentTool[],
): Promise<{ message: Extract<AgentMessage, { role: "assistant" }>; usage: AgentUsage }> {
  // A rate limit or a busy gateway is retried here a couple of times first
  // (honouring Retry-After, at most 20 s each); if it persists, the build
  // waits between polls instead of failing.
  let response: Response | undefined;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    response = await agentRequest(provider, messages, tools);
    if (response.status !== 429 && response.status < 500) break;
    if (attempt === 2) break;
    const header = Number(response.headers.get("retry-after"));
    const waitMs = Number.isFinite(header) && header > 0 ? header * 1000 : 5_000 * (attempt + 1);
    if (waitMs > 20_000) break;
    await new Promise((resolve) => setTimeout(resolve, waitMs));
  }
  if (!response?.ok) throw new Error(`Agent gateway answered ${response?.status ?? "nothing"}.`);
  const payload = (await response.json()) as ChatReply;
  const message = payload.choices?.[0]?.message;
  if (!message) throw new Error("Agent gateway answered without a message.");
  const toolCalls = (message.tool_calls ?? []).map((call) => ({
    id: call.id,
    type: "function" as const,
    function: { name: call.function.name, arguments: call.function.arguments ?? "{}" },
  }));
  return {
    message: {
      role: "assistant",
      content: message.content ?? "",
      ...(toolCalls.length > 0 ? { tool_calls: toolCalls } : {}),
    },
    usage: {
      inputTokens: payload.usage?.prompt_tokens ?? 0,
      cachedInputTokens: payload.usage?.prompt_tokens_details?.cached_tokens ?? 0,
      outputTokens: payload.usage?.completion_tokens ?? 0,
    },
  };
}

// ---- The sandbox ------------------------------------------------------------

async function openSandbox(name: string, create: boolean) {
  const { Sandbox } = await import("@vercel/sandbox");
  if (!create) return Sandbox.get({ name, ...credentials() });
  try {
    return await Sandbox.get({ name, ...credentials() });
  } catch {
    return Sandbox.create({
      name,
      timeout: SANDBOX_TIMEOUT_MS,
      resources: { vcpus: 2 },
      networkPolicy: SANDBOX_NETWORK,
      ...credentials(),
    });
  }
}

export async function sandboxWorkspace(name: string, create: boolean): Promise<Workspace> {
  const sandbox = await openSandbox(name, create);
  const abs = (path: string) => `${HOME}/${path.replace(/^\/+/u, "")}`;
  const run = async (cmd: string, args: string[], cwd?: string) => {
    const done = await sandbox.runCommand({ cmd, args, ...(cwd ? { cwd: abs(cwd) } : {}) });
    return { exitCode: done.exitCode, output: await done.output("both") };
  };
  const find = async (dir: string, all: boolean) => {
    const prune = all ? [] : ["-not", "-path", "*/node_modules/*", "-not", "-path", "*/dist/*"];
    const result = await run("find", [abs(dir), "-type", "f", ...prune]);
    if (result.exitCode !== 0) return [];
    const prefix = `${abs(dir).replace(/\/+$/u, "")}/`;
    return result.output
      .split("\n")
      .filter((line) => line.startsWith(prefix))
      .map((line) => line.slice(prefix.length))
      .toSorted();
  };
  return {
    async writeFiles(files) {
      await sandbox.writeFiles(
        files.map((file) => ({
          path: abs(file.path),
          content:
            typeof file.content === "string"
              ? Buffer.from(file.content)
              : Buffer.from(file.content),
        })),
      );
    },
    async readFile(path) {
      const buffer = await sandbox.readFileToBuffer({ path: abs(path) });
      return buffer ? buffer.toString("utf8") : undefined;
    },
    listFiles: (dir) => find(dir, false),
    run: (cmd, args, options) => run(cmd, args, options?.cwd),
    async readTree(dir) {
      const files = await find(dir, true);
      return Promise.all(
        files.map(async (path) => ({
          path,
          data: new Uint8Array(
            (await sandbox.readFileToBuffer({ path: abs(`${dir}/${path}`) })) ?? [],
          ),
        })),
      );
    },
    async stop() {
      await sandbox.stop().catch(() => undefined);
    },
  };
}

// ---- Hosting ----------------------------------------------------------------

async function vercel<T>(
  path: string,
  init: Omit<RequestInit, "headers"> & { headers?: Record<string, string> } = {},
): Promise<{ status: number; body: T }> {
  const url = new URL(`https://api.vercel.com${path}`);
  url.searchParams.set("teamId", TEAM());
  const response = await fetch(url, {
    ...init,
    headers: { Authorization: `Bearer ${token()}`, ...init.headers },
    signal: AbortSignal.timeout(60_000),
  });
  const text = await response.text();
  let body: unknown = {};
  try {
    body = text ? JSON.parse(text) : {};
  } catch {
    body = { raw: text.slice(0, 200) };
  }
  if (response.status >= 500)
    throw new Error(`Vercel API answered ${response.status} for ${path}.`);
  return { status: response.status, body: body as T };
}

const errorOf = (body: unknown) =>
  (body as { error?: { code?: string; message?: string } }).error ?? {};

async function ensureProject(name: string): Promise<string> {
  const found = await vercel<{ id?: string }>(`/v9/projects/${encodeURIComponent(name)}`);
  if (found.status === 200 && found.body.id) return found.body.id;
  const created = await vercel<{ id?: string }>("/v11/projects", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ name, framework: null }),
  });
  if (!created.body.id) {
    throw new Error(
      `Could not create the hosting project: ${errorOf(created.body).message ?? created.status}`,
    );
  }
  return created.body.id;
}

/** Attach <slug>.sites.anuime.com, or a suffixed name when another site already has it. */
async function ensureDomain(projectId: string, slug: string, buildId: string): Promise<string> {
  for (const candidate of [slug, `${slug}-${buildId.slice(0, 4)}`]) {
    const domain = `${candidate}.${SITES_DOMAIN()}`;
    const added = await vercel(`/v10/projects/${projectId}/domains`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: domain }),
    });
    if (added.status < 300) return domain;
    const { code } = errorOf(added.body);
    if (code === "domain_already_in_use" || added.status === 409) {
      const mine = await vercel<{ projectId?: string }>(
        `/v9/projects/${projectId}/domains/${domain}`,
      );
      if (mine.status === 200) return domain;
      continue;
    }
    throw new Error(`Could not attach ${domain}: ${errorOf(added.body).message ?? added.status}`);
  }
  throw new Error("Could not find a free site address.");
}

export async function deploySite(input: {
  slug: string;
  buildId: string;
  files: { path: string; data: Uint8Array }[];
}): Promise<DeployResult> {
  const projectName = `anuime-site-${input.slug}`.slice(0, 90);
  const projectId = await ensureProject(projectName);
  const manifest = [];
  for (const file of input.files) {
    const sha = createHash("sha1").update(file.data).digest("hex");
    const uploaded = await vercel("/v2/files", {
      method: "POST",
      headers: {
        "Content-Type": "application/octet-stream",
        "x-vercel-digest": sha,
        "Content-Length": String(file.data.byteLength),
      },
      body: Buffer.from(file.data),
    });
    if (uploaded.status >= 300)
      throw new Error(`Uploading ${file.path} failed (${uploaded.status}).`);
    manifest.push({ file: file.path, sha, size: file.data.byteLength });
  }
  const deployment = await vercel<{ id?: string; url?: string; readyState?: string }>(
    "/v13/deployments",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: projectName,
        project: projectId,
        target: "production",
        files: manifest,
        projectSettings: {
          framework: null,
          buildCommand: null,
          installCommand: null,
          outputDirectory: null,
        },
        meta: { anuimeBuild: input.buildId },
      }),
    },
  );
  if (!deployment.body.url) {
    throw new Error(
      `The deployment was refused: ${errorOf(deployment.body).message ?? deployment.status}`,
    );
  }
  const domain = await ensureDomain(projectId, input.slug, input.buildId);
  return {
    url: `https://${domain}`,
    deploymentUrl: deployment.body.url,
    ready: deployment.body.readyState === "READY",
  };
}

export async function deploymentReady(deploymentUrl: string): Promise<boolean> {
  const found = await vercel<{ readyState?: string; errorMessage?: string }>(
    `/v13/deployments/${encodeURIComponent(deploymentUrl)}`,
  );
  if (found.body.readyState === "ERROR" || found.body.readyState === "CANCELED") {
    throw new Error(`The deployment failed: ${found.body.errorMessage ?? found.body.readyState}`);
  }
  return found.body.readyState === "READY";
}

export function siteHost(
  db: () => SupabaseClient,
  agentTurn: SiteBuildHost["agentTurn"],
  gatewayReady: () => string[],
): SiteBuildHost {
  return {
    ...siteBuildStore(db),
    agentTurn,
    workspace: (name, { create }) => sandboxWorkspace(name, create),
    deploy: deploySite,
    deploymentReady,
    missingSettings: () =>
      Promise.resolve([
        ...gatewayReady(),
        ...(env.VERCEL_SITES_TOKEN ? [] : ["VERCEL_SITES_TOKEN"]),
      ]),
  };
}
