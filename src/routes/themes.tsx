import { Link, createFileRoute } from "@tanstack/react-router";
import { useEffect, useState } from "react";

import {
  CharacterThemeSurface,
  SpecialLoader,
  SpecialMeter,
} from "@/components/anuime-v2/system-preview";
import {
  cardShape,
  designSystemElements,
  WorldButton,
  motionSpec,
  typeSample,
} from "@/components/universe/design-system-kits";
import type { DesignSystemElement } from "@/components/universe/design-system-kits";
import { useUniverse } from "@/components/universe/universe-provider";
import type { CharacterId } from "@/lib/anuime/universe";
import { characterCanon } from "@/lib/anuime/universe";
import { worldIds as characterIds } from "@/lib/anuime/worlds";

import { AnuimeDialog } from "../../registry/items/components/anuime-dialog/anuime-dialog";
import { AnuimeInput } from "../../registry/items/components/anuime-input/anuime-input";
import { AnuimeTabs } from "../../registry/items/components/anuime-tabs/anuime-tabs";
import { AnuimeToast } from "../../registry/items/components/anuime-toast/anuime-toast";
import { getSeoHead } from "../lib/seo";

export const Route = createFileRoute("/themes")({
  head: () =>
    getSeoHead({
      title: "Themes — three complete design systems",
      description:
        "Compare Kira, Mochi and Atlas element by element, in light and dark, using the components you install.",
      path: "/themes",
    }),
  component: ThemesPage,
});

const navTabs = [
  { id: "overview", label: "Overview", content: "Three projects are open." },
  { id: "usage", label: "Usage", content: "62 of 100 builds used." },
];

function ElementDemo({
  character,
  element,
  replay,
}: {
  character: CharacterId;
  element: DesignSystemElement;
  replay: number;
}) {
  switch (element) {
    case "Buttons":
      return <WorldButton character={character}>Continue</WorldButton>;
    case "Cards":
      return (
        <div
          className={`w-full max-w-64 bg-[var(--anuime-surface,var(--background))] p-4 ${cardShape[character]}`}
        >
          <p className="text-sm font-semibold">Weekly report</p>
          <p className="mt-6 text-sm text-muted-foreground">12 tasks shipped</p>
        </div>
      );
    case "Inputs":
      return <AnuimeInput character={character} label="Workspace" placeholder="Focus me" />;
    case "Navigation":
      return (
        <AnuimeTabs
          character={character}
          aria-label={`${character} navigation sample`}
          tabs={navTabs}
          defaultTab="usage"
        />
      );
    case "Loading":
      return <SpecialLoader character={character} />;
    case "Success":
      return (
        <AnuimeToast
          key={replay}
          character={character}
          status="success"
          title="Saved"
          description="Everything is in place."
        />
      );
    case "Error":
      return (
        <AnuimeToast
          key={replay}
          character={character}
          status="error"
          title="Couldn't save"
          description="Check the connection."
        />
      );
    case "Dialogs":
      return (
        <AnuimeDialog
          character={character}
          triggerLabel="Delete project"
          title="Delete project?"
          description="This can be undone for 30 days."
        />
      );
    case "Typography":
      return <p className={typeSample[character].className}>{typeSample[character].text}</p>;
    case "Motion":
      return (
        <div className="grid w-full max-w-64 gap-2">
          <div className="relative h-2 overflow-hidden bg-[var(--anuime-subtle,var(--muted))]">
            <span
              key={replay}
              className="themes-motion-dot absolute inset-y-0 left-0 w-1/4 bg-[var(--anuime-accent,var(--primary))]"
              style={{ animationTimingFunction: motionSpec[character].easingCss }}
            />
          </div>
          <p className="font-mono text-[10px] text-muted-foreground">
            {motionSpec[character].duration} · {motionSpec[character].easing}
          </p>
        </div>
      );
  }
  return null;
}

function ThemesPage() {
  const { character: selected, selectCharacter } = useUniverse();
  const [mode, setMode] = useState<"light" | "dark">("dark");
  const [replay, setReplay] = useState(0);
  const [focus, setFocus] = useState<"all" | CharacterId>("all");
  const shown = focus === "all" ? characterIds : [focus];

  // On phones a three-column comparison needs sideways scrolling; start on the site's character.
  useEffect(() => {
    if (window.matchMedia("(max-width: 759px)").matches) setFocus(selected);
    // Only on first visit to the page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <main className="mx-auto max-w-7xl px-5 py-14 lg:px-8 lg:py-20">
      <p className="font-mono text-xs tracking-[0.18em] text-muted-foreground uppercase">Themes</p>
      <h1 className="mt-3 max-w-3xl text-4xl font-semibold tracking-tight sm:text-5xl">
        Three worlds. Three complete design systems.
      </h1>
      <p className="mt-4 max-w-2xl leading-7 text-muted-foreground">
        Every sample below is the installable component, not a mock-up. Switch light and dark, focus
        one character, or replay the entrances.
      </p>

      <div className="sticky top-0 z-20 mt-8 flex flex-wrap items-center gap-3 border-y bg-background/90 py-3 backdrop-blur">
        <div role="group" aria-label="Colour mode" className="flex gap-1">
          {(["light", "dark"] as const).map((value) => (
            <button
              key={value}
              type="button"
              className="motion-chip"
              aria-pressed={mode === value}
              onClick={() => setMode(value)}
            >
              {value}
            </button>
          ))}
        </div>
        <div role="group" aria-label="Characters shown" className="flex flex-wrap gap-1">
          <button
            type="button"
            className="motion-chip"
            aria-pressed={focus === "all"}
            onClick={() => setFocus("all")}
          >
            Compare all
          </button>
          {characterIds.map((id) => (
            <button
              key={id}
              type="button"
              className="motion-chip"
              aria-pressed={focus === id}
              onClick={() => setFocus(id)}
            >
              {characterCanon[id].name}
            </button>
          ))}
        </div>
        <button
          type="button"
          className="motion-chip"
          onClick={() => setReplay((value) => value + 1)}
        >
          Replay motion
        </button>
      </div>

      <div className="mt-8 overflow-x-auto">
        <table
          className={`themes-table w-full border-collapse ${shown.length > 1 ? "min-w-[720px]" : ""}`}
        >
          <caption className="sr-only">Design system elements by character, {mode} mode</caption>
          <thead>
            <tr>
              <th
                scope="col"
                className="w-36 p-3 text-left font-mono text-[11px] tracking-[0.14em] uppercase"
              >
                Element
              </th>
              {shown.map((id) => (
                <th key={id} scope="col" className="p-3 text-left">
                  <span className="text-lg font-semibold">{characterCanon[id].name}</span>
                  {selected === id ? (
                    <span className="ml-2 font-mono text-[10px] tracking-[0.12em] text-muted-foreground uppercase">
                      Site theme
                    </span>
                  ) : (
                    <button
                      type="button"
                      className="ml-2 text-xs underline underline-offset-4"
                      onClick={() => selectCharacter(id)}
                    >
                      Use site-wide
                    </button>
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {designSystemElements.map((row) => (
              <tr key={row.element} className="border-t align-top">
                <th scope="row" className="p-3 text-left text-sm font-semibold">
                  {row.element}
                </th>
                {shown.map((id) => (
                  <td key={id} className="p-0">
                    <CharacterThemeSurface
                      character={id}
                      mode={mode}
                      className="grid h-full min-h-36 content-between gap-4 bg-background p-4 text-foreground"
                    >
                      <p className="font-mono text-[10px] tracking-[0.14em] text-muted-foreground uppercase">
                        {row[id]}
                      </p>
                      <div className="flex min-h-16 items-center">
                        <ElementDemo character={id} element={row.element} replay={replay} />
                      </div>
                    </CharacterThemeSurface>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <section className="mt-16 grid gap-6 lg:grid-cols-3">
        {characterIds.map((id) => (
          <CharacterThemeSurface
            key={id}
            character={id}
            mode={mode}
            className="grid gap-4 border bg-background p-5 text-foreground"
          >
            <p className="font-mono text-[10px] tracking-[0.14em] text-muted-foreground uppercase">
              {characterCanon[id].name} power meter
            </p>
            <SpecialMeter character={id} />
            <Link
              to="/characters/$character"
              params={{ character: id }}
              className="text-sm font-semibold underline underline-offset-4"
            >
              Explore the {characterCanon[id].name} system
            </Link>
          </CharacterThemeSurface>
        ))}
      </section>
    </main>
  );
}
