// The site builder's planning step: AnUIme's own agent reads the customer's
// site or business details and proposes the pages and sections. Everything it
// says is validated here; anything invalid is dropped and the rules planner
// fills in.

import type { ScanPage } from "./mascot-plan.js";
import { filterThemeText } from "./mascot-theme.js";
import type { CharacterId } from "./schema.js";
import {
  normaliseRoute,
  SECTION_KINDS,
  section,
  SITE_LIMITS,
  type SectionKind,
  type SitePage,
} from "./site-plan.js";

export type SiteBusiness = {
  name?: string;
  description?: string;
  audience?: string;
  services?: string[];
  location?: string;
  contact?: string;
  pagesWanted?: string[];
  tone?: string;
};

export type SiteAgentPlan = { business?: string; tone?: string; pages?: SitePage[] };

export function buildSitePlanPrompt(input: {
  mode: "existing" | "new";
  character: CharacterId;
  pages: readonly ScanPage[];
  business?: SiteBusiness;
}): string {
  const pages = input.pages.slice(0, SITE_LIMITS.maxPages).map((page) => ({
    route: page.route,
    purpose: page.purpose?.slice(0, 300),
    sections: (page.sections ?? []).slice(0, 15).map((found) => ({
      name: found.name.slice(0, 80),
      copy: found.copy?.slice(0, 400),
    })),
  }));
  return [
    "You are AnUIme's site planner. You plan a complete small-business website that AnUIme will build from its own tested section blocks, styled as one anime character's world.",
    input.mode === "existing"
      ? "The customer has a site already. Keep its routes and its real content (services, prices, contact details, wording) and plan the rebuilt pages. Never invent facts the site does not state."
      : "The customer has no site yet. Plan the pages a visitor needs from the business details below. Where a fact is unknown, write the outline as a placeholder the customer fills in (for example 'Opening hours: to confirm').",
    "Answer with JSON only, in this shape:",
    JSON.stringify({
      business: "what the business does, one line",
      tone: "how the copy should sound for this business, one line",
      pages: [
        {
          route: "/",
          title: "Home",
          purpose: "what the page is for, one line",
          sections: [
            {
              kind: SECTION_KINDS.join("|"),
              heading: "the section's heading",
              outline: "what the section says, one or two lines, from the real content",
              image: "true only where a mascot illustration helps",
            },
          ],
        },
      ],
    }),
    "Rules:",
    `- 1 to ${SITE_LIMITS.maxPages} pages, up to ${SITE_LIMITS.maxSectionsPerPage} sections a page, at most ${SITE_LIMITS.maxImages} images in all. The home page is "/".`,
    "- Use only the section kinds listed. Start every page with a navbar section only on the home page; other pages share it.",
    "- Plain, honest copy for the business. No medical, legal or financial promises, no fake reviews or fake numbers.",
    `- The character is ${input.character}; do not describe the character, only the site.`,
    input.business ? `Business details: ${JSON.stringify(input.business).slice(0, 3000)}` : "",
    pages.length > 0 ? `Current site: ${JSON.stringify(pages)}` : "",
  ]
    .filter(Boolean)
    .join("\n");
}

const text = (value: unknown, field: string, max: number) => {
  if (typeof value !== "string") return undefined;
  try {
    return filterThemeText(value, field, max);
  } catch {
    return undefined;
  }
};

const isKind = (value: unknown): value is SectionKind =>
  typeof value === "string" && (SECTION_KINDS as readonly string[]).includes(value);

/** Read the agent's plan. Anything invalid is dropped, never trusted. */
export function parseSitePlan(
  answer: string,
  character: CharacterId,
  knownRoutes: readonly string[],
): SiteAgentPlan {
  const json = answer.match(/\{[\s\S]*\}/u)?.[0];
  if (!json) return {};
  let raw: unknown;
  try {
    raw = JSON.parse(json);
  } catch {
    return {};
  }
  if (!raw || typeof raw !== "object") return {};
  const value = raw as { business?: unknown; tone?: unknown; pages?: unknown };
  const routes = new Set(knownRoutes.map(normaliseRoute));
  const pages: SitePage[] = [];
  const seen = new Set<string>();
  for (const candidate of Array.isArray(value.pages) ? value.pages : []) {
    if (!candidate || typeof candidate !== "object") continue;
    const page = candidate as Record<string, unknown>;
    if (typeof page.route !== "string") continue;
    const route = normaliseRoute(page.route);
    // On an existing site the agent may not invent routes the site does not have,
    // except the standard ones every small business site can add.
    if (routes.size > 0 && !routes.has(route) && !["/", "/contact", "/about"].includes(route)) {
      continue;
    }
    if (seen.has(route)) continue;
    const sections = (Array.isArray(page.sections) ? page.sections : [])
      .flatMap((found: unknown) => {
        if (!found || typeof found !== "object") return [];
        const item = found as Record<string, unknown>;
        if (!isKind(item.kind)) return [];
        const heading = text(item.heading, "section heading", 80) ?? item.kind;
        const outline = text(item.outline, "section outline", 300) ?? "";
        return [section(item.kind, character, heading, outline, item.image === true)];
      })
      .slice(0, SITE_LIMITS.maxSectionsPerPage);
    if (sections.length === 0) continue;
    seen.add(route);
    pages.push({
      route,
      title: text(page.title, "page title", 60) ?? route,
      purpose: text(page.purpose, "page purpose", 200) ?? "",
      sections,
    });
    if (pages.length >= SITE_LIMITS.maxPages) break;
  }
  if (!pages.some((page) => page.route === "/")) return {};
  return {
    business: text(value.business, "business", 160),
    tone: text(value.tone, "tone", 160),
    pages,
  };
}
