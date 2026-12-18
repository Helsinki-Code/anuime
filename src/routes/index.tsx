import { IconArrowRight, IconBrandGithub, IconCode, IconSparkles } from "@tabler/icons-react";
import { Link, createFileRoute } from "@tanstack/react-router";

/* eslint-disable jsx-a11y/no-noninteractive-tabindex -- Scrollable install commands must be keyboard reachable. */
import {
  CharacterSystemCard,
  CharacterThemeSurface,
  ExpressiveLoader,
} from "@/components/anuime-v2/system-preview";
import { SiteLogo } from "@/components/docs/site-logo";
import { TeamLoop } from "@/components/pages/team-loop";
import { Button } from "@/components/ui/button";
import { CharacterOpening } from "@/components/universe/character-select";
import { LiveBuild } from "@/components/universe/live-build";
import { useUniverse } from "@/components/universe/universe-provider";
import { WorldShowcase } from "@/components/worlds/world-showcase";
import type { CharacterId } from "@/lib/anuime/characters";
import { characterIds, characterSystems } from "@/lib/anuime/characters";
import { StoreIntro, StoreEnd } from "@/shop/Shop";

import { getSeoHead } from "../lib/seo";
import { getCanonicalRegistryItemUrl, siteConfig } from "../lib/site-config";

export const Route = createFileRoute("/")({
  head: () =>
    getSeoHead({
      title: "AnUIme — Where characters become design systems",
      description: siteConfig.description,
      path: "/",
    }),
  component: HomePage,
});

const installThemeCommand = (character: CharacterId) =>
  `npx shadcn@latest add ${getCanonicalRegistryItemUrl("anuime-theme-" + character)}`;
const installComponentCommand = `npx shadcn@latest add ${getCanonicalRegistryItemUrl("anuime-checkbox")}`;
const mcpEndpoint = `${siteConfig.homepage}/mcp`;

function HomePage() {
  const { character, selectCharacter } = useUniverse();
  return (
    <main className="overflow-hidden">
      <CharacterOpening />
      <WorldShowcase />
      <TeamLoop />
      <LiveBuild />
      <StoreIntro character={character} choose={selectCharacter} />

      <section className="border-b py-20">
        <div className="mx-auto max-w-7xl px-5 lg:px-8">
          <div className="max-w-3xl">
            <p className="font-mono text-xs tracking-[0.18em] text-muted-foreground uppercase">
              Meet the cast
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight sm:text-5xl">
              Three ways to design the same interaction.
            </h2>
            <p className="mt-5 text-lg leading-8 text-muted-foreground">
              Kira’s blade-trace focus, Mochi’s strung pearl, and Atlas’s docking brackets are
              construction rules. Theme tokens change the atmosphere; geometry preserves identity.
            </p>
          </div>
          <div className="mt-10 grid gap-5 md:grid-cols-3">
            {characterIds.map((character) => (
              <CharacterSystemCard key={character} character={character} />
            ))}
          </div>
        </div>
      </section>

      <section className="border-b bg-muted/20 py-20">
        <div className="mx-auto max-w-7xl px-5 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-[0.7fr_1.3fr] lg:items-end">
            <div>
              <p className="font-mono text-xs tracking-[0.18em] text-muted-foreground uppercase">
                Expressive moments
              </p>
              <h2 className="mt-3 text-3xl font-semibold tracking-tight">
                See how each character handles a wait.
              </h2>
              <p className="mt-4 leading-7 text-muted-foreground">
                Waiting, transition, success, and empty states may assemble the full power motif.
                Everyday controls remain strictly abstract.
              </p>
              <Link
                to="/design-philosophy"
                className="mt-6 inline-flex items-center gap-2 text-sm font-semibold"
              >
                Read the two-tier rule <IconArrowRight className="size-4" />
              </Link>
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              {characterIds.map((character) => (
                <CharacterThemeSurface
                  key={character}
                  character={character}
                  className="grid min-h-48 place-items-center border"
                >
                  <div className="text-center">
                    <ExpressiveLoader character={character} />
                    <p className="mt-3 font-mono text-[11px] tracking-[0.14em] text-muted-foreground uppercase">
                      {characterSystems[character].name} loader
                    </p>
                  </div>
                </CharacterThemeSurface>
              ))}
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-12 px-5 py-20 lg:grid-cols-[0.8fr_1.2fr] lg:px-8 lg:py-24">
        <div>
          <IconCode className="size-6" />
          <h2 className="mt-5 text-3xl font-semibold tracking-tight">
            Install the system you saw.
          </h2>
          <p className="mt-4 max-w-xl leading-7 text-muted-foreground">
            Theme and component packages come from the same registry source used by this site.
            Preview, inspect, and then own the code.
          </p>
        </div>
        <div className="grid gap-3">
          <InstallLine label="1 · Theme" command={installThemeCommand(character)} />
          <InstallLine label="2 · Component" command={installComponentCommand} />
        </div>
      </section>

      <section className="anuime-grid border-y bg-muted/20 px-5 py-20 lg:px-8">
        <div className="mx-auto grid max-w-7xl overflow-hidden rounded-[2rem] border bg-background shadow-[0_28px_90px_-58px_color-mix(in_oklab,var(--foreground)_55%,transparent)] lg:grid-cols-[0.9fr_1.1fr]">
          <div className="flex flex-col items-start justify-center p-7 sm:p-10 lg:p-12">
            <SiteLogo className="h-9 w-40" />
            <p className="mt-8 font-mono text-xs font-semibold tracking-[0.16em] text-muted-foreground uppercase">
              MCP for coding agents
            </p>
            <h2 className="mt-3 text-3xl font-semibold tracking-tight text-balance sm:text-5xl">
              Use AnUIme in your coding agent.
            </h2>
            <p className="mt-5 max-w-xl leading-7 text-muted-foreground">
              Discover components, load schema-validated character personas, compose casts, and
              review code against AnUIme’s construction laws through one remote endpoint.
            </p>
            <Link
              to="/docs/$slug"
              params={{ slug: "mcp" }}
              className="mt-7 inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border bg-background px-5 text-sm font-semibold transition hover:bg-muted"
            >
              Explore the MCP tools
              <IconArrowRight className="size-4" />
            </Link>
          </div>
          <div className="relative flex min-h-96 items-center bg-foreground p-6 text-background sm:p-10">
            <div className="absolute inset-0 [background-image:linear-gradient(to_right,currentColor_1px,transparent_1px),linear-gradient(to_bottom,currentColor_1px,transparent_1px)] [background-size:28px_28px] opacity-20" />
            <div className="relative w-full overflow-hidden rounded-2xl border border-background/15 bg-background/6 shadow-2xl">
              <div className="flex items-center justify-between border-b border-background/15 px-4 py-3">
                <span className="font-mono text-[10px] tracking-[0.16em] text-background/60 uppercase">
                  Remote MCP · Streamable HTTP
                </span>
                <span className="flex items-center gap-2 text-xs text-emerald-300">
                  <span className="size-1.5 rounded-full bg-emerald-300" /> Ready
                </span>
              </div>
              <pre
                tabIndex={0}
                className="overflow-x-auto p-5 font-mono text-sm leading-7 focus-visible:outline-2 focus-visible:outline-offset-[-2px]"
              >
                <code>{mcpEndpoint}</code>
              </pre>
              <div className="grid border-t border-background/15 sm:grid-cols-2">
                {[
                  "list_components",
                  "get_component",
                  "kira · mochi · atlas",
                  "cast · anuime_review",
                ].map((tool) => (
                  <span
                    key={tool}
                    className="border-background/10 px-4 py-3 font-mono text-xs text-background/70 sm:border-r sm:border-b"
                  >
                    {tool}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="border-t px-5 py-20 lg:px-8">
        <div className="mx-auto flex max-w-5xl flex-col items-center border bg-foreground px-6 py-16 text-center text-background sm:px-12">
          <IconSparkles className="size-7" />
          <h2 className="mt-5 max-w-2xl text-3xl font-semibold tracking-tight text-balance sm:text-5xl">
            Build your first scene.
          </h2>
          <div className="mt-8 flex flex-wrap justify-center gap-3">
            <Button size="lg" nativeButton={false} render={<Link to="/studio" />}>
              Open Studio
              <IconArrowRight data-icon="inline-end" />
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="border-background/25 bg-transparent text-background hover:bg-background/10 hover:text-background"
              nativeButton={false}
              render={
                <a href={siteConfig.repositoryUrl} target="_blank" rel="noopener noreferrer" />
              }
            >
              <IconBrandGithub data-icon="inline-start" />
              GitHub · {siteConfig.repository}
            </Button>
          </div>
        </div>
      </section>
      <StoreEnd />
    </main>
  );
}

function InstallLine({ label, command }: { label: string; command: string }) {
  return (
    <div className="overflow-hidden border bg-foreground text-background">
      <p className="border-b border-background/15 px-4 py-2 font-mono text-[10px] tracking-[0.16em] text-background/60 uppercase">
        {label}
      </p>
      <div
        role="region"
        aria-label={`${label} install command`}
        className="overflow-x-auto"
        tabIndex={0}
      >
        <pre className="p-4 text-sm">
          <code>{command}</code>
        </pre>
      </div>
    </div>
  );
}
