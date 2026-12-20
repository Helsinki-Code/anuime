import { IconArrowRight } from "@tabler/icons-react";
import { Link, createFileRoute } from "@tanstack/react-router";

import { CharacterThemeSurface, SignatureControl } from "@/components/anuime-v2/system-preview";
import { inkStyle } from "@/components/pages/team-loop";
import { characterIds, characterSystems } from "@/lib/anuime/characters";
import { conceptArt } from "@/lib/anuime/concept-art";
import { characterCanon } from "@/lib/anuime/universe";
import { characterBibles } from "@/lib/anuime/universe/bible";

import { getSeoHead } from "../lib/seo";

export const Route = createFileRoute("/characters/")({
  head: () =>
    getSeoHead({
      title: "Character systems — AnUIme",
      description:
        "Explore Kira, Mochi, and Atlas as complete artifact-to-geometry design systems.",
      path: "/characters",
    }),
  component: CharactersPage,
});

function CharactersPage() {
  return (
    <main>
      <section className="cast-index">
        <div className="cast-index-inner">
          <p className="page-eyebrow">Three worlds · one story</p>
          <h1>Meet the cast.</h1>
          <p className="cast-index-lede">
            Kira cuts, Mochi remembers, Atlas rebuilds. Each one brings a world, a weapon and a
            complete design system you can install.
          </p>
          <div className="cast-index-grid">
            {characterIds.map((character) => {
              const art = conceptArt[character];
              const outfit = art.outfits[art.defaultOutfit] ?? art.outfits[0];
              const canon = characterCanon[character];
              return (
                <Link
                  key={character}
                  to="/characters/$character"
                  params={{ character }}
                  className="cast-card"
                  data-character={character}
                  style={inkStyle(character)}
                >
                  <img src={outfit.src} alt="" width={520} height={1100} loading="lazy" />
                  <span className="cast-card-copy">
                    <span className="cast-card-title">{canon.title}</span>
                    <span className="cast-card-name">{characterBibles[character].fullName}</span>
                    <span className="cast-card-quote">“{canon.quote}”</span>
                    <span className="cast-card-cta">
                      Enter {canon.name}’s world <IconArrowRight className="size-4" />
                    </span>
                  </span>
                </Link>
              );
            })}
          </div>
          <p className="cast-index-lede">
            Have your own character in mind?{" "}
            <Link to="/creators" className="underline underline-offset-4">
              We build it with you and you sell it here
            </Link>
            .
          </p>
        </div>
      </section>

      <section className="border-y bg-muted/20 py-16">
        <div className="mx-auto max-w-7xl px-5 lg:px-8">
          <div className="mb-8 max-w-2xl">
            <p className="font-mono text-xs tracking-[0.18em] text-muted-foreground uppercase">
              Geometry parity
            </p>
            <h2 className="mt-3 text-3xl font-semibold">Light draws. Dark emits.</h2>
            <p className="mt-3 text-muted-foreground">
              Both modes keep the same component geometry. Only atmosphere, luminance, and
              restrained emission change.
            </p>
          </div>
          <div className="grid gap-5 lg:grid-cols-3">
            {characterIds.map((character) => (
              <div key={character} className="grid grid-cols-2 border">
                {(["light", "dark"] as const).map((mode) => (
                  <CharacterThemeSurface
                    key={mode}
                    character={character}
                    mode={mode}
                    className="grid min-h-52 content-between gap-6 p-4"
                  >
                    <p className="font-mono text-[10px] tracking-[0.16em] text-muted-foreground uppercase">
                      {characterSystems[character].name} · {mode}
                    </p>
                    <SignatureControl character={character} compact />
                  </CharacterThemeSurface>
                ))}
              </div>
            ))}
          </div>
          <Link
            to="/design-philosophy"
            className="mt-8 inline-flex items-center gap-2 text-sm font-semibold"
          >
            See how the rule works <IconArrowRight className="size-4" />
          </Link>
        </div>
      </section>
    </main>
  );
}
