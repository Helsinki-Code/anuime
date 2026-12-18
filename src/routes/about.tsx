import { createFileRoute } from "@tanstack/react-router";

import { getMarketingPageSeo } from "../lib/marketing-pages";
import {
  getBreadcrumbJsonLd,
  getOrganizationJsonLd,
  getSeoHead,
  getSoftwareApplicationJsonLd,
  npmPackageUrl,
} from "../lib/seo";
import { siteConfig } from "../lib/site-config";

export const Route = createFileRoute("/about")({
  head: () => {
    const page = getMarketingPageSeo("/about");

    return getSeoHead({
      ...page,
      jsonLd: [
        { "@context": "https://schema.org", ...getOrganizationJsonLd() },
        getSoftwareApplicationJsonLd(),
        getBreadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "About", path: "/about" },
        ]),
      ],
    });
  },
  component: AboutPage,
});

const facts = [
  [
    "What it is",
    "An open-source, shadcn-compatible React component library and design-system studio.",
  ],
  [
    "Characters",
    "Kira (neon signal, developer tools), Mochi (soft pastel, community) and Atlas (blueprint engineering, SaaS).",
  ],
  ["Licence", "Components are MIT-licensed. Templates, Pro and agency licences are paid."],
  ["Install", "npx anuime init --theme kira, then npx anuime add <component>."],
  [
    "For agents",
    "Remote MCP server at https://anuime.com/mcp, plus /llms.txt and Markdown copies of every page.",
  ],
] as const;

function AboutPage() {
  return (
    <main>
      <section className="anuime-grid border-b">
        <div className="mx-auto max-w-4xl px-5 py-16 sm:py-24">
          <p className="font-mono text-xs tracking-[0.2em] text-muted-foreground uppercase">
            About
          </p>
          <h1 className="mt-4 text-4xl font-semibold tracking-tight text-balance sm:text-6xl">
            Characters as design systems.
          </h1>
          <p className="mt-6 text-lg leading-8 text-muted-foreground">
            AnUIme (anuime.com) is an open-source, shadcn-compatible React component library and
            design-system studio built around three original characters: Kira, Mochi, and Atlas.
            Each character is a complete design system, with its own tokens, motion, and signature
            components. Developers install the source with the anuime CLI or the shadcn CLI, and AI
            coding agents can use it through the AnUIme MCP server at anuime.com/mcp.
          </p>
        </div>
      </section>

      <section className="mx-auto max-w-4xl px-5 py-14">
        <h2 className="text-2xl font-semibold tracking-tight">Why it exists</h2>
        <div className="mt-4 space-y-4 text-lg leading-8 text-muted-foreground">
          <p>
            Most component libraries are deliberately neutral, and AI coding agents make that
            neutrality worse: ask three agents for a landing page and you get the same page three
            times. AnUIme starts from the opposite end. A character brief decides the shape
            language, the motion, the copy voice and the empty states, and every control still meets
            the same accessibility bar as a plain primitive.
          </p>
          <p>
            The name combines anime and UI. AnUIme is not anime.js, AniUI or Animate UI, and every
            character is original: no names, art or styles are taken from existing anime series.
          </p>
        </div>

        <h2 className="mt-14 text-2xl font-semibold tracking-tight">At a glance</h2>
        <dl className="mt-6 divide-y rounded-2xl border">
          {facts.map(([term, detail]) => (
            <div key={term} className="grid gap-1 p-5 sm:grid-cols-[10rem_1fr] sm:gap-6">
              <dt className="font-semibold">{term}</dt>
              <dd className="text-muted-foreground">{detail}</dd>
            </div>
          ))}
        </dl>

        <h2 className="mt-14 text-2xl font-semibold tracking-tight">Get in touch</h2>
        <p className="mt-4 text-lg leading-8 text-muted-foreground">
          Report a bug or ask a question on{" "}
          <a
            className="font-semibold text-foreground underline"
            href={`${siteConfig.repositoryUrl}/issues`}
          >
            GitHub issues
          </a>
          , follow releases on{" "}
          <a className="font-semibold text-foreground underline" href={npmPackageUrl}>
            npm
          </a>
          , or{" "}
          <a className="font-semibold text-foreground underline" href="/custom">
            request a custom character system
          </a>
          .
        </p>
      </section>
    </main>
  );
}
