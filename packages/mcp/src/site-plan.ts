// The site builder: AnUIme's own agent plans, builds and delivers a whole
// website for the customer. This file holds the plan shape, the section
// catalog (which AnUIme block builds each kind of section), the rules planner
// used when the agent is unavailable, and the pricing: the estimate shown
// before approval and the meter that turns real usage into credits.

import { MascotError, type ScanPage } from "./mascot-plan.js";
import type { CharacterId } from "./schema.js";

export const SECTION_KINDS = [
  "navbar",
  "hero",
  "services",
  "process",
  "stats",
  "testimonials",
  "logos",
  "pricing",
  "faq",
  "about",
  "team",
  "contact",
  "cta",
  "blog",
  "products",
  "careers",
  "signup",
] as const;
export type SectionKind = (typeof SECTION_KINDS)[number];

/** Each section kind is built from a tested AnUIme block, never from scratch. */
const BLOCKS: Record<SectionKind, string | Record<CharacterId, string>> = {
  navbar: "anuime-navbar-section",
  hero: {
    kira: "anuime-hero-signal-section",
    mochi: "anuime-hero-orbit-section",
    atlas: "anuime-hero-bento-section",
  },
  services: "anuime-feature-bento-section",
  process: "anuime-feature-timeline-section",
  stats: "anuime-stats-grid-section",
  testimonials: "anuime-testimonial-grid-section",
  logos: "anuime-logo-cloud-section",
  pricing: "anuime-pricing-cards-section",
  faq: "anuime-faq-accordion-section",
  about: "anuime-leadership-section",
  team: "anuime-team-grid-section",
  contact: "anuime-contact-form-section",
  cta: "anuime-cta-banner-section",
  blog: "anuime-blog-grid-section",
  products: "anuime-product-grid-section",
  careers: "anuime-careers-list-section",
  signup: "anuime-waitlist-form-section",
};

export function blockFor(kind: SectionKind, character: CharacterId): string {
  const block = BLOCKS[kind];
  return typeof block === "string" ? block : block[character];
}

/** Every block name the planner can use, for tests that check they exist. */
export function allSiteBlocks(): string[] {
  return [
    ...new Set(
      Object.values(BLOCKS).flatMap((block) =>
        typeof block === "string" ? [block] : Object.values(block),
      ),
    ),
  ];
}

/** Sections that get a mascot image from Make Mascot. */
const IMAGE_SECTIONS = new Set<SectionKind>(["hero", "about", "cta", "contact", "signup"]);

export const SITE_LIMITS = {
  plansPerDay: 5,
  maxPages: 12,
  maxSectionsPerPage: 10,
  maxImages: 10,
  maxUrls: 12,
};

/**
 * Pay as you go, in the same credits as Make Mascot. The meter covers at least
 * twice the real model and sandbox cost; check the gateway price before changing it.
 */
export const SITE_RATES = {
  tokensPerCredit: 200_000,
  /** Cached input is cheap for AnUIme, so it counts at a tenth. */
  cachedInputWeight: 0.1,
  sandboxMinutesPerCredit: 10,
  creditsPerImage: 1,
  hostingCreditsPerMonth: 10,
};

export type SiteSection = {
  kind: SectionKind;
  heading: string;
  /** What the section says, in a line or two. The agent writes the final copy. */
  outline: string;
  block: string;
  image: boolean;
};

export type SitePage = { route: string; title: string; purpose: string; sections: SiteSection[] };

export type SiteDelivery = { hosted: true; repo?: string };

export type SiteEstimate = {
  low: number;
  high: number;
  /** The most the build can charge. Going past it needs a new approval. */
  cap: number;
  breakdown: { agentTokens: number; sandboxMinutes: number; images: number };
  hostingPerMonth: number;
};

/** The customer's own words, kept so the build agent can write real copy. */
export type SiteBrief = {
  name?: string;
  description?: string;
  audience?: string;
  services?: string[];
  location?: string;
  contact?: string;
  tone?: string;
};

/** An existing site's page copy (trimmed), so the rebuild keeps its words. */
export type SiteSourcePage = { route: string; purpose?: string; copy: string };

export type SitePlan = {
  id: string;
  owner: string;
  mode: "existing" | "new";
  character: CharacterId;
  siteName: string;
  business: string;
  tone?: string;
  url?: string;
  pages: SitePage[];
  delivery: SiteDelivery;
  brandColour?: string;
  planner: "agent" | "rules";
  status: "draft";
  brief?: SiteBrief;
  source?: SiteSourcePage[];
  createdAt: string;
};

const clean = (value: string | undefined, max: number) =>
  (value ?? "").replace(/\s+/gu, " ").trim().slice(0, max);

export function normaliseRoute(route: string): string {
  const path = route.trim().split(/[?#]/u)[0] ?? "/";
  const withSlash = path.startsWith("/") ? path : `/${path}`;
  const tidy = withSlash
    .toLowerCase()
    .replace(/[^a-z0-9/_-]+/gu, "-")
    .replace(/\/+/gu, "/");
  return tidy.length > 1 ? tidy.replace(/\/$/u, "") : "/";
}

export function section(
  kind: SectionKind,
  character: CharacterId,
  heading: string,
  outline: string,
  image?: boolean,
): SiteSection {
  return {
    kind,
    heading: clean(heading, 80) || kind,
    outline: clean(outline, 300),
    block: blockFor(kind, character),
    image: image ?? IMAGE_SECTIONS.has(kind),
  };
}

const KIND_WORDS: [SectionKind, RegExp][] = [
  ["navbar", /\b(nav|menu|header)\b/iu],
  ["hero", /\b(hero|banner|welcome|intro|headline)\b/iu],
  ["pricing", /\b(pric|plans?|rates?|packages?|cost)/iu],
  ["faq", /\b(faq|questions?)\b/iu],
  ["testimonials", /\b(testimonials?|reviews?|clients say|feedback)\b/iu],
  ["team", /\b(team|staff|people|doctors|crew)\b/iu],
  ["about", /\b(about|story|mission|who we are|history)\b/iu],
  ["process", /\b(process|how it works|steps|approach)\b/iu],
  ["stats", /\b(stats|numbers|results|figures)\b/iu],
  ["logos", /\b(logos|partners|trusted by|clients)\b/iu],
  ["contact", /\b(contact|book|appointment|get in touch|location|visit|quote)\b/iu],
  ["blog", /\b(blog|news|articles|posts)\b/iu],
  ["products", /\b(shop|products?|store|menu items|catalog)\b/iu],
  ["careers", /\b(careers|jobs|hiring)\b/iu],
  ["signup", /\b(sign ?up|waitlist|newsletter|subscribe)\b/iu],
  ["cta", /\b(cta|call to action|get started|ready)\b/iu],
  ["services", /\b(services?|features?|what we do|offer|treatments|solutions)\b/iu],
];

export function kindForSection(name: string): SectionKind | undefined {
  return KIND_WORDS.find(([, words]) => words.test(name))?.[0];
}

function titleFor(route: string): string {
  if (route === "/") return "Home";
  const last = route.split("/").filter(Boolean).at(-1) ?? "page";
  return last.replace(/[-_]+/gu, " ").replace(/^\w/u, (letter) => letter.toUpperCase());
}

/** Rebuild an existing site's pages: same routes and content, AnUIme sections. */
export function pagesFromSite(pages: readonly ScanPage[], character: CharacterId): SitePage[] {
  const seen = new Set<string>();
  const result: SitePage[] = [];
  for (const page of pages) {
    const route = normaliseRoute(page.route);
    if (seen.has(route)) continue;
    seen.add(route);
    const sections: SiteSection[] = [];
    for (const found of page.sections ?? []) {
      const kind = kindForSection(found.name) ?? "services";
      if (sections.some((existing) => existing.kind === kind && kind !== "services")) continue;
      sections.push(section(kind, character, found.name, found.copy ?? found.name));
    }
    if (route === "/" && !sections.some((existing) => existing.kind === "hero")) {
      sections.unshift(
        section("hero", character, "Welcome", page.purpose ?? "What the site offers"),
      );
    }
    if (sections.length === 0) {
      sections.push(section("services", character, titleFor(route), page.purpose ?? ""));
    }
    result.push({
      route,
      title: titleFor(route),
      purpose: clean(page.purpose, 200) || `The ${titleFor(route).toLowerCase()} page`,
      sections: sections.slice(0, SITE_LIMITS.maxSectionsPerPage),
    });
  }
  if (!result.some((page) => page.route === "/")) {
    result.unshift(starterPages("the business", character)[0]!);
  }
  return result.slice(0, SITE_LIMITS.maxPages);
}

/** A sensible small-business site when nothing else is known. */
export function starterPages(
  business: string,
  character: CharacterId,
  options: { shop?: boolean; pricing?: boolean } = {},
): SitePage[] {
  const s = (kind: SectionKind, heading: string, outline: string) =>
    section(kind, character, heading, outline);
  const pages: SitePage[] = [
    {
      route: "/",
      title: "Home",
      purpose: `Show what ${business} offers and get visitors to get in touch`,
      sections: [
        s("navbar", "Navigation", "Logo, page links and the main call to action"),
        s("hero", "Hero", `One line on what ${business} does, with the main call to action`),
        s("services", "Services", "The main services, one card each"),
        s("process", "How it works", "Three or four steps from first contact to done"),
        s("testimonials", "Reviews", "Short quotes from real customers"),
        s("cta", "Call to action", "Invite the visitor to book or get in touch"),
      ],
    },
    {
      route: "/about",
      title: "About",
      purpose: `Who runs ${business} and why to trust them`,
      sections: [
        s("about", "Our story", "How the business started and what it stands for"),
        s("team", "Team", "The people a customer will meet"),
        s("stats", "In numbers", "Years in business, customers served, ratings"),
      ],
    },
    {
      route: "/services",
      title: "Services",
      purpose: "Each service in detail",
      sections: [
        s("services", "Services", "Every service with a short description"),
        s("faq", "Questions", "Answers to the questions customers ask most"),
      ],
    },
    {
      route: "/contact",
      title: "Contact",
      purpose: "Make it easy to get in touch or book",
      sections: [s("contact", "Get in touch", "Form, phone, email, address and opening hours")],
    },
  ];
  if (options.pricing) {
    pages[2]!.sections.splice(1, 0, s("pricing", "Prices", "Clear prices or starting prices"));
  }
  if (options.shop) {
    pages.splice(2, 0, {
      route: "/shop",
      title: "Shop",
      purpose: "Browse and buy products",
      sections: [s("products", "Products", "Product cards with price and a buy button")],
    });
  }
  return pages;
}

/** Keep the plan within limits and the image count within Make Mascot's cap. */
export function tidyPages(pages: SitePage[]): SitePage[] {
  let images = 0;
  return pages.slice(0, SITE_LIMITS.maxPages).map((page) => ({
    ...page,
    sections: page.sections.slice(0, SITE_LIMITS.maxSectionsPerPage).map((found) => {
      if (!found.image) return found;
      images += 1;
      return images > SITE_LIMITS.maxImages ? { ...found, image: false } : found;
    }),
  }));
}

export function imageCount(pages: readonly SitePage[]): number {
  return pages.reduce((sum, page) => sum + page.sections.filter((found) => found.image).length, 0);
}

const REPO = /^[A-Za-z0-9-]{1,39}\/[A-Za-z0-9._-]{1,100}$/u;

export function parseDelivery(input: { repo?: string } | undefined): SiteDelivery {
  const repo = input?.repo
    ?.trim()
    .replace(/^https:\/\/github\.com\//u, "")
    .replace(/\.git$/u, "");
  if (repo === undefined || repo === "") return { hosted: true };
  if (!REPO.test(repo) || repo.includes("..")) {
    throw new MascotError("invalid", "repo must be a GitHub repository like owner/name.");
  }
  return { hosted: true, repo };
}

// ---- Pricing --------------------------------------------------------------

/** Typical agent work, measured in tokens, for planning, writing and checking. */
const WORK = {
  basePerSite: 400_000,
  perPage: 250_000,
  perSection: 80_000,
  /** Screenshots and the inspector's look at each page, at two widths. */
  checksPerPage: 120_000,
  sandboxMinutesBase: 8,
  sandboxMinutesPerPage: 3,
};

export function estimateFor(pages: readonly SitePage[]): SiteEstimate {
  const sections = pages.reduce((sum, page) => sum + page.sections.length, 0);
  const agentTokens =
    WORK.basePerSite +
    pages.length * (WORK.perPage + WORK.checksPerPage) +
    sections * WORK.perSection;
  const sandboxMinutes = WORK.sandboxMinutesBase + pages.length * WORK.sandboxMinutesPerPage;
  const images = imageCount(pages);
  const expected = creditsForUsage({ inputTokens: agentTokens, sandboxMinutes, images });
  // Agents vary: a first try can need fixes. The low end assumes it goes
  // smoothly, the high end allows for fixes and is the most that is charged.
  const low = Math.max(1, Math.floor(expected * 0.8));
  const high = Math.ceil(expected * 1.6);
  return {
    low,
    high,
    cap: high,
    breakdown: { agentTokens, sandboxMinutes, images },
    hostingPerMonth: SITE_RATES.hostingCreditsPerMonth,
  };
}

export type SiteUsage = {
  inputTokens?: number;
  cachedInputTokens?: number;
  outputTokens?: number;
  sandboxMinutes?: number;
  images?: number;
};

/** What a build used, in credits, rounded up to whole credits. */
export function creditsForUsage(usage: SiteUsage): number {
  const tokens =
    (usage.inputTokens ?? 0) +
    (usage.outputTokens ?? 0) +
    (usage.cachedInputTokens ?? 0) * SITE_RATES.cachedInputWeight;
  const credits =
    tokens / SITE_RATES.tokensPerCredit +
    (usage.sandboxMinutes ?? 0) / SITE_RATES.sandboxMinutesPerCredit +
    (usage.images ?? 0) * SITE_RATES.creditsPerImage;
  return Math.max(0, Math.ceil(credits - 1e-9));
}

export const SITE_PRICING_SUMMARY = [
  `Agent work: 1 credit per ${SITE_RATES.tokensPerCredit.toLocaleString("en-US")} tokens (cached input counts at a tenth).`,
  `Sandbox time: 1 credit per ${SITE_RATES.sandboxMinutesPerCredit} minutes.`,
  `Mascot images: ${SITE_RATES.creditsPerImage} credit per delivered image; failed tries are free.`,
  `Hosting on AnUIme: ${SITE_RATES.hostingCreditsPerMonth} credits a month per site, first month included. Pushing to your own repo is free.`,
  "The plan and estimate are free. A build never charges more than the approved estimate's top.",
].join(" ");
