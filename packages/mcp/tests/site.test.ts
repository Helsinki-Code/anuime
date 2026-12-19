import { existsSync } from "node:fs";
import { join } from "node:path";

import { Client } from "@modelcontextprotocol/sdk/client/index.js";
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import type { MascotBackend } from "../src/mascot-service.js";
import { configureMascotBackend } from "../src/mascot-tools.js";
import { findRepositoryRoot } from "../src/repository.js";
import { createAnuimeMcpServer } from "../src/server.js";
import { parseSitePlan } from "../src/site-agent.js";
import {
  allSiteBlocks,
  creditsForUsage,
  estimateFor,
  kindForSection,
  pagesFromSite,
  parseDelivery,
  SITE_LIMITS,
  starterPages,
  type SitePlan,
} from "../src/site-plan.js";
import { holdBuildCredits, settleBuildCredits } from "../src/site-service.js";

const KEY = "test-key";
const OWNER = "owner-1";

function memoryBackend(credits = 0) {
  const plans = new Map<string, SitePlan>();
  const ledger = new Map<string, number>([["seed", credits]]);
  const events: { action: string; at: number }[] = [];
  const prompts: string[] = [];
  const backend: MascotBackend = {
    ownerForKey: (key) => Promise.resolve(key === KEY ? OWNER : undefined),
    recordEvent: (_owner, action) => {
      events.push({ action, at: Date.now() });
      return Promise.resolve();
    },
    countEvents: (_owner, actions, since) =>
      Promise.resolve(
        events.filter((e) => actions.includes(e.action) && e.at >= Date.parse(since)).length,
      ),
    savePlan: () => Promise.resolve(),
    getPlan: () => Promise.resolve(undefined),
    saveSitePlan: (plan) => {
      plans.set(plan.id, structuredClone(plan));
      return Promise.resolve();
    },
    getSitePlan: (owner, id) => {
      const plan = plans.get(id);
      return Promise.resolve(plan?.owner === owner ? structuredClone(plan) : undefined);
    },
    balance: () => Promise.resolve([...ledger.values()].reduce((sum, value) => sum + value, 0)),
    addLedgerEntry: (_owner, id, amount) => {
      if (!ledger.has(id)) ledger.set(id, amount);
      return Promise.resolve();
    },
    checkoutUrl: () => Promise.resolve("https://checkout.test/x"),
    exclusiveVariant: () => Promise.resolve(undefined),
    createJob: () => Promise.resolve(),
    getJob: () => Promise.resolve(undefined),
    runningJob: () => Promise.resolve(undefined),
    setJobStatus: () => Promise.resolve(),
    listSlots: () => Promise.resolve([]),
    claimSlot: () => Promise.resolve(undefined),
    saveSlot: () => Promise.resolve(),
    slotsClaimedSince: () => Promise.resolve(0),
    referencePack: () => Promise.resolve(undefined),
    generateImage: () => Promise.reject(new Error("not used")),
    checkImage: () => Promise.reject(new Error("not used")),
    storeImage: () => Promise.reject(new Error("not used")),
    fetchPage: (url) =>
      Promise.resolve({
        route: new URL(url).pathname,
        purpose: "Emergency plumbing in Austin",
        sections: [
          { name: "Hero", copy: "24/7 emergency plumbers in Austin" },
          { name: "Our services", copy: "Leaks, drains, water heaters" },
          { name: "Reviews", copy: "Fixed our burst pipe at 2am" },
          { name: "Contact us", copy: "Call 512-555-0100" },
        ],
      }),
    dailyImageCap: 300,
  };
  return { backend, plans, ledger, prompts };
}

async function connect() {
  const server = createAnuimeMcpServer();
  const client = new Client({ name: "test", version: "1" });
  const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();
  await Promise.all([server.connect(serverTransport), client.connect(clientTransport)]);
  const call = async (args: Record<string, unknown>) => {
    const response = await client.callTool({ name: "anuime_build_site", arguments: args });
    const text = (response.content as { text: string }[])[0]!.text;
    return { isError: response.isError === true, data: JSON.parse(text) as Record<string, any> };
  };
  return { call, close: () => client.close() };
}

describe("site plan", () => {
  it("only uses blocks that exist in the registry", () => {
    const root = findRepositoryRoot();
    for (const block of allSiteBlocks()) {
      expect({ block, exists: existsSync(join(root, "registry/items/blocks", block)) }).toEqual({
        block,
        exists: true,
      });
    }
  });

  it("maps section names to kinds", () => {
    expect(kindForSection("Our Pricing")).toBe("pricing");
    expect(kindForSection("What our clients say")).toBe("testimonials");
    expect(kindForSection("Book an appointment")).toBe("contact");
    expect(kindForSection("Something odd")).toBeUndefined();
  });

  it("rebuilds an existing site's routes and adds a hero to the home page", () => {
    const pages = pagesFromSite(
      [
        { route: "/", sections: [{ name: "Services" }] },
        { route: "/pricing/", sections: [{ name: "Plans", copy: "From $49" }] },
        { route: "/pricing" },
      ],
      "atlas",
    );
    expect(pages.map((page) => page.route)).toEqual(["/", "/pricing"]);
    expect(pages[0]!.sections[0]).toMatchObject({
      kind: "hero",
      block: "anuime-hero-bento-section",
    });
    expect(pages[1]!.sections[0]).toMatchObject({ kind: "pricing", outline: "From $49" });
  });

  it("estimates from the plan's size and never below the low end", () => {
    const small = estimateFor(starterPages("Acme", "kira").slice(0, 1));
    const full = estimateFor(starterPages("Acme", "kira", { shop: true, pricing: true }));
    expect(full.high).toBeGreaterThan(small.high);
    expect(full.low).toBeLessThan(full.high);
    expect(full.cap).toBe(full.high);
    expect(full.breakdown.images).toBe(4);
  });

  it("meters usage in whole credits", () => {
    expect(creditsForUsage({})).toBe(0);
    expect(creditsForUsage({ inputTokens: 200_000 })).toBe(1);
    expect(creditsForUsage({ inputTokens: 200_001 })).toBe(2);
    expect(creditsForUsage({ cachedInputTokens: 2_000_000 })).toBe(1);
    expect(creditsForUsage({ sandboxMinutes: 25, images: 3 })).toBe(6);
  });

  it("accepts only owner/name repos", () => {
    expect(parseDelivery({ repo: "https://github.com/acme/site.git" })).toEqual({
      hosted: true,
      repo: "acme/site",
    });
    expect(parseDelivery({})).toEqual({ hosted: true });
    expect(() => parseDelivery({ repo: "acme/../x" })).toThrow(/owner\/name/u);
    expect(() => parseDelivery({ repo: "not a repo" })).toThrow(/owner\/name/u);
  });

  it("drops invented routes and unknown kinds from the agent's plan", () => {
    const plan = parseSitePlan(
      JSON.stringify({
        business: "Plumbing in Austin",
        pages: [
          { route: "/", title: "Home", sections: [{ kind: "hero", heading: "Hi", image: true }] },
          { route: "/made-up", sections: [{ kind: "faq" }] },
          { route: "/contact", sections: [{ kind: "weird" }, { kind: "contact" }] },
        ],
      }),
      "kira",
      ["/", "/services"],
    );
    expect(plan.pages?.map((page) => page.route)).toEqual(["/", "/contact"]);
    expect(plan.pages?.[1]!.sections.map((s) => s.kind)).toEqual(["contact"]);
    expect(parseSitePlan("no json", "kira", [])).toEqual({});
  });
});

describe("site credits", () => {
  it("holds the cap, then charges only what was used, once", async () => {
    const { backend, ledger } = memoryBackend(40);
    expect(await holdBuildCredits(backend, OWNER, "b1", 30)).toBe(true);
    expect(await backend.balance(OWNER)).toBe(10);
    expect(await holdBuildCredits(backend, OWNER, "b2", 30)).toBe(false);
    expect(await settleBuildCredits(backend, OWNER, "b1", 30, 18.2)).toBe(19);
    await settleBuildCredits(backend, OWNER, "b1", 30, 18.2);
    expect(await backend.balance(OWNER)).toBe(21);
    expect(ledger.size).toBe(4);
  });

  it("never charges past the approved cap", async () => {
    const { backend } = memoryBackend(30);
    await holdBuildCredits(backend, OWNER, "b1", 30);
    expect(await settleBuildCredits(backend, OWNER, "b1", 30, 55)).toBe(30);
    expect(await backend.balance(OWNER)).toBe(0);
  });
});

describe("anuime_build_site", () => {
  let session: Awaited<ReturnType<typeof connect>>;
  beforeEach(async () => {
    session = await connect();
  });
  afterEach(async () => {
    configureMascotBackend(undefined);
    await session.close();
  });

  it("needs an account", async () => {
    configureMascotBackend(memoryBackend().backend);
    const answer = await session.call({ mode: "new", character: "kira", business: { name: "X" } });
    expect(answer.isError).toBe(true);
    expect(answer.data.error).toBe("unauthorized");
  });

  it("plans a new site for free with an estimate and packs to buy", async () => {
    const { backend, ledger } = memoryBackend(5);
    configureMascotBackend(backend);
    const plan = await session.call({
      apiKey: KEY,
      mode: "new",
      character: "atlas",
      business: {
        name: "Bright Smile Dental",
        description: "Family dental clinic in Pune with clear prices",
        pagesWanted: ["Insurance"],
      },
      repo: "acme/bright-smile",
    });
    expect(plan.isError).toBe(false);
    expect(plan.data.planner).toBe("rules");
    expect(plan.data.pages.map((page: { route: string }) => page.route)).toEqual(
      expect.arrayContaining(["/", "/about", "/services", "/contact", "/insurance"]),
    );
    expect(plan.data.pages[0].sections[1].block).toBe("anuime-hero-bento-section");
    expect(plan.data.delivery.repo).toMatch(/acme\/bright-smile/u);
    expect(plan.data.estimate.maxCharge).toBe(plan.data.estimate.credits.high);
    expect(plan.data.estimate.shortfall).toBe(plan.data.estimate.maxCharge - 5);
    expect(plan.data.estimate.packsToBuy.length).toBeGreaterThan(0);
    expect(plan.data.next).toMatch(/nothing is charged/iu);
    expect(plan.data.next).toMatch(/approve: true/u);
    expect(ledger.size).toBe(1);
  });

  it("reads only the listed pages of an existing site and keeps its content", async () => {
    const { backend } = memoryBackend(100);
    const fetched: string[] = [];
    const fetchPage = backend.fetchPage!.bind(backend);
    backend.fetchPage = (url) => {
      fetched.push(url);
      return fetchPage(url);
    };
    configureMascotBackend(backend);
    const plan = await session.call({
      apiKey: KEY,
      mode: "existing",
      character: "kira",
      url: "https://plumb.example/",
      urls: ["https://plumb.example/contact"],
    });
    expect(fetched).toEqual(["https://plumb.example/", "https://plumb.example/contact"]);
    const home = plan.data.pages[0];
    expect(home.sections.map((s: { kind: string }) => s.kind)).toEqual([
      "hero",
      "services",
      "testimonials",
      "contact",
    ]);
    expect(home.sections[0].outline).toBe("24/7 emergency plumbers in Austin");
    expect(plan.data.estimate.shortfall).toBeUndefined();
  });

  it("uses AnUIme's agent when it answers, and the rules when it does not", async () => {
    const { backend } = memoryBackend(100);
    backend.askAgent = () =>
      Promise.resolve(
        JSON.stringify({
          business: "Bakery in Kochi",
          tone: "warm and homely",
          pages: [
            {
              route: "/",
              title: "Home",
              purpose: "Order cakes",
              sections: [
                { kind: "hero", heading: "Fresh every morning", outline: "Cakes", image: true },
                { kind: "products", heading: "Cakes", outline: "Our cakes" },
              ],
            },
          ],
        }),
      );
    configureMascotBackend(backend);
    const agent = await session.call({
      apiKey: KEY,
      mode: "new",
      character: "mochi",
      business: { name: "Sweet Crumbs" },
    });
    expect(agent.data.planner).toBe("agent");
    expect(agent.data.tone).toBe("warm and homely");
    expect(agent.data.pages[0].sections[1].block).toBe("anuime-product-grid-section");

    backend.askAgent = () => Promise.reject(new Error("gateway down"));
    const rules = await session.call({
      apiKey: KEY,
      mode: "new",
      character: "mochi",
      business: { name: "Sweet Crumbs" },
    });
    expect(rules.data.planner).toBe("rules");
  });

  it("refuses a character that does not fit the business", async () => {
    configureMascotBackend(memoryBackend(100).backend);
    const answer = await session.call({
      apiKey: KEY,
      mode: "new",
      character: "mochi",
      business: { name: "Night Owl", description: "Cocktail bar and nightclub" },
    });
    expect(answer.isError).toBe(true);
    expect(answer.data.error).toBe("invalid");
  });

  it("edits a plan and keeps the home page", async () => {
    configureMascotBackend(memoryBackend(100).backend);
    const plan = await session.call({
      apiKey: KEY,
      mode: "new",
      character: "kira",
      business: { name: "Acme Repairs" },
    });
    const edited = await session.call({
      apiKey: KEY,
      planId: plan.data.planId,
      edits: {
        removePages: ["/about"],
        addSections: [{ route: "/", kind: "faq", heading: "Questions" }],
        repo: "acme/site",
      },
    });
    expect(edited.data.pages.map((page: { route: string }) => page.route)).not.toContain("/about");
    expect(edited.data.pages[0].sections.at(-1).kind).toBe("faq");
    expect(edited.data.delivery.repo).toMatch(/acme\/site/u);
    const home = await session.call({
      apiKey: KEY,
      planId: plan.data.planId,
      edits: { removePages: ["/"] },
    });
    expect(home.data.error).toBe("invalid");
  });

  it(`limits plans to ${SITE_LIMITS.plansPerDay} a day`, async () => {
    configureMascotBackend(memoryBackend(100).backend);
    const args = { apiKey: KEY, mode: "new", character: "kira", business: { name: "A" } };
    for (let index = 0; index < SITE_LIMITS.plansPerDay; index += 1) {
      expect((await session.call(args)).isError).toBe(false);
    }
    expect((await session.call(args)).data.error).toBe("rate_limited");
  });
});
