"use client";

import { Link } from "@tanstack/react-router";
import { useState, type ReactNode } from "react";

import { characterSystems, type CharacterId } from "@/lib/anuime/characters";
import { createAnuimeRecipe } from "@/lib/anuime/recipe";

import { AnuimeBridgeLoader } from "../../../registry/items/components/anuime-bridge-loader/anuime-bridge-loader";
import { AnuimeBuildButton } from "../../../registry/items/components/anuime-build-button/anuime-build-button";
import { AnuimeCheckbox } from "../../../registry/items/components/anuime-checkbox/anuime-checkbox";
import { AnuimeCutButton } from "../../../registry/items/components/anuime-cut-button/anuime-cut-button";
import { AnuimeCutLoader } from "../../../registry/items/components/anuime-cut-loader/anuime-cut-loader";
import { AnuimeCutsMeter } from "../../../registry/items/components/anuime-cuts-meter/anuime-cuts-meter";
import { AnuimeEmptyState } from "../../../registry/items/components/anuime-empty-state/anuime-empty-state";
import { AnuimeHeatGauge } from "../../../registry/items/components/anuime-heat-gauge/anuime-heat-gauge";
import { AnuimeMemoryMoon } from "../../../registry/items/components/anuime-memory-moon/anuime-memory-moon";
import { AnuimeOrbitLoader } from "../../../registry/items/components/anuime-orbit-loader/anuime-orbit-loader";
import { AnuimeProgress } from "../../../registry/items/components/anuime-progress/anuime-progress";
import { AnuimeSpinner } from "../../../registry/items/components/anuime-spinner/anuime-spinner";
import { AnuimeSwitch } from "../../../registry/items/components/anuime-switch/anuime-switch";
import { AnuimeWishButton } from "../../../registry/items/components/anuime-wish-button/anuime-wish-button";

export function CharacterThemeSurface({
  character,
  mode,
  children,
  className = "",
}: {
  character: CharacterId;
  mode?: "light" | "dark";
  children: ReactNode;
  className?: string;
}) {
  return (
    <div
      data-character-theme={character}
      data-mode={mode}
      className={`anuime-system anuime-system-${character} ${mode === "dark" ? "dark" : ""} ${className}`}
    >
      {children}
    </div>
  );
}

export function SignatureControl({
  character,
  compact = false,
}: {
  character: CharacterId;
  compact?: boolean;
}) {
  const recipe = createAnuimeRecipe(character);

  if (character === "kira") {
    return (
      <AnuimeCheckbox
        recipe={recipe}
        defaultChecked
        label={compact ? "Blade trace" : "Trace the next action"}
        description={compact ? undefined : "Angular check; collar-ring focus; no pill geometry."}
      />
    );
  }

  if (character === "mochi") {
    return (
      <AnuimeSwitch
        recipe={recipe}
        defaultChecked
        label={compact ? "Pearl clasp" : "Settle the pearl clasp"}
        description={compact ? undefined : "A pearl thumb with a restrained lavender rim."}
      />
    );
  }

  return (
    <AnuimeProgress
      recipe={recipe}
      label={compact ? "Strap assembly" : "Dock the strap assembly"}
      value={68}
    />
  );
}

const rivet = {
  image: "/characters/cast/rivet.webp",
  doneImage: "/characters/cast/rivet-ok.webp",
};

/** The small sign that something is on its way, in the character's own shape. */
export function ExpressiveLoader({ character }: { character: CharacterId }) {
  return (
    <AnuimeSpinner
      character={character}
      size="lg"
      label={`${characterSystems[character].name} is loading`}
    />
  );
}

/** How far something is, drawn the way only this character does it. */
export function SpecialLoader({
  character,
  value = 72,
}: {
  character: CharacterId;
  value?: number;
}) {
  if (character === "kira") return <AnuimeCutLoader value={value} label="Loading" />;
  if (character === "mochi") return <AnuimeOrbitLoader value={value} label="Loading" />;
  return <AnuimeBridgeLoader value={value} label="Loading" {...rivet} />;
}

export function SpecialButton({ character }: { character: CharacterId }) {
  if (character === "kira") return <AnuimeCutButton />;
  if (character === "mochi") return <AnuimeWishButton />;
  return <AnuimeBuildButton />;
}

/** What is left of the character's power. The button on it starts the count again. */
export function SpecialMeter({ character }: { character: CharacterId }) {
  const start = { kira: 12, mochi: 8, atlas: 6 }[character];
  const [count, setCount] = useState(start);
  if (character === "kira") return <AnuimeCutsMeter used={count} onRest={() => setCount(0)} />;
  if (character === "mochi") return <AnuimeMemoryMoon left={count} onAction={() => setCount(12)} />;
  return <AnuimeHeatGauge value={count} onAction={() => setCount(0)} />;
}

export function ExpressiveMomentRow({ character }: { character: CharacterId }) {
  return (
    <div className="grid gap-3 lg:grid-cols-2">
      <Moment title="Waiting">
        <SpecialLoader character={character} />
      </Moment>
      <Moment title="Main action">
        <SpecialButton character={character} />
      </Moment>
      <Moment title="Power left">
        <SpecialMeter key={character} character={character} />
      </Moment>
      <Moment title="Nothing here yet">
        <AnuimeEmptyState character={character} />
      </Moment>
    </div>
  );
}

export function CharacterSystemCard({ character }: { character: CharacterId }) {
  const system = characterSystems[character];

  return (
    <CharacterThemeSurface
      character={character}
      className="group relative overflow-hidden border bg-background text-foreground"
    >
      <div className="anuime-card-motif" aria-hidden="true" />
      <div className="relative grid min-h-[23rem] content-between gap-8 p-6">
        <div>
          <p className="font-mono text-xs tracking-[0.18em] text-muted-foreground uppercase">
            {system.adjective} · {system.role}
          </p>
          <h3 className="mt-3 text-3xl font-semibold tracking-tight">{system.name}</h3>
          <p className="mt-2 text-lg font-medium">{system.tagline}</p>
          <p className="mt-4 text-sm leading-6 text-muted-foreground">{system.description}</p>
        </div>
        <div className="anuime-signature-panel border bg-[var(--anuime-surface)] p-4">
          <SignatureControl character={character} compact />
        </div>
        <Link
          to="/characters/$character"
          params={{ character }}
          className="font-mono text-xs font-semibold tracking-[0.12em] text-foreground uppercase"
        >
          Open {system.name} system →
        </Link>
      </div>
    </CharacterThemeSurface>
  );
}

function Moment({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="grid min-h-44 min-w-0 place-items-center border bg-[var(--anuime-surface)] p-5 text-center">
      <div className="w-full min-w-0">
        <div className="grid min-h-24 min-w-0 place-items-center">{children}</div>
        <p className="mt-3 font-mono text-[11px] tracking-[0.14em] text-muted-foreground uppercase">
          {title}
        </p>
      </div>
    </div>
  );
}
