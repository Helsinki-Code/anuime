import { Link, createFileRoute } from "@tanstack/react-router";

import { CharacterThemeSurface } from "@/components/anuime-v2/system-preview";
import { characterBibles, characterCanon, sharedStory } from "@/lib/anuime/universe";

import { getSeoHead } from "../lib/seo";

export const Route = createFileRoute("/story")({
  head: () =>
    getSeoHead({
      title: "The story — AnUIme",
      description: sharedStory.summary,
      path: "/story",
    }),
  component: StoryPage,
});

function StoryPage() {
  const { villain } = sharedStory;
  return (
    <main>
      <section className="anuime-grid border-b px-5 py-16 sm:py-24">
        <div className="mx-auto max-w-6xl">
          <p className="font-mono text-xs tracking-[0.2em] text-muted-foreground uppercase">
            The story
          </p>
          <h1 className="mt-4 max-w-4xl text-5xl font-semibold tracking-tight text-balance sm:text-7xl">
            Cut. Remember. Rebuild.
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-muted-foreground">
            {sharedStory.summary}
          </p>
        </div>
      </section>

      <section aria-labelledby="worlds" className="mx-auto max-w-6xl px-5 py-16">
        <h2 id="worlds" className="text-3xl font-semibold">
          Three worlds, one network
        </h2>
        <p className="mt-3 max-w-3xl leading-7 text-muted-foreground">{sharedStory.lattice}</p>
        <ul className="mt-8 grid gap-px border bg-border md:grid-cols-3">
          {sharedStory.worlds.map((world) => (
            <li key={world.name} className="bg-background p-5">
              <p className="font-mono text-[10px] tracking-[0.14em] text-muted-foreground uppercase">
                {characterCanon[world.character].name}'s world
              </p>
              <h3 className="mt-2 text-xl font-semibold">{world.name}</h3>
              <p className="mt-2 leading-7 text-muted-foreground">{world.summary}</p>
            </li>
          ))}
        </ul>
      </section>

      <section aria-labelledby="fracture" className="border-y bg-foreground text-background">
        <div className="mx-auto grid max-w-6xl gap-10 px-5 py-16 lg:grid-cols-2">
          <div>
            <h2 id="fracture" className="text-3xl font-semibold">
              The Fracture
            </h2>
            <p className="mt-4 leading-7 opacity-80">{sharedStory.fracture}</p>
            <p className="mt-4 leading-7 opacity-80">{sharedStory.hook}</p>
          </div>
          <div>
            <p className="font-mono text-xs tracking-[0.18em] uppercase opacity-70">
              The villain · {villain.title}
            </p>
            <h2 className="mt-3 text-3xl font-semibold">{villain.name}</h2>
            <p className="mt-4 leading-7 opacity-80">{villain.summary}</p>
            <blockquote className="mt-4 border-l-2 pl-4 italic">“{villain.creed}”</blockquote>
            <p className="mt-4 leading-7 opacity-80">{villain.power}</p>
            <p className="mt-4 leading-7 opacity-80">{villain.motive}</p>
          </div>
        </div>
      </section>

      <section aria-labelledby="team" className="mx-auto max-w-6xl px-5 py-16">
        <h2 id="team" className="text-3xl font-semibold">
          Why it takes all three
        </h2>
        <ol className="mt-8 grid gap-4 md:grid-cols-3">
          {sharedStory.teamLoop.map((step) => {
            const bible = characterBibles[step.character];
            const canon = characterCanon[step.character];
            return (
              <li key={step.character}>
                <CharacterThemeSurface
                  character={step.character}
                  className="grid h-full content-between gap-6 border p-6"
                >
                  <div>
                    <p className="text-4xl font-semibold">{step.verb}</p>
                    <p className="mt-3 leading-7 text-muted-foreground">{step.summary}</p>
                  </div>
                  <div>
                    <p className="font-semibold">
                      {canon.name} · {canon.title}
                    </p>
                    <p className="mt-1 text-sm text-muted-foreground">{bible.origin.wound}</p>
                    <Link
                      to="/characters/$character"
                      params={{ character: step.character }}
                      hash="bible"
                      className="mt-4 inline-flex font-semibold underline underline-offset-4"
                    >
                      Read {canon.name}'s bible
                    </Link>
                  </div>
                </CharacterThemeSurface>
              </li>
            );
          })}
        </ol>
      </section>
    </main>
  );
}
