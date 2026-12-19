// Site builder step 2: AnUIme's own agent builds the approved site inside an
// isolated Vercel Sandbox, AnUIme checks it, and AnUIme hosts it.
//
// Everything here is host-independent. The host (src/lib/anuime/mascot)
// supplies the sandbox, the agent model, storage and deployment through
// SiteBuildHost, so the loop is unit-tested with fakes.
//
// Each poll advances the build by one bounded slice, like Make Mascot jobs,
// so no request ever runs past the function time limit.

import type { CharacterId } from "./schema.js";
import { SITE_RATES, type SitePlan } from "./site-plan.js";
import { pageComponentName, STARTER_DIR, STARTER_MARKER } from "./site-starter.js";

// ---- Agent and workspace contracts ---------------------------------------

export type ToolCall = {
  id: string;
  type: "function";
  function: { name: string; arguments: string };
};

export type AgentMessage =
  | { role: "system" | "user"; content: string }
  | { role: "assistant"; content: string; tool_calls?: ToolCall[] }
  | { role: "tool"; content: string; tool_call_id: string };

export type AgentUsage = { inputTokens: number; cachedInputTokens: number; outputTokens: number };

export type AgentTool = {
  type: "function";
  function: { name: string; description: string; parameters: Record<string, unknown> };
};

export type CommandResult = { exitCode: number; output: string };

/** The sandbox, seen from AnUIme's server. Paths are relative to the sandbox home. */
export type Workspace = {
  writeFiles(files: { path: string; content: string | Uint8Array }[]): Promise<void>;
  readFile(path: string): Promise<string | undefined>;
  /** Files under a directory, relative to it, without node_modules or dist. */
  listFiles(dir: string): Promise<string[]>;
  run(cmd: string, args: string[], options?: { cwd?: string }): Promise<CommandResult>;
  /** Every file under a directory, for deployment. */
  readTree(dir: string): Promise<{ path: string; data: Uint8Array }[]>;
  /** Stop the sandbox. Its files are kept for refinements. */
  stop(): Promise<void>;
};

export type DeployResult = {
  /** The site's permanent address, on <name>.sites.anuime.com. */
  url: string;
  /** The address of this exact deployment. */
  deploymentUrl: string;
  ready: boolean;
};

export type SiteImage = {
  slotId: string;
  route: string;
  section: string;
  kind: string;
  placement: string;
  aspectRatio: string;
  status: "pending" | "delivered" | "flagged" | "failed";
  webpUrl?: string;
  alt?: string;
  sizePx?: number;
};

export type SiteBuildStatus =
  | "running"
  | "paused"
  | "needs_approval"
  | "delivered"
  | "failed"
  | "stopped";

export type SiteBuildPhase = "setup" | "coding" | "checking" | "images" | "deploying" | "done";

export type SiteBuild = {
  id: string;
  owner: string;
  planId: string;
  character: CharacterId;
  slug: string;
  status: SiteBuildStatus;
  phase: SiteBuildPhase;
  /** Index of the next setup command. */
  setupStep: number;
  sandbox: string;
  messages: AgentMessage[];
  turns: number;
  /** How many times the checks sent the agent back to fix something. */
  fixRounds: number;
  usage: AgentUsage & { sandboxMs: number };
  /** Credits held for agent work and sandbox time (images are billed by Make Mascot). */
  cap: number;
  mascotPlanId?: string;
  mascotJobId?: string;
  images: SiteImage[];
  /** Image URLs last written into the project, so a change triggers a rebuild. */
  imagesWritten?: string;
  activity: string[];
  url?: string;
  deploymentUrl?: string;
  charged?: number;
  error?: string;
  /** A slice holds the build until this time, so overlapping polls never run it twice. */
  leaseUntil?: string;
  /** After a temporary problem, the build continues at this time. */
  retryAt?: string;
  /** Temporary problems in a row, for the back-off. */
  waits?: number;
  /** How many times a stopped build was resumed; ledger entries of each round carry it. */
  resumes?: number;
  createdAt: string;
  updatedAt: string;
};

/** A slice stopped by an error, carrying the build as far as the slice got. */
export class BuildSliceError extends Error {
  constructor(
    readonly reason: unknown,
    readonly build: SiteBuild,
  ) {
    super(reason instanceof Error ? reason.message : String(reason));
  }
}

/**
 * A problem that goes away by waiting: the AI provider's rate limit (429), an
 * overloaded or briefly unavailable gateway (5xx), a dropped connection or a
 * timeout. The build waits and continues by itself; it never fails for these.
 */
export function isTemporaryBuildProblem(message: string): boolean {
  return /\b(429|5\d\d)\b|rate.?limit|too many requests|overloaded|ECONN|ETIMEDOUT|fetch failed|socket|timed? ?out|aborted/iu.test(
    message,
  );
}

export type SiteBuildHost = {
  saveBuild(build: SiteBuild): Promise<void>;
  getBuild(owner: string, buildId: string): Promise<SiteBuild | undefined>;
  runningBuild(owner: string): Promise<SiteBuild | undefined>;
  /** Builds started since a time, for one account or for everyone. */
  buildsSince(owner: string | undefined, sinceIso: string): Promise<number>;
  /** Atomically take the build for one slice; false when another slice holds it. */
  claimBuild(buildId: string, nowIso: string, leaseUntilIso: string): Promise<boolean>;
  /** One turn of AnUIme's agent model with tools. */
  agentTurn(
    messages: readonly AgentMessage[],
    tools: readonly AgentTool[],
  ): Promise<{ message: Extract<AgentMessage, { role: "assistant" }>; usage: AgentUsage }>;
  /** Open (or create) the build's sandbox. */
  workspace(name: string, options: { create: boolean }): Promise<Workspace>;
  deploy(input: {
    slug: string;
    buildId: string;
    files: { path: string; data: Uint8Array }[];
  }): Promise<DeployResult>;
  deploymentReady?(deploymentUrl: string): Promise<boolean>;
  /** Server settings the build needs and that are missing. */
  missingSettings(): Promise<string[]>;
};

// ---- Limits and metering --------------------------------------------------

export const BUILD_LIMITS = {
  buildsPerDay: 3,
  globalBuildsPerDay: 60,
  /** Agent turns per poll, and time per poll, so a slice ends well inside 300 s. */
  turnsPerSlice: 6,
  sliceMs: 150_000,
  maxTurns: 120,
  maxFixRounds: 4,
  leaseMs: 240_000,
  maxFileBytes: 200_000,
  toolOutputChars: 6_000,
  /** Conversation kept for the agent: the brief plus the most recent messages. */
  keepMessages: 60,
  /** The latest messages kept word for word; older ones are compacted. */
  fullRecentMessages: 12,
  /** Back-off after a temporary problem, doubling up to the max. */
  retryBaseMs: 20_000,
  retryMaxMs: 300_000,
  /** Temporary problems in a row before AnUIme is alerted (the build still waits). */
  waitsBeforeAlert: 8,
};

export function creditsUsed(usage: SiteBuild["usage"]): number {
  const weighted =
    usage.inputTokens -
    usage.cachedInputTokens +
    usage.cachedInputTokens * SITE_RATES.cachedInputWeight +
    usage.outputTokens;
  return (
    weighted / SITE_RATES.tokensPerCredit +
    usage.sandboxMs / 60_000 / SITE_RATES.sandboxMinutesPerCredit
  );
}

// ---- The agent's tools ----------------------------------------------------

const RUNNABLE: { cmd: string; args: RegExp; label: string }[] = [
  { cmd: "npm", args: /^run build$/u, label: "npm run build" },
  {
    cmd: "npm",
    args: /^install(?: [@a-z0-9][\w@./^~-]*){1,8}$/iu,
    label: "npm install <packages>",
  },
  {
    cmd: "npx",
    args: /^--yes anuime@latest (?:add|view|list)(?: [a-z0-9-]+| --yes| --overwrite){0,24}$/u,
    label: "npx --yes anuime@latest add|view|list <names> [--yes] [--overwrite]",
  },
];

export const AGENT_TOOLS: AgentTool[] = [
  {
    type: "function",
    function: {
      name: "list_files",
      description:
        "List the project's files under a directory (node_modules and dist are left out).",
      parameters: {
        type: "object",
        properties: { dir: { type: "string", description: "Directory, for example src." } },
        required: ["dir"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "read_file",
      description: "Read one project file.",
      parameters: {
        type: "object",
        properties: { path: { type: "string" } },
        required: ["path"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "write_file",
      description: "Create or replace one project file with its full content.",
      parameters: {
        type: "object",
        properties: { path: { type: "string" }, content: { type: "string" } },
        required: ["path", "content"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "run",
      description: `Run one allowed command in the project: ${RUNNABLE.map((entry) => entry.label).join("; ")}.`,
      parameters: {
        type: "object",
        properties: {
          command: { type: "string", description: "The whole command, for example npm run build." },
        },
        required: ["command"],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "finish",
      description:
        "Call when every page is written and npm run build passes. AnUIme then runs its own checks.",
      parameters: {
        type: "object",
        properties: { summary: { type: "string", description: "One or two sentences." } },
        required: ["summary"],
      },
    },
  },
];

/** A project-relative path, or undefined when it leaves the project or touches build output. */
export function safePath(path: unknown): string | undefined {
  if (typeof path !== "string") return undefined;
  const parts = path
    .replace(/^\.?\/+/u, "")
    .split("/")
    .filter(Boolean);
  if (parts.length === 0 || parts.some((part) => part === ".." || part.startsWith("."))) {
    if (!(parts.length === 1 && parts[0] === ".gitignore")) return undefined;
  }
  if (["node_modules", "dist"].includes(parts[0] ?? "")) return undefined;
  if (parts.join("/") === "src/site/mascot-images.ts") return undefined;
  return parts.join("/");
}

export function allowedCommand(command: unknown): { cmd: string; args: string[] } | undefined {
  if (typeof command !== "string") return undefined;
  const trimmed = command.trim().replace(/\s+/gu, " ");
  if (/[;&|`$<>\\]/u.test(trimmed)) return undefined;
  const [cmd, ...args] = trimmed.split(" ");
  const rule = RUNNABLE.find((entry) => entry.cmd === cmd && entry.args.test(args.join(" ")));
  return rule && cmd ? { cmd, args } : undefined;
}

const clip = (text: string, max = BUILD_LIMITS.toolOutputChars) =>
  text.length > max ? `…${text.slice(-max)}` : text;

const project = (path: string) => `${STARTER_DIR}/${path}`;

async function runTool(
  workspace: Workspace,
  call: ToolCall,
): Promise<{ output: string; finished?: string; ms: number }> {
  const started = Date.now();
  let args: Record<string, unknown> = {};
  try {
    args = JSON.parse(call.function.arguments || "{}") as Record<string, unknown>;
  } catch {
    return { output: "The tool arguments were not valid JSON.", ms: 0 };
  }
  const done = (output: string, finished?: string) => ({
    output,
    ...(finished ? { finished } : {}),
    ms: Date.now() - started,
  });
  switch (call.function.name) {
    case "list_files": {
      const dir = args.dir === "." || args.dir === "" ? "" : safePath(args.dir);
      if (dir === undefined) return done("That directory is outside the project.");
      const files = await workspace.listFiles(project(dir));
      return done(files.length > 0 ? files.slice(0, 400).join("\n") : "No files.");
    }
    case "read_file": {
      const path = safePath(args.path);
      if (!path) return done("That path is outside the project.");
      const content = await workspace.readFile(project(path));
      return done(content === undefined ? "No such file." : clip(content, 40_000));
    }
    case "write_file": {
      const path = safePath(args.path);
      if (!path) {
        return done(
          "That path is not writable. Write inside the project, never in node_modules, dist or src/site/mascot-images.ts (AnUIme fills that file).",
        );
      }
      const content = typeof args.content === "string" ? args.content : "";
      if (content.length > BUILD_LIMITS.maxFileBytes) return done("The file is too large.");
      await workspace.writeFiles([{ path: project(path), content }]);
      return done(`Wrote ${path}.`);
    }
    case "run": {
      const command = allowedCommand(args.command);
      if (!command) {
        return done(
          `Only these commands run here: ${RUNNABLE.map((entry) => entry.label).join("; ")}.`,
        );
      }
      const result = await workspace.run(command.cmd, command.args, { cwd: STARTER_DIR });
      return done(`exit ${result.exitCode}\n${clip(result.output)}`);
    }
    case "finish":
      return done(
        "AnUIme is checking the site now.",
        (typeof args.summary === "string" ? args.summary : "Done.").slice(0, 400),
      );
    default:
      return done(`Unknown tool ${call.function.name}.`);
  }
}

// ---- The brief --------------------------------------------------------------

export function buildBrief(plan: SitePlan, images: readonly SiteImage[]): string {
  const pages = plan.pages.map((page) => ({
    route: page.route,
    file: `src/pages/${pageComponentName(page.route)}.tsx`,
    title: page.title,
    purpose: page.purpose,
    sections: page.sections.map((found) => ({
      kind: found.kind,
      heading: found.heading,
      outline: found.outline,
      startFrom: found.block,
    })),
  }));
  return [
    `You are the AnUIme Studio agent. Build the website below as a finished, production-ready site in ${characterName(plan.character)}'s AnUIme style. The project is a Vite + React 19 + Tailwind CSS v4 app in the current directory. AnUIme's theme for ${plan.character} and the section blocks listed under startFrom are already installed in src/components (read them first).`,
    "",
    "How to work:",
    "- Read src/routes.tsx, src/app.tsx and the installed blocks before writing.",
    "- Write one file per page at the given path, exporting a component with the same name as the file. Keep src/routes.tsx in step with the pages.",
    "- Build each section from its startFrom block: copy the block's structure, components and motion into the page and replace every demo word with this business's real copy. Never leave demo copy, lorem ipsum or placeholder links.",
    "- Replace src/site/chrome.tsx with a real header (navigation to every page, using Link from src/router) and footer (contact details, copyright).",
    "- Only use AnUIme components, Tailwind classes and theme tokens (bg-background, text-foreground, text-muted-foreground, border-border, bg-primary and so on). No other UI kits, no external fonts, scripts, trackers or images from other sites.",
    '- Mascot images: render <Mascot slot="slot-id" /> from src/site/mascot where the slot belongs. Never write src/site/mascot-images.ts; AnUIme fills it.',
    "- Forms: no backend exists. Contact forms open the visitor's mail app with a mailto: link to the business's email, or show the phone number. Never fake a submission.",
    "- Accessible: one h1 per page, labelled form fields, alt text, visible focus, works at 375px wide.",
    "- When all pages are written, run `npm run build`, fix every error, then call finish.",
    "",
    `Business: ${plan.siteName || "(no name given)"}: ${plan.business}`,
    ...(plan.tone ? [`Tone: ${plan.tone}`] : []),
    ...(plan.brandColour ? [`Brand colour (accents only): ${plan.brandColour}`] : []),
    ...(plan.brief
      ? [
          `The customer's details (use them, invent nothing beyond them):`,
          JSON.stringify(plan.brief, null, 1),
        ]
      : []),
    ...(plan.source?.length
      ? [
          "This rebuilds an existing site. Keep its own words where they fit; improve only clarity. Its pages:",
          JSON.stringify(plan.source, null, 1),
        ]
      : []),
    "",
    "Pages:",
    JSON.stringify(pages, null, 1),
    "",
    images.length > 0
      ? `Mascot image slots (place each one in its page and section):\n${JSON.stringify(
          images.map(({ slotId, route, section, kind, placement, aspectRatio }) => ({
            slotId,
            route,
            section,
            kind,
            placement,
            aspectRatio,
          })),
          null,
          1,
        )}`
      : "This site has no mascot image slots.",
  ].join("\n");
}

function characterName(character: CharacterId): string {
  return { kira: "Kira", mochi: "Mochi", atlas: "Atlas" }[character];
}

/** The project's mascot image map, written by AnUIme, never by the agent. */
export function mascotImagesFile(images: readonly SiteImage[]): string {
  const ready = images.filter((image) => image.status === "delivered" && image.webpUrl);
  const entries = ready.map((image) => {
    const [w, h] = (image.aspectRatio || "1:1").split(":").map(Number) as [number, number];
    const width = image.sizePx ?? 960;
    const height = Math.round((width * (h || 1)) / (w || 1));
    return `  ${JSON.stringify(image.slotId)}: { src: ${JSON.stringify(image.webpUrl)}, alt: ${JSON.stringify(image.alt ?? "")}, width: ${width}, height: ${height} },`;
  });
  return `// Mascot images made by AnUIme for this site, by slot id. Written by AnUIme.
export type MascotImage = { src: string; alt: string; width: number; height: number };

export const mascotImages: Record<string, MascotImage> = {
${entries.join("\n")}
};
`;
}

// ---- Checks -----------------------------------------------------------------

export type CheckFinding = { file?: string; problem: string };

/**
 * AnUIme's own checks after the agent says it is done. The build must pass and
 * every planned page must exist and be routed. Problems go back to the agent.
 */
export async function checkSite(
  workspace: Workspace,
  plan: SitePlan,
  reviewFile?: (path: string, code: string) => string[],
): Promise<CheckFinding[]> {
  const findings: CheckFinding[] = [];
  const routes = (await workspace.readFile(project("src/routes.tsx"))) ?? "";
  for (const page of plan.pages) {
    const file = `src/pages/${pageComponentName(page.route)}.tsx`;
    const code = await workspace.readFile(project(file));
    if (code === undefined) {
      findings.push({ file, problem: `The ${page.route} page is missing.` });
      continue;
    }
    if (!routes.includes(JSON.stringify(page.route))) {
      findings.push({
        file: "src/routes.tsx",
        problem: `${page.route} is not in the routes list.`,
      });
    }
    if (code.includes(STARTER_MARKER)) {
      findings.push({ file, problem: "This page is still the empty starter page. Write it." });
    } else if (/lorem ipsum|interfaces should say who they are|build with character/iu.test(code)) {
      findings.push({ file, problem: "Demo or placeholder copy is still on this page." });
    }
    for (const problem of reviewFile?.(file, code) ?? []) findings.push({ file, problem });
  }
  const build = await workspace.run("npm", ["run", "build"], { cwd: STARTER_DIR });
  if (build.exitCode !== 0) {
    findings.push({ problem: `npm run build failed:\n${clip(build.output, 3_000)}` });
  } else if ((await workspace.readFile(project("dist/index.html"))) === undefined) {
    findings.push({ problem: "The build wrote no dist/index.html." });
  }
  return findings;
}

// ---- One slice of work --------------------------------------------------------

export type SliceContext = {
  host: SiteBuildHost;
  plan: SitePlan;
  setup: { cmd: string; args: string[] }[];
  starter: { path: string; content: string }[];
  now(): number;
  reviewFile?: (path: string, code: string) => string[];
};

const stamp = (build: SiteBuild, now: number): SiteBuild => ({
  ...build,
  updatedAt: new Date(now).toISOString(),
});

function note(build: SiteBuild, line: string): SiteBuild {
  return { ...build, activity: [...build.activity, line].slice(-12) };
}

/**
 * Shrink everything but the recent steps: file contents the agent already wrote
 * and long tool output it already read. The files stay in the sandbox, so the
 * agent can read them again. This keeps each turn small, which keeps the build
 * fast, cheap and under the AI provider's rate limit.
 */
export function compactMessages(messages: readonly AgentMessage[]): AgentMessage[] {
  const keepFrom = messages.length - BUILD_LIMITS.fullRecentMessages;
  return messages.map((message, index) => {
    if (index < 2 || index >= keepFrom) return message;
    if (message.role === "tool" && message.content.length > 1_200) {
      return {
        ...message,
        content: `${message.content.slice(0, 600)}\n… (older output shortened; run or read again if needed)`,
      };
    }
    if (message.role === "assistant" && message.tool_calls?.length) {
      return {
        ...message,
        tool_calls: message.tool_calls.map((call) => {
          if (call.function.name !== "write_file" || call.function.arguments.length < 1_200)
            return call;
          let path = "a file";
          try {
            path = String((JSON.parse(call.function.arguments) as { path?: unknown }).path);
          } catch {
            // keep the generic label
          }
          return {
            ...call,
            function: {
              ...call.function,
              arguments: JSON.stringify({
                path,
                content: "(written earlier; read the file to see it)",
              }),
            },
          };
        }),
      };
    }
    return message;
  });
}

/** Keep the brief and the latest messages, never splitting a tool call from its result. */
export function trimMessages(all: readonly AgentMessage[]): AgentMessage[] {
  const messages = compactMessages(all);
  if (messages.length <= BUILD_LIMITS.keepMessages) return messages;
  const head = messages.slice(0, 2);
  let tail = messages.slice(-(BUILD_LIMITS.keepMessages - 2));
  while (tail[0]?.role === "tool") tail = tail.slice(1);
  return [
    ...head,
    { role: "user", content: "(Earlier steps were trimmed. Read files again if you need them.)" },
    ...tail,
  ];
}

/**
 * Advance the build by one slice: set up the sandbox, let the agent work a few
 * turns, run the checks, write the mascot images and deploy. Never throws for
 * expected problems; it records them on the build instead.
 */
export async function advanceBuild(context: SliceContext, start: SiteBuild): Promise<SiteBuild> {
  const { host, plan } = context;
  const began = context.now();
  let build = start;
  try {
    const elapsed = () => context.now() - began;
    const timed = async <T>(work: () => Promise<T>): Promise<T> => {
      const at = context.now();
      try {
        return await work();
      } finally {
        build = {
          ...build,
          usage: { ...build.usage, sandboxMs: build.usage.sandboxMs + (context.now() - at) },
        };
      }
    };

    const workspace = await host.workspace(build.sandbox, {
      create: build.phase === "setup" && build.setupStep === 0,
    });

    if (build.phase === "setup") {
      if (build.setupStep === 0) {
        await timed(() => workspace.writeFiles(context.starter));
        build = note(build, "Set up the starter project in an isolated sandbox.");
      }
      while (build.setupStep < context.setup.length && elapsed() < BUILD_LIMITS.sliceMs) {
        const step = context.setup[build.setupStep]!;
        const result = await timed(() => workspace.run(step.cmd, step.args, { cwd: STARTER_DIR }));
        if (result.exitCode !== 0) {
          throw new Error(
            `Setup step "${step.cmd} ${step.args.slice(0, 4).join(" ")}" failed: ${clip(result.output, 600)}`,
          );
        }
        build = { ...build, setupStep: build.setupStep + 1 };
      }
      if (build.setupStep < context.setup.length) return stamp(build, context.now());
      build = note(
        {
          ...build,
          phase: "coding",
          messages: [
            {
              role: "system",
              content:
                "You build websites inside AnUIme. Work only through the tools. Be thorough and finish the whole site.",
            },
            { role: "user", content: buildBrief(plan, build.images) },
          ],
        },
        `Installed ${characterName(plan.character)}'s theme and the section blocks. The agent is writing the pages.`,
      );
    }

    if (build.phase === "coding") {
      let turns = 0;
      while (turns < BUILD_LIMITS.turnsPerSlice && elapsed() < BUILD_LIMITS.sliceMs) {
        if (build.turns >= BUILD_LIMITS.maxTurns) {
          build = note(
            { ...build, phase: "checking" },
            "The agent reached its step limit; AnUIme is checking what it built.",
          );
          break;
        }
        if (creditsUsed(build.usage) >= build.cap) {
          return stamp(
            note(
              { ...build, status: "needs_approval" },
              `The build used the approved ${build.cap} credits before finishing. It stopped and needs your approval to continue.`,
            ),
            context.now(),
          );
        }
        const reply = await host.agentTurn(trimMessages(build.messages), AGENT_TOOLS);
        turns += 1;
        build = {
          ...build,
          turns: build.turns + 1,
          usage: {
            ...build.usage,
            inputTokens: build.usage.inputTokens + reply.usage.inputTokens,
            cachedInputTokens: build.usage.cachedInputTokens + reply.usage.cachedInputTokens,
            outputTokens: build.usage.outputTokens + reply.usage.outputTokens,
          },
          messages: [...build.messages, reply.message],
        };
        const calls = reply.message.tool_calls ?? [];
        if (calls.length === 0) {
          build = {
            ...build,
            messages: [
              ...build.messages,
              {
                role: "user",
                content: "Keep going with the tools. Call finish when npm run build passes.",
              },
            ],
          };
          continue;
        }
        let finished: string | undefined;
        for (const call of calls) {
          const result = await timed(() => runTool(workspace, call));
          build = {
            ...build,
            messages: [
              ...build.messages,
              { role: "tool", tool_call_id: call.id, content: result.output },
            ],
          };
          if (call.function.name === "write_file") {
            build = note(
              build,
              `Wrote ${safePath(JSON.parse(call.function.arguments || "{}").path) ?? "a file"}.`,
            );
          }
          finished ??= result.finished;
        }
        if (finished) {
          build = note({ ...build, phase: "checking" }, `The agent finished: ${finished}`);
          break;
        }
      }
    }

    if (build.phase === "checking" && elapsed() < BUILD_LIMITS.sliceMs) {
      const findings = await timed(() => checkSite(workspace, plan, context.reviewFile));
      if (findings.length === 0) {
        build = note(
          { ...build, phase: "images" },
          "AnUIme's checks passed: the build works and every page is there.",
        );
      } else if (build.fixRounds >= BUILD_LIMITS.maxFixRounds) {
        throw new Error(
          `The site still fails AnUIme's checks after ${build.fixRounds} fixes: ${findings
            .map((finding) => finding.problem)
            .join(" ")
            .slice(0, 400)}`,
        );
      } else {
        build = note(
          {
            ...build,
            phase: "coding",
            fixRounds: build.fixRounds + 1,
            messages: [
              ...build.messages,
              {
                role: "user",
                content: `AnUIme's checks found problems. Fix all of them, run npm run build, then call finish again:\n${findings
                  .map(
                    (finding) => `- ${finding.file ? `${finding.file}: ` : ""}${finding.problem}`,
                  )
                  .join("\n")}`,
              },
            ],
          },
          `AnUIme's checks sent ${findings.length} problem${findings.length === 1 ? "" : "s"} back to the agent.`,
        );
      }
    }

    if (build.phase === "images") {
      const settled = build.images.every((image) => image.status !== "pending");
      if (!settled) {
        return stamp(build, context.now());
      }
      const written = JSON.stringify(
        build.images.map((image) => [image.slotId, image.webpUrl ?? ""]),
      );
      if (build.imagesWritten !== written) {
        await timed(() =>
          workspace.writeFiles([
            { path: project("src/site/mascot-images.ts"), content: mascotImagesFile(build.images) },
          ]),
        );
        const rebuilt = await timed(() =>
          workspace.run("npm", ["run", "build"], { cwd: STARTER_DIR }),
        );
        if (rebuilt.exitCode !== 0)
          throw new Error(`The build failed after adding the images: ${clip(rebuilt.output, 400)}`);
        const delivered = build.images.filter((image) => image.status === "delivered").length;
        build = note(
          { ...build, imagesWritten: written },
          `Placed ${delivered} mascot image${delivered === 1 ? "" : "s"} in the site.`,
        );
      }
      build = { ...build, phase: "deploying" };
    }

    if (build.phase === "deploying" && elapsed() < BUILD_LIMITS.sliceMs) {
      if (!build.deploymentUrl) {
        const files = await timed(() => workspace.readTree(project("dist")));
        const vercelJson = await workspace.readFile(project("vercel.json"));
        const deployed = await host.deploy({
          slug: build.slug,
          buildId: build.id,
          files: [
            ...files,
            ...(vercelJson
              ? [{ path: "vercel.json", data: new TextEncoder().encode(vercelJson) }]
              : []),
          ],
        });
        build = note(
          { ...build, url: deployed.url, deploymentUrl: deployed.deploymentUrl },
          `Deploying to ${deployed.url}.`,
        );
        if (!deployed.ready) return stamp(build, context.now());
      } else if (host.deploymentReady && !(await host.deploymentReady(build.deploymentUrl))) {
        return stamp(build, context.now());
      }
      await workspace.stop();
      build = note({ ...build, phase: "done", status: "delivered" }, `Live at ${build.url}.`);
    }

    return stamp(build, context.now());
  } catch (error) {
    // Keep what this slice already did (files written, tokens used, messages) so a
    // temporary problem never loses work or under-counts usage.
    throw new BuildSliceError(error, build);
  }
}
