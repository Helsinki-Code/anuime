import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";

import { performerCue, useUniverse } from "@/components/universe/universe-provider";
import { ExperienceControls, useExperience } from "@/components/worlds/experience-provider";
import { WorldStage } from "@/components/worlds/world-stage";
import {
  characterCanon,
  clipCategories,
  clipInventory,
  clipQuota,
  performerStates,
} from "@/lib/anuime/universe";
import type { AnimationClipSpec, ClipCategory } from "@/lib/anuime/universe";
import { characterCues, worldIds } from "@/lib/anuime/worlds";
import type { CharacterCue } from "@/lib/anuime/worlds";

import { getSeoHead } from "../lib/seo";

export const Route = createFileRoute("/motion")({
  head: () =>
    getSeoHead({
      title: "Motion — the character animation library",
      description:
        "Browse the 30-clip animation inventory for Kira, Mochi and Atlas, play each clip on the live character and drive the performer runtime.",
      path: "/motion",
    }),
  component: MotionPage,
});

function asCue(clip: string): CharacterCue {
  return characterCues.find((cue) => cue === clip) ?? "idle";
}

function MotionPage() {
  const { character, selectCharacter, performer, request } = useUniverse();
  const { resolved } = useExperience();
  const [category, setCategory] = useState<ClipCategory | "all">("all");
  const [selected, setSelected] = useState<AnimationClipSpec | null>(null);
  const [pulse, setPulse] = useState(0);
  const inventory = clipInventory[character];
  const visible = useMemo(
    () => (category === "all" ? inventory : inventory.filter((clip) => clip.category === category)),
    [category, inventory],
  );
  const performerDriven = performer.state !== "idle";
  const cue = performerDriven
    ? asCue(performerCue(performer))
    : selected
      ? asCue(selected.runtimeClip)
      : "idle";
  const activeClip = selected && selected.character === character ? selected : null;

  return (
    <main>
      <WorldStage
        worldId={character}
        theme="dark"
        model={resolved.render3d}
        cue={cue}
        pulse={pulse + Math.round(performer.startedAt)}
        className={`motion-stage anuime-system-${character} dark border-b`}
      >
        <div className="motion-layout mx-auto grid max-w-7xl gap-8 px-5 py-10 lg:px-8">
          <div className="motion-copy">
            <p className="font-mono text-xs tracking-[0.18em] text-muted-foreground uppercase">
              Motion library
            </p>
            <h1 className="mt-3 text-4xl font-semibold tracking-tight sm:text-5xl">
              {characterCanon[character].name} in motion
            </h1>
            <p className="mt-4 max-w-xl leading-7 text-muted-foreground">
              Thirty authored clips per character, grouped by purpose. Every clip runs through the
              performer runtime, so a higher-priority state always interrupts a lower one cleanly.
            </p>
            <div role="group" aria-label="Character" className="mt-6 flex flex-wrap gap-2">
              {worldIds.map((id) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={id === character}
                  className="motion-chip"
                  onClick={() => {
                    selectCharacter(id);
                    setSelected(null);
                  }}
                >
                  {characterCanon[id].name}
                </button>
              ))}
            </div>
            <div role="group" aria-label="Performer state" className="mt-4 flex flex-wrap gap-2">
              {performerStates
                .filter((state) => state !== "idle" && state !== "speaking")
                .map((state) => (
                  <button
                    key={state}
                    type="button"
                    className="motion-chip"
                    aria-pressed={performer.state === state}
                    onClick={() => request(state)}
                  >
                    {state}
                  </button>
                ))}
            </div>
            <p className="mt-3 font-mono text-[11px] text-muted-foreground" aria-live="polite">
              Performer: {performer.state}
              {performer.queued ? ` · queued ${performer.queued}` : ""}
            </p>
          </div>
          <div
            className="motion-slot world-character-slot"
            data-character-slot
            aria-hidden="true"
          />
        </div>
        <div className="mx-auto max-w-7xl px-5 pb-5 lg:px-8">
          <ExperienceControls />
        </div>
      </WorldStage>

      <section className="mx-auto max-w-7xl px-5 py-12 lg:px-8">
        <div role="group" aria-label="Clip category" className="flex flex-wrap gap-2">
          <button
            type="button"
            className="motion-chip"
            aria-pressed={category === "all"}
            onClick={() => setCategory("all")}
          >
            All · {inventory.length}
          </button>
          {clipCategories.map((item) => (
            <button
              key={item}
              type="button"
              className="motion-chip"
              aria-pressed={category === item}
              onClick={() => setCategory(item)}
            >
              {item} · {clipQuota[item]}
            </button>
          ))}
        </div>

        <ul className="mt-6 grid gap-px border bg-border sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((clip) => (
            <li key={clip.id} className="bg-background">
              <button
                type="button"
                className="motion-clip"
                aria-pressed={activeClip?.id === clip.id}
                onClick={() => {
                  setSelected(clip);
                  setPulse((value) => value + 1);
                }}
              >
                <span className="font-mono text-[10px] tracking-[0.14em] text-muted-foreground uppercase">
                  {clip.category} · {clip.durationSeconds.toFixed(1)}s{clip.loop ? " · loop" : ""}
                </span>
                <span className="mt-1 block font-semibold">{clip.label}</span>
                <PhaseBar clip={clip} />
                <span className="mt-2 block text-xs text-muted-foreground">
                  State {clip.state} · plays “{clip.runtimeClip}” until the authored clip ships (
                  {clip.status})
                </span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}

function PhaseBar({ clip }: { clip: AnimationClipSpec }) {
  // Phases are cumulative fractions of the clip (end of anticipation, movement, impact, ...).
  const { anticipation, movement, impact, followThrough } = clip.phases;
  const parts = [
    ["Anticipation", anticipation],
    ["Movement", movement - anticipation],
    ["Impact", impact - movement],
    ["Follow-through", followThrough - impact],
    ["Recovery", 1 - followThrough],
  ] as const;
  return (
    <span
      role="img"
      className="motion-phases"
      aria-label={parts.map(([n, v]) => `${n} ${Math.round(v * 100)}%`).join(", ")}
    >
      {parts.map(([name, value]) => (
        <span key={name} style={{ flexGrow: value }} title={name} />
      ))}
    </span>
  );
}
