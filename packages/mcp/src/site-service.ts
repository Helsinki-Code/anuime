// anuime_build_site: plan a whole website with AnUIme's own agent, show the
// price before anything is spent, and (from the build step on) hold and meter
// credits. Shares accounts, credits, the agent and page fetching with Make Mascot.

import { randomUUID } from "node:crypto";

import { CREDIT_PACKS } from "./mascot-catalog.js";
import { MascotError, packsFor, type ScanPage } from "./mascot-plan.js";
import type { MascotBackend } from "./mascot-service.js";
import { characterFitProblem, deriveTheme, filterThemeText } from "./mascot-theme.js";
import type { CharacterId } from "./schema.js";
import { buildSitePlanPrompt, parseSitePlan, type SiteBusiness } from "./site-agent.js";
import {
  estimateFor,
  imageCount,
  normaliseRoute,
  pagesFromSite,
  parseDelivery,
  section,
  SECTION_KINDS,
  SITE_LIMITS,
  SITE_PRICING_SUMMARY,
  starterPages,
  tidyPages,
  type SectionKind,
  type SitePage,
  type SitePlan,
} from "./site-plan.js";

const DAY = 24 * 3_600_000;
const now = (backend: MascotBackend) => backend.now?.() ?? Date.now();
const iso = (ms: number) => new Date(ms).toISOString();

function store(backend: MascotBackend) {
  if (!backend.saveSitePlan || !backend.getSitePlan) {
    throw new MascotError("not_configured", "The site builder is not available on this server.");
  }
  return { save: backend.saveSitePlan.bind(backend), get: backend.getSitePlan.bind(backend) };
}

const plain = (value: string | undefined, field: string, max: number) => {
  try {
    return filterThemeText(value, field, max);
  } catch (error) {
    if (error instanceof MascotError) {
      throw new MascotError("invalid", error.message.replace("The theme ", "The "));
    }
    throw error;
  }
};

function cleanBusiness(business: SiteBusiness | undefined): SiteBusiness | undefined {
  if (!business) return undefined;
  return {
    name: plain(business.name, "business name", 80),
    description: plain(business.description, "business description", 600),
    audience: plain(business.audience, "audience", 200),
    services: business.services
      ?.slice(0, 20)
      .flatMap((service) => plain(service, "service", 120) ?? []),
    location: plain(business.location, "location", 160),
    // Contact details are the customer's own and go on their site; only the shape is checked.
    contact: business.contact?.replace(/[<>{}`$\\]/gu, "").slice(0, 300),
    pagesWanted: business.pagesWanted
      ?.slice(0, SITE_LIMITS.maxPages)
      .flatMap((page) => plain(page, "page name", 60) ?? []),
    tone: plain(business.tone, "tone", 160),
  };
}

function briefFrom(business: SiteBusiness) {
  const { pagesWanted: _pages, ...brief } = business;
  return Object.fromEntries(Object.entries(brief).filter(([, value]) => value !== undefined));
}

/** Up to 2,000 characters of copy per page and 12,000 in all. */
function sourceFrom(pages: readonly ScanPage[]) {
  let budget = 12_000;
  return pages.slice(0, SITE_LIMITS.maxPages).flatMap((page) => {
    const copy = (page.sections ?? [])
      .map((found) => `${found.name}: ${found.copy ?? ""}`.trim())
      .join("\n")
      .slice(0, Math.min(2_000, budget));
    budget -= copy.length;
    return [{ route: normaliseRoute(page.route), purpose: page.purpose?.slice(0, 300), copy }];
  });
}

function pagesWanted(
  base: SitePage[],
  wanted: readonly string[] | undefined,
  character: CharacterId,
) {
  if (!wanted?.length) return base;
  const pages = [...base];
  for (const name of wanted) {
    const route = normaliseRoute(name.toLowerCase().replace(/\s+/gu, "-"));
    if (pages.some((page) => page.route === route)) continue;
    const kind: SectionKind = (SECTION_KINDS as readonly string[]).includes(route.slice(1))
      ? (route.slice(1) as SectionKind)
      : "services";
    pages.push({
      route,
      title: name.slice(0, 60),
      purpose: `The ${name.toLowerCase()} page`,
      sections: [section(kind, character, name, `What visitors need to know about ${name}`)],
    });
  }
  return pages;
}

function planView(plan: SitePlan, balance: number) {
  const estimate = estimateFor(plan.pages);
  const shortfall = Math.max(0, estimate.cap - balance);
  const packs = packsFor(shortfall).map(({ sku, count }) => ({
    sku,
    count,
    credits: CREDIT_PACKS[sku].credits,
    priceUsd: CREDIT_PACKS[sku].price,
  }));
  return {
    planId: plan.id,
    mode: plan.mode,
    character: plan.character,
    siteName: plan.siteName,
    business: plan.business,
    ...(plan.tone ? { tone: plan.tone } : {}),
    ...(plan.url ? { url: plan.url } : {}),
    planner: plan.planner,
    status: plan.status,
    delivery: {
      hosted: "A live site hosted by AnUIme.",
      ...(plan.delivery.repo
        ? { repo: `A pull request with the full source in ${plan.delivery.repo}.` }
        : {}),
    },
    pages: plan.pages,
    summary: {
      pages: plan.pages.length,
      sections: plan.pages.reduce((sum, page) => sum + page.sections.length, 0),
      mascotImages: imageCount(plan.pages),
    },
    estimate: {
      credits: { low: estimate.low, high: estimate.high },
      maxCharge: estimate.cap,
      usd: {
        low: Math.round(estimate.low * 45) / 100,
        high: Math.round(estimate.high * 45) / 100,
        note: "At the 20-credit pack price; bigger packs cost less per credit.",
      },
      breakdown: estimate.breakdown,
      hostingCreditsPerMonth: estimate.hostingPerMonth,
      balance,
      ...(shortfall > 0 ? { shortfall, packsToBuy: packs } : {}),
    },
    pricing: SITE_PRICING_SUMMARY,
    next: "Show the customer the pages, sections and estimate. Send changes back with this planId and edits. When the customer approves, send this planId with approve: true to start the build. Nothing is charged for a plan.",
  };
}

/** Plan a site: free, and nothing is built or charged. */
export async function planSite(
  backend: MascotBackend,
  owner: string,
  input: {
    mode: "existing" | "new";
    character: CharacterId;
    url?: string;
    urls?: string[];
    pages?: ScanPage[];
    business?: SiteBusiness;
    brandColour?: string;
    repo?: string;
  },
) {
  const plans = store(backend);
  const since = iso(now(backend) - DAY);
  if ((await backend.countEvents(owner, ["site.plan"], since)) >= SITE_LIMITS.plansPerDay) {
    throw new MascotError(
      "rate_limited",
      `Site plans are limited to ${SITE_LIMITS.plansPerDay} a day per account. Edit an existing plan with its planId instead.`,
    );
  }
  const business = cleanBusiness(input.business);
  const delivery = parseDelivery({ repo: input.repo });
  const pages: ScanPage[] = [...(input.pages ?? [])];
  const skippedUrls: { url: string; reason: string }[] = [];
  if (input.mode === "existing") {
    const urls = [...new Set([...(input.url ? [input.url] : []), ...(input.urls ?? [])])];
    if (urls.length > SITE_LIMITS.maxUrls) {
      throw new MascotError("invalid", `List at most ${SITE_LIMITS.maxUrls} public URLs.`);
    }
    for (const url of urls) {
      if (!backend.fetchPage) {
        skippedUrls.push({ url, reason: "Live URL reading is not available on this server." });
        continue;
      }
      try {
        pages.push(await backend.fetchPage(url));
      } catch (error) {
        skippedUrls.push({ url, reason: error instanceof Error ? error.message : "Fetch failed." });
      }
    }
    if (pages.length === 0) {
      throw new MascotError(
        "invalid",
        "For an existing site, send its public URLs (url and urls) or its pages. Nothing is crawled beyond the pages you list.",
      );
    }
  } else if (!business?.description && !business?.name) {
    throw new MascotError(
      "invalid",
      "For a new site, send business details: at least a name or a description of what the business does.",
    );
  }
  await backend.recordEvent(owner, "site.plan", input.mode);

  let agent: ReturnType<typeof parseSitePlan> = {};
  if (backend.askAgent) {
    try {
      agent = parseSitePlan(
        await backend.askAgent(
          buildSitePlanPrompt({ mode: input.mode, character: input.character, pages, business }),
        ),
        input.character,
        input.mode === "existing" ? pages.map((page) => page.route) : [],
      );
    } catch {
      agent = {};
    }
  }
  const businessLine =
    agent.business ??
    business?.description ??
    business?.name ??
    pages[0]?.purpose ??
    "the business";
  const hints = [
    businessLine,
    ...(business?.services ?? []),
    ...pages.flatMap((page) => [page.purpose, ...(page.sections ?? []).map((s) => s.copy)]),
  ]
    .filter(Boolean)
    .join(" ")
    .slice(0, 6000);
  // The character must fit the business (Mochi is 17: no bars or nightlife).
  let theme: ReturnType<typeof deriveTheme>;
  try {
    theme = deriveTheme({ business: businessLine, hints });
  } catch {
    // Page copy is not theme text; when it does not pass the filter, match on hints only.
    theme = deriveTheme({ hints });
  }
  const problem = theme && characterFitProblem(input.character, theme);
  if (problem) throw new MascotError("invalid", problem);

  const ruled =
    input.mode === "existing"
      ? pagesFromSite(pages, input.character)
      : starterPages(business?.name ?? "the business", input.character, {
          shop: /\b(shop|store|products?|e-?commerce|sell)\b/iu.test(hints),
          pricing: /\b(price|pricing|rates?|packages?)\b/iu.test(hints),
        });
  const plan: SitePlan = {
    id: randomUUID(),
    owner,
    mode: input.mode,
    character: input.character,
    siteName: (business?.name ?? input.url ?? "").replace(/\s+/gu, " ").trim().slice(0, 80),
    business: businessLine.slice(0, 160),
    ...((agent.tone ?? business?.tone) ? { tone: agent.tone ?? business?.tone } : {}),
    ...(input.url ? { url: input.url } : {}),
    pages: tidyPages(pagesWanted(agent.pages ?? ruled, business?.pagesWanted, input.character)),
    delivery,
    ...(input.brandColour && /^#[0-9a-f]{6}$/iu.test(input.brandColour)
      ? { brandColour: input.brandColour.toLowerCase() }
      : {}),
    planner: agent.pages ? "agent" : "rules",
    status: "draft",
    createdAt: iso(now(backend)),
    ...(business ? { brief: briefFrom(business) } : {}),
    ...(input.mode === "existing" ? { source: sourceFrom(pages) } : {}),
  };
  await plans.save(plan);
  return {
    ...planView(plan, await backend.balance(owner)),
    ...(skippedUrls.length > 0 ? { skippedUrls } : {}),
  };
}

export type SiteEdits = {
  removePages?: string[];
  addPages?: { route: string; title?: string; purpose?: string; sections?: SectionKind[] }[];
  removeSections?: { route: string; heading: string }[];
  addSections?: { route: string; kind: SectionKind; heading?: string; outline?: string }[];
  repo?: string | null;
};

/** Show a saved plan again, or apply the customer's edits to it. Free. */
export async function editSitePlan(
  backend: MascotBackend,
  owner: string,
  input: { planId: string; edits?: SiteEdits },
) {
  const plans = store(backend);
  const found = await plans.get(owner, input.planId);
  if (!found)
    throw new MascotError("not_found", "No site plan with this id belongs to this account.");
  const edits = input.edits;
  if (!edits) return planView(found, await backend.balance(owner));

  let pages = found.pages.map((page) => ({ ...page, sections: [...page.sections] }));
  const removePages = new Set((edits.removePages ?? []).map(normaliseRoute));
  if (removePages.has("/")) throw new MascotError("invalid", "The home page cannot be removed.");
  pages = pages.filter((page) => !removePages.has(page.route));
  for (const added of edits.addPages ?? []) {
    const route = normaliseRoute(added.route);
    if (pages.some((page) => page.route === route)) continue;
    const title = plain(added.title, "page title", 60) ?? route;
    const kinds = added.sections?.length ? added.sections : (["services"] as SectionKind[]);
    pages.push({
      route,
      title,
      purpose: plain(added.purpose, "page purpose", 200) ?? `The ${title.toLowerCase()} page`,
      sections: kinds.map((kind) => section(kind, found.character, title, added.purpose ?? "")),
    });
  }
  for (const removed of edits.removeSections ?? []) {
    const page = pages.find((candidate) => candidate.route === normaliseRoute(removed.route));
    if (page) page.sections = page.sections.filter((s) => s.heading !== removed.heading);
  }
  for (const added of edits.addSections ?? []) {
    const page = pages.find((candidate) => candidate.route === normaliseRoute(added.route));
    if (!page) throw new MascotError("invalid", `No page ${added.route} in this plan.`);
    page.sections.push(
      section(
        added.kind,
        found.character,
        plain(added.heading, "section heading", 80) ?? added.kind,
        plain(added.outline, "section outline", 300) ?? "",
      ),
    );
  }
  const plan: SitePlan = {
    ...found,
    pages: tidyPages(pages.filter((page) => page.sections.length > 0)),
    delivery:
      edits.repo === null
        ? { hosted: true }
        : edits.repo === undefined
          ? found.delivery
          : parseDelivery({ repo: edits.repo }),
  };
  await plans.save(plan);
  return planView(plan, await backend.balance(owner));
}

// ---- Metering (used by the build step) -------------------------------------

/**
 * Hold the approved estimate's top from the balance before a build starts.
 * Idempotent on the build id. Returns false when the balance is too low.
 */
export async function holdBuildCredits(
  backend: MascotBackend,
  owner: string,
  buildId: string,
  cap: number,
): Promise<boolean> {
  if ((await backend.balance(owner)) < cap) return false;
  await backend.addLedgerEntry(owner, `site:hold:${buildId}`, -cap, "Site build hold");
  return true;
}

/**
 * Settle a finished build: release the hold and charge what was used, never
 * more than the cap. Both entries are idempotent, so a retry never double-charges.
 */
export async function settleBuildCredits(
  backend: MascotBackend,
  owner: string,
  buildId: string,
  cap: number,
  used: number,
): Promise<number> {
  const charge = Math.min(cap, Math.max(0, Math.ceil(used)));
  await backend.addLedgerEntry(owner, `site:release:${buildId}`, cap, "Site build hold released");
  if (charge > 0) {
    await backend.addLedgerEntry(owner, `site:charge:${buildId}`, -charge, "Site build");
  }
  return charge;
}
