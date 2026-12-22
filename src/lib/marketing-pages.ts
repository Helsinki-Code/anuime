import { collections, products } from "../shop/catalog.ts";

/**
 * Search metadata for the commerce and marketing pages. These pages render through `Shop`
 * or custom components, so their titles and descriptions live here, next to the list of
 * paths the sitemap must include.
 */
export type MarketingPageSeo = {
  path: string;
  title: string;
  description: string;
  image?: string;
  imageAlt?: string;
};

export const templateSlugs = ["kira", "mochi", "atlas"] as const;
export type TemplateSlug = (typeof templateSlugs)[number];

export function isTemplateSlug(value: string): value is TemplateSlug {
  return (templateSlugs as readonly string[]).includes(value);
}

export function isProCollection(value: string): value is keyof typeof collections {
  return Object.hasOwn(collections, value);
}

const templateSeo: Record<TemplateSlug, Omit<MarketingPageSeo, "path">> = {
  kira: {
    title: "Kira Creator Portfolio Template for React + Tailwind",
    description: `An anime-styled developer portfolio template with a project gallery, case studies, writing and a contact page. React, TypeScript and Tailwind. $${products.kira.price}, one-time.`,
    image: "/articles/og/template-kira.jpg",
    imageAlt: "Kira creator portfolio template in AnUIme's neon signal style",
  },
  mochi: {
    title: "Mochi Community Hub Template for React + Tailwind",
    description: `A kawaii community app template with a member feed, events calendar, achievements and rankings. React, TypeScript and Tailwind. $${products.mochi.price}, one-time.`,
    image: "/articles/og/template-mochi.jpg",
    imageAlt: "Mochi community hub template in AnUIme's soft pastel style",
  },
  atlas: {
    title: "Atlas SaaS Starter Template: React, Supabase, Stripe",
    description: `A full-stack SaaS starter with Supabase auth, team workspaces and Stripe billing, styled as an engineering console. React, TypeScript, Tailwind. $${products.atlas.price}.`,
    image: "/articles/og/template-atlas.jpg",
    imageAlt: "Atlas SaaS starter template in AnUIme's blueprint engineering style",
  },
};

const staticMarketingPages: MarketingPageSeo[] = [
  {
    path: "/pricing",
    title: "Pricing: Free Components, Pro Screens and Templates",
    description: `Every AnUIme component is free and MIT-licensed. Pro adds 40 production screens for $${products.pro.price}/year; templates start at $${products.kira.price}; agency licences at $${products.agency.price}/year.`,
  },
  {
    path: "/templates",
    title: "Anime-Styled React Templates: Portfolio, Community, SaaS",
    description:
      "Three production React + Tailwind templates, one per AnUIme character: a Kira creator portfolio, a Mochi community hub and an Atlas SaaS starter with Supabase and Stripe.",
  },
  {
    path: "/pro",
    title: "AnUIme Pro: 40 Production Screens in Three Design Systems",
    description: `Pro unlocks 40 ready screens across 10 collections (auth, onboarding, billing, dashboards, AI chat and more), each in Kira, Mochi and Atlas styles. $${products.pro.price}/year.`,
  },
  {
    path: "/agency",
    title: "Agency Licence: AnUIme for Client Projects",
    description: `Ten seats, every Pro flow and unlimited client projects for $${products.agency.price}/year. Ship character-driven React interfaces for clients without per-project fees.`,
  },
  {
    path: "/custom",
    title: "Custom Character Design Systems for Brands",
    description:
      "Commission an original character and a full React design system built around it: tokens, motion, components and a Studio scene. Custom systems start at $1,500.",
  },
  {
    path: "/showcase",
    title: "Showcase: Interfaces Built with AnUIme",
    description:
      "Portfolios, community apps and SaaS dashboards built with AnUIme's Kira, Mochi and Atlas design systems. See the templates live and how each character changes the same screen.",
  },
  {
    path: "/license",
    title: "Licence: MIT Components and Commercial Templates",
    description:
      "AnUIme components are MIT-licensed and free for commercial use. Templates, Pro and agency licences add paid assets; this page explains what each licence lets you ship.",
  },
  {
    path: "/about",
    title: "About AnUIme: Characters as Design Systems",
    description:
      "AnUIme is an open-source, shadcn-compatible React component library built around three original characters. Who makes it, why it exists and how to get in touch.",
  },
];

for (const slug of templateSlugs) {
  staticMarketingPages.push({ path: `/templates/${slug}`, ...templateSeo[slug] });
}

for (const [collection, screens] of Object.entries(collections)) {
  const label = collection === "ai" ? "AI" : collection[0].toUpperCase() + collection.slice(1);
  staticMarketingPages.push({
    path: `/pro/${collection}`,
    title: `${label} Screens for React: Pro Collection`,
    description: `Ready-made ${label.toLowerCase()} screens for React + Tailwind: ${screens.join(", ")}. Each ships in Kira, Mochi and Atlas styles with AnUIme Pro.`,
  });
}

export const marketingPages: readonly MarketingPageSeo[] = staticMarketingPages;

const marketingPagesByPath = new Map(marketingPages.map((page) => [page.path, page]));

export function getMarketingPageLabel(path: string): string {
  const segment = path.split("/").filter(Boolean).at(-1) ?? "Home";

  return segment === "ai" ? "AI" : segment[0].toUpperCase() + segment.slice(1);
}

export function getMarketingPageSeo(path: string): MarketingPageSeo {
  const page = marketingPagesByPath.get(path);

  if (!page) {
    throw new Error(`Missing marketing SEO entry for ${path}`);
  }

  return page;
}

/** Pages that render their own heads but were missing from the sitemap. */
export const additionalSitemapPaths = [
  "/story",
  "/powers",
  "/themes",
  "/quality",
  "/design-philosophy",
] as const;
