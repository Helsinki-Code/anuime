import { describe, expect, it } from "vitest";

import type { MascotBackend } from "../src/mascot-service.js";
import { pollSiteBuild, startSiteBuild } from "../src/site-build-service.js";
import {
  advanceBuild,
  allowedCommand,
  buildBrief,
  BuildSliceError,
  compactMessages,
  creditsUsed,
  isTemporaryBuildProblem,
  mascotImagesFile,
  safePath,
  trimMessages,
  type AgentMessage,
  type SiteBuild,
  type SiteBuildHost,
  type ToolCall,
  type Workspace,
} from "../src/site-build.js";
import { section, type SitePlan } from "../src/site-plan.js";
import {
  pageComponentName,
  setupCommands,
  siteSlug,
  starterFiles,
  starterItems,
} from "../src/site-starter.js";

const OWNER = "owner-1";

const plan: SitePlan = {
  id: "11111111-1111-4111-8111-111111111111",
  owner: OWNER,
  mode: "new",
  character: "kira",
  siteName: "Joe's Plumbing",
  business: "Emergency plumbers in Austin",
  pages: [
    {
      route: "/",
      title: "Home",
      purpose: "Win calls",
      sections: [section("hero", "kira", "Fast plumbing", "24/7 emergency plumbers")],
    },
    {
      route: "/services",
      title: "Services",
      purpose: "What we fix",
      sections: [section("services", "kira", "Services", "Leaks, drains")],
    },
  ],
  delivery: { hosted: true },
  planner: "rules",
  status: "draft",
  createdAt: "2026-12-19T00:00:00.000Z",
  brief: { name: "Joe's Plumbing", contact: "512-555-0100" },
};

function memoryWorkspace(options: { breakBuild?: () => boolean } = {}) {
  const files = new Map<string, string>();
  const commands: string[] = [];
  let stopped = false;
  const workspace: Workspace = {
    writeFiles: (list) => {
      for (const file of list) {
        files.set(
          file.path,
          typeof file.content === "string" ? file.content : new TextDecoder().decode(file.content),
        );
      }
      return Promise.resolve();
    },
    readFile: (path) => Promise.resolve(files.get(path)),
    listFiles: (dir) =>
      Promise.resolve(
        [...files.keys()]
          .filter((path) => path.startsWith(`${dir}/`))
          .map((path) => path.slice(dir.length + 1)),
      ),
    run: (cmd, args) => {
      const line = `${cmd} ${args.join(" ")}`;
      commands.push(line);
      if (line === "npm run build") {
        if (options.breakBuild?.()) return Promise.resolve({ exitCode: 1, output: "TS error" });
        files.set("site/dist/index.html", "<html></html>");
        files.set("site/dist/assets/app.js", "console.log(1)");
      }
      return Promise.resolve({ exitCode: 0, output: "ok" });
    },
    readTree: (dir) =>
      Promise.resolve(
        [...files.entries()]
          .filter(([path]) => path.startsWith(`${dir}/`))
          .map(([path, content]) => ({
            path: path.slice(dir.length + 1),
            data: new TextEncoder().encode(content),
          })),
      ),
    stop: () => {
      stopped = true;
      return Promise.resolve();
    },
  };
  return { workspace, files, commands, isStopped: () => stopped };
}

const call = (id: string, name: string, args: Record<string, unknown>): ToolCall => ({
  id,
  type: "function",
  function: { name, arguments: JSON.stringify(args) },
});

/** An agent that writes every page in one turn, then finishes. */
function scriptedAgent(turns: ToolCall[][]): SiteBuildHost["agentTurn"] {
  let index = 0;
  return () => {
    const calls = turns[Math.min(index, turns.length - 1)]!;
    index += 1;
    return Promise.resolve({
      message: { role: "assistant", content: "", tool_calls: calls },
      usage: { inputTokens: 50_000, cachedInputTokens: 20_000, outputTokens: 4_000 },
    });
  };
}

const writePages = [
  call("a", "write_file", {
    path: "src/pages/Home.tsx",
    content: "export function Home() { return <h1>Joe's Plumbing</h1>; }",
  }),
  call("b", "write_file", {
    path: "src/pages/Services.tsx",
    content: "export function Services() { return <h1>Services</h1>; }",
  }),
  call("c", "run", { command: "npm run build" }),
  call("d", "finish", { summary: "Two pages written." }),
];

function memoryHost(workspace: Workspace, agentTurn: SiteBuildHost["agentTurn"]) {
  const builds = new Map<string, SiteBuild>();
  const deployed: { slug: string; files: string[] }[] = [];
  const host: SiteBuildHost = {
    saveBuild: (build) => {
      builds.set(build.id, structuredClone(build));
      return Promise.resolve();
    },
    getBuild: (owner, id) => {
      const build = builds.get(id);
      return Promise.resolve(build?.owner === owner ? structuredClone(build) : undefined);
    },
    runningBuild: (owner) =>
      Promise.resolve(
        [...builds.values()].find(
          (build) => build.owner === owner && ["running", "paused"].includes(build.status),
        ),
      ),
    buildsSince: () => Promise.resolve(0),
    claimBuild: () => Promise.resolve(true),
    agentTurn,
    workspace: () => Promise.resolve(workspace),
    deploy: ({ slug, files }) => {
      deployed.push({ slug, files: files.map((file) => file.path) });
      return Promise.resolve({
        url: `https://${slug}.sites.anuime.com`,
        deploymentUrl: "x.vercel.app",
        ready: true,
      });
    },
    missingSettings: () => Promise.resolve([]),
  };
  return { host, builds, deployed };
}

function freshBuild(overrides: Partial<SiteBuild> = {}): SiteBuild {
  return {
    id: "22222222-2222-4222-8222-222222222222",
    owner: OWNER,
    planId: plan.id,
    character: "kira",
    slug: "joes-plumbing",
    status: "running",
    phase: "setup",
    setupStep: 0,
    sandbox: "site-test",
    messages: [],
    turns: 0,
    fixRounds: 0,
    usage: { inputTokens: 0, cachedInputTokens: 0, outputTokens: 0, sandboxMs: 0 },
    cap: 40,
    images: [],
    activity: [],
    createdAt: "2026-12-19T00:00:00.000Z",
    updatedAt: "2026-12-19T00:00:00.000Z",
    ...overrides,
  };
}

const context = (host: SiteBuildHost) => ({
  host,
  plan,
  setup: setupCommands(plan.character, starterItems(plan)),
  starter: starterFiles(plan, "joes-plumbing"),
  now: () => Date.now(),
});

describe("site builder starter", () => {
  it("makes DNS-safe names and page file names", () => {
    expect(siteSlug("Joe's Plumbing & Heating!", "abcd")).toBe("joe-s-plumbing-heating");
    expect(siteSlug("!!", "abcdef123")).toBe("site-abcdef12");
    expect(pageComponentName("/")).toBe("Home");
    expect(pageComponentName("/our-team")).toBe("OurTeam");
    expect(pageComponentName("/2024")).toBe("Page2024");
  });

  it("starts from a Vite + React project with a page per route and the plan's blocks", () => {
    const files = starterFiles(plan, "joes-plumbing").map((file) => file.path);
    expect(files).toEqual(
      expect.arrayContaining([
        "site/package.json",
        "site/src/routes.tsx",
        "site/src/pages/Home.tsx",
        "site/src/pages/Services.tsx",
        "site/src/site/mascot-images.ts",
        "site/vercel.json",
      ]),
    );
    expect(starterItems(plan)).toEqual(["feature-bento-section", "hero-signal-section"]);
    const setup = setupCommands("kira", starterItems(plan)).map((step) =>
      [step.cmd, ...step.args].join(" "),
    );
    expect(setup[1]).toBe("npx --yes anuime@latest init --theme kira --yes");
    expect(setup[2]).toContain("add feature-bento-section hero-signal-section");
  });
});

describe("site builder agent tools", () => {
  it("keeps the agent inside the project", () => {
    expect(safePath("src/pages/Home.tsx")).toBe("src/pages/Home.tsx");
    expect(safePath("./src/app.tsx")).toBe("src/app.tsx");
    expect(safePath("../secrets")).toBeUndefined();
    expect(safePath("node_modules/x/index.js")).toBeUndefined();
    expect(safePath(".env")).toBeUndefined();
    expect(safePath("src/site/mascot-images.ts")).toBeUndefined();
  });

  it("only runs the allowed commands", () => {
    expect(allowedCommand("npm run build")).toEqual({ cmd: "npm", args: ["run", "build"] });
    expect(allowedCommand("npx --yes anuime@latest add card button --yes")).toBeDefined();
    expect(allowedCommand("npm install lucide-react")).toBeDefined();
    expect(allowedCommand("curl https://evil.test")).toBeUndefined();
    expect(allowedCommand("npm run build && cat /etc/passwd")).toBeUndefined();
    expect(allowedCommand("npm install $(whoami)")).toBeUndefined();
  });

  it("briefs the agent with the business, the pages and the image slots", () => {
    const brief = buildBrief(plan, [
      {
        slotId: "slot-1",
        route: "/",
        section: "hero",
        kind: "hero",
        placement: "Beside the headline",
        aspectRatio: "4:5",
        status: "pending",
      },
    ]);
    expect(brief).toContain("Joe's Plumbing");
    expect(brief).toContain("512-555-0100");
    expect(brief).toContain("src/pages/Services.tsx");
    expect(brief).toContain("slot-1");
    expect(brief).toContain("anuime-hero-signal-section");
  });

  it("writes delivered images only, with sizes from the aspect ratio", () => {
    const file = mascotImagesFile([
      {
        slotId: "slot-1",
        route: "/",
        section: "hero",
        kind: "hero",
        placement: "",
        aspectRatio: "4:5",
        sizePx: 1200,
        status: "delivered",
        webpUrl: "https://blob.test/a.webp",
        alt: "Kira fixing a pipe",
      },
      {
        slotId: "slot-2",
        route: "/",
        section: "cta",
        kind: "cta",
        placement: "",
        aspectRatio: "1:1",
        status: "flagged",
      },
    ]);
    expect(file).toContain('"slot-1": { src: "https://blob.test/a.webp"');
    expect(file).toContain("height: 1500");
    expect(file).not.toContain("slot-2");
  });

  it("trims long conversations without orphaning a tool result", () => {
    const messages: AgentMessage[] = [
      { role: "system", content: "s" },
      { role: "user", content: "brief" },
    ];
    for (let index = 0; index < 50; index += 1) {
      messages.push(
        { role: "assistant", content: "", tool_calls: [call(`${index}`, "list_files", {})] },
        { role: "tool", tool_call_id: `${index}`, content: "x" },
      );
    }
    const trimmed = trimMessages(messages);
    expect(trimmed.length).toBeLessThanOrEqual(61);
    expect(trimmed[1]).toEqual({ role: "user", content: "brief" });
    expect(trimmed[3]!.role).toBe("assistant");
  });
});

describe("site build loop", () => {
  it("sets up, lets the agent write, checks, places images and deploys", async () => {
    const memory = memoryWorkspace();
    const { host, deployed } = memoryHost(memory.workspace, scriptedAgent([writePages]));
    let build = freshBuild({
      images: [
        {
          slotId: "slot-1",
          route: "/",
          section: "hero",
          kind: "hero",
          placement: "",
          aspectRatio: "4:5",
          sizePx: 1200,
          status: "delivered",
          webpUrl: "https://blob.test/a.webp",
          alt: "Kira",
        },
      ],
    });
    for (let poll = 0; poll < 5 && build.status === "running"; poll += 1) {
      build = await advanceBuild(context(host), build);
    }
    expect(build.status).toBe("delivered");
    expect(build.url).toBe("https://joes-plumbing.sites.anuime.com");
    expect(memory.commands.slice(0, 3)).toEqual([
      "npm install --no-audit --no-fund",
      "npx --yes anuime@latest init --theme kira --yes",
      "npx --yes anuime@latest add feature-bento-section hero-signal-section --yes",
    ]);
    expect(memory.files.get("site/src/site/mascot-images.ts")).toContain("blob.test/a.webp");
    expect(deployed[0]!.files).toEqual(
      expect.arrayContaining(["index.html", "assets/app.js", "vercel.json"]),
    );
    expect(memory.isStopped()).toBe(true);
    expect(build.usage.inputTokens).toBe(50_000);
    expect(build.activity.join(" ")).toContain("checks passed");
  });

  it("sends check failures back to the agent instead of delivering", async () => {
    const memory = memoryWorkspace();
    const finishEarly = [call("a", "finish", { summary: "Done" })];
    const { host } = memoryHost(memory.workspace, scriptedAgent([finishEarly, writePages]));
    let build = await advanceBuild(context(host), freshBuild());
    expect(build.phase).toBe("coding");
    expect(build.fixRounds).toBe(1);
    const lastPrompt = build.messages.at(-1)!;
    expect(lastPrompt.content).toContain("still the empty starter page");
    build = await advanceBuild(context(host), build);
    expect(build.status).toBe("delivered");
  });

  it("waits for mascot images that are still being made", async () => {
    const memory = memoryWorkspace();
    const { host, deployed } = memoryHost(memory.workspace, scriptedAgent([writePages]));
    const pending = freshBuild({
      images: [
        {
          slotId: "slot-1",
          route: "/",
          section: "hero",
          kind: "hero",
          placement: "",
          aspectRatio: "1:1",
          status: "pending",
        },
      ],
    });
    const build = await advanceBuild(context(host), pending);
    expect(build.phase).toBe("images");
    expect(build.status).toBe("running");
    expect(deployed).toHaveLength(0);
  });

  it("stops at the approved credit limit instead of running over", async () => {
    const memory = memoryWorkspace();
    const { host } = memoryHost(
      memory.workspace,
      scriptedAgent([[call("a", "list_files", { dir: "src" })]]),
    );
    const build = await advanceBuild(
      context(host),
      freshBuild({
        phase: "coding",
        setupStep: 3,
        cap: 1,
        usage: { inputTokens: 200_000, cachedInputTokens: 0, outputTokens: 0, sandboxMs: 0 },
        messages: [{ role: "user", content: "brief" }],
      }),
    );
    expect(build.status).toBe("needs_approval");
    expect(creditsUsed(build.usage)).toBeGreaterThanOrEqual(1);
  });

  it("refuses writes outside the project and reports it to the agent", async () => {
    const memory = memoryWorkspace();
    const { host } = memoryHost(
      memory.workspace,
      scriptedAgent([[call("a", "write_file", { path: "../../etc/passwd", content: "x" })]]),
    );
    const build = await advanceBuild(
      context(host),
      freshBuild({ phase: "coding", setupStep: 3, messages: [{ role: "user", content: "b" }] }),
    );
    expect([...memory.files.keys()].some((path) => path.includes("passwd"))).toBe(false);
    expect(build.messages.find((message) => message.role === "tool")!.content).toContain(
      "not writable",
    );
  });
});

describe("site build service", () => {
  function backendWith(credits: number, host: SiteBuildHost) {
    const ledger = new Map<string, number>([["seed", credits]]);
    const backend = {
      ownerForKey: () => Promise.resolve(OWNER),
      recordEvent: () => Promise.resolve(),
      countEvents: () => Promise.resolve(0),
      savePlan: () => Promise.resolve(),
      getPlan: () => Promise.resolve(undefined),
      getSitePlan: () => Promise.resolve(structuredClone(plan)),
      saveSitePlan: () => Promise.resolve(),
      balance: () => Promise.resolve([...ledger.values()].reduce((sum, value) => sum + value, 0)),
      addLedgerEntry: (_owner: string, id: string, amount: number) => {
        if (!ledger.has(id)) ledger.set(id, amount);
        return Promise.resolve();
      },
      checkoutUrl: () => Promise.resolve("https://checkout.test/x"),
      siteBuilds: host,
      dailyImageCap: 300,
    } as unknown as MascotBackend;
    return { backend, ledger };
  }

  it("asks for credits when the balance is below the estimate's top", async () => {
    const { host } = memoryHost(memoryWorkspace().workspace, scriptedAgent([writePages]));
    const { backend } = backendWith(0, host);
    await expect(startSiteBuild(backend, OWNER, { planId: plan.id })).rejects.toMatchObject({
      code: "payment_required",
    });
  });

  it("holds credits, builds, delivers and charges only what was used", async () => {
    const { host } = memoryHost(memoryWorkspace().workspace, scriptedAgent([writePages]));
    const { backend, ledger } = backendWith(200, host);
    const started = await startSiteBuild(backend, OWNER, { planId: plan.id });
    expect(started.agent.name).toBe("AnUIme Studio agent");
    // The images could not start in this fake, and the build says so instead of hiding it.
    expect(started.agent.activity.join(" ")).toContain("mascot images could not start");
    const held = ledger.get(`site:hold:${started.buildId}`)!;
    expect(held).toBeLessThan(0);

    let view = started;
    for (let poll = 0; poll < 5 && view.status === "running"; poll += 1) {
      view = await pollSiteBuild(backend, OWNER, { buildId: started.buildId });
    }
    expect(view.status).toBe("delivered");
    expect(view.url).toBe("https://joe-s-plumbing.sites.anuime.com");
    expect(ledger.get(`site:release:${started.buildId}`)).toBe(-held);
    const charge = ledger.get(`site:charge:${started.buildId}`)!;
    expect(-charge).toBeGreaterThan(0);
    expect(-charge).toBeLessThanOrEqual(-held);
    expect(view.credits.charged).toBe(-charge);
  });

  /** An agent that answers once, then hits the provider's rate limit `limited` times, then writes the site. */
  function rateLimitedAgent(limited: number): SiteBuildHost["agentTurn"] {
    let calls = 0;
    const script = scriptedAgent([
      [call("w", "write_file", { path: "src/pages/Home.tsx", content: "x" })],
      writePages,
    ]);
    return (messages, tools) => {
      calls += 1;
      if (calls >= 2 && calls < 2 + limited) {
        return Promise.reject(new Error("Agent gateway answered 429."));
      }
      return script(messages, tools);
    };
  }

  it("waits on a rate limit and continues by itself, keeping the work done", async () => {
    const { host, builds } = memoryHost(memoryWorkspace().workspace, rateLimitedAgent(2));
    const { backend, ledger } = backendWith(200, host);
    let clock = Date.parse("2026-12-19T04:00:00.000Z");
    (backend as { now?: () => number }).now = () => clock;
    const started = await startSiteBuild(backend, OWNER, { planId: plan.id });

    let view = await pollSiteBuild(backend, OWNER, { buildId: started.buildId });
    expect(view.status).toBe("running");
    const waiting = builds.get(started.buildId)!;
    expect(waiting.retryAt).toBeDefined();
    // The turn before the 429 is kept: its tokens are counted and its message saved.
    expect(waiting.turns).toBe(1);
    expect(waiting.usage.inputTokens).toBeGreaterThan(0);
    expect(view.agent.activity.join(" ")).toContain("asked to slow down");

    for (let poll = 0; poll < 8 && view.status === "running"; poll += 1) {
      clock += 10 * 60_000;
      view = await pollSiteBuild(backend, OWNER, { buildId: started.buildId });
    }
    expect(view.status).toBe("delivered");
    expect(ledger.get(`site:charge:${started.buildId}`)).toBeLessThan(0);
  });

  it("charges nothing for a failed build and can resume it", async () => {
    const broken = { value: true };
    const space = memoryWorkspace({ breakBuild: () => broken.value });
    const { host, builds } = memoryHost(space.workspace, scriptedAgent([writePages]));
    const { backend, ledger } = backendWith(200, host);
    const started = await startSiteBuild(backend, OWNER, { planId: plan.id });

    let view = started;
    for (let poll = 0; poll < 20 && view.status === "running"; poll += 1) {
      view = await pollSiteBuild(backend, OWNER, { buildId: started.buildId });
    }
    expect(view.status).toBe("failed");
    expect(view.credits.charged).toBe(0);
    expect(ledger.has(`site:charge:${started.buildId}`)).toBe(false);
    expect(ledger.get(`site:release:${started.buildId}`)).toBe(
      -ledger.get(`site:hold:${started.buildId}`)!,
    );
    expect(view.next).toContain("resume: true");

    broken.value = false;
    view = await pollSiteBuild(backend, OWNER, { buildId: started.buildId, resume: true });
    expect(ledger.get(`site:hold:${started.buildId}:resume1`)).toBeLessThan(0);
    for (let poll = 0; poll < 10 && view.status === "running"; poll += 1) {
      view = await pollSiteBuild(backend, OWNER, { buildId: started.buildId });
    }
    expect(view.status).toBe("delivered");
    expect(builds.get(started.buildId)!.resumes).toBe(1);
    expect(ledger.get(`site:release:${started.buildId}:resume1`)).toBe(
      -ledger.get(`site:hold:${started.buildId}:resume1`)!,
    );
    expect(ledger.get(`site:charge:${started.buildId}:resume1`)).toBeLessThan(0);
  });

  it("answers a status check at once and works after the answer", async () => {
    const { host } = memoryHost(memoryWorkspace().workspace, scriptedAgent([writePages]));
    const { backend } = backendWith(200, host);
    const queued: Promise<unknown>[] = [];
    const started = await startSiteBuild(backend, OWNER, { planId: plan.id });
    (backend as { background?: (work: Promise<unknown>) => void }).background = (work) => {
      queued.push(work);
    };
    const view = await pollSiteBuild(backend, OWNER, { buildId: started.buildId });
    expect(view.phase).toBe("setup");
    expect(queued).toHaveLength(1);
    await Promise.all(queued);
  });
});

describe("site build resilience", () => {
  it("knows which problems go away by waiting", () => {
    expect(isTemporaryBuildProblem("Agent gateway answered 429.")).toBe(true);
    expect(isTemporaryBuildProblem("Agent gateway answered 503.")).toBe(true);
    expect(isTemporaryBuildProblem("The operation was aborted due to timeout")).toBe(true);
    expect(isTemporaryBuildProblem("Agent gateway answered 400.")).toBe(false);
    expect(isTemporaryBuildProblem("The site still fails AnUIme's checks")).toBe(false);
  });

  it("keeps a slice's progress when the agent call fails", async () => {
    const space = memoryWorkspace();
    let calls = 0;
    const agent: SiteBuildHost["agentTurn"] = (messages, tools) => {
      calls += 1;
      if (calls === 2) return Promise.reject(new Error("Agent gateway answered 429."));
      return scriptedAgent([
        [call("w", "write_file", { path: "src/pages/Home.tsx", content: "x" })],
      ])(messages, tools);
    };
    const { host } = memoryHost(space.workspace, agent);
    const error = await advanceBuild(context(host), freshBuild()).catch((thrown) => thrown);
    expect(error).toBeInstanceOf(BuildSliceError);
    expect((error as BuildSliceError).build.turns).toBe(1);
    expect((error as BuildSliceError).build.phase).toBe("coding");
  });

  it("shortens old file writes and long output, keeping recent steps whole", () => {
    const big = "y".repeat(5_000);
    const messages: AgentMessage[] = [
      { role: "system", content: "s" },
      { role: "user", content: "brief" },
    ];
    for (let index = 0; index < 20; index += 1) {
      messages.push({
        role: "assistant",
        content: "",
        tool_calls: [call(`c${index}`, "write_file", { path: `src/p${index}.tsx`, content: big })],
      });
      messages.push({ role: "tool", tool_call_id: `c${index}`, content: big });
    }
    const compact = compactMessages(messages);
    expect(compact).toHaveLength(messages.length);
    const first = compact[2] as Extract<AgentMessage, { role: "assistant" }>;
    expect(first.tool_calls![0]!.function.arguments).toContain("written earlier");
    expect(first.tool_calls![0]!.function.arguments).toContain("src/p0.tsx");
    expect((compact[3] as { content: string }).content.length).toBeLessThan(1_000);
    const last = compact.at(-2) as Extract<AgentMessage, { role: "assistant" }>;
    expect(last.tool_calls![0]!.function.arguments.length).toBeGreaterThan(5_000);
    expect(JSON.stringify(compact).length).toBeLessThan(JSON.stringify(messages).length / 2);
  });
});
