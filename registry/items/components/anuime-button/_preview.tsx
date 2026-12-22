"use client";

import { useEffect, useState } from "react";

import type { AnuimeCharacter } from "@/lib/anuime-recipe";

import { AnuimeButton } from "./anuime-button";

const words = {
  kira: { accent: "Accent", ghost: "Ghost", danger: "Delete", run: "Run cut" },
  mochi: { accent: "Lavender", ghost: "Quiet", danger: "Let it go", run: "Make a wish" },
  atlas: { accent: "Live", ghost: "Text", danger: "Demolish", run: "Run check" },
} as const;

export function Preview({ character = "kira" }: { character?: AnuimeCharacter }) {
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    if (!busy) return undefined;
    const timer = globalThis.setTimeout(() => setBusy(false), 1800);
    return () => globalThis.clearTimeout(timer);
  }, [busy]);
  const word = words[character];
  return (
    <div className="mx-auto flex max-w-xl flex-wrap items-center justify-center gap-3">
      <AnuimeButton character={character}>Primary</AnuimeButton>
      <AnuimeButton character={character} variant="secondary">
        Secondary
      </AnuimeButton>
      <AnuimeButton character={character} variant="accent">
        {word.accent}
      </AnuimeButton>
      <AnuimeButton character={character} variant="outline">
        Outline
      </AnuimeButton>
      <AnuimeButton character={character} variant="ghost">
        {word.ghost}
      </AnuimeButton>
      <AnuimeButton character={character} variant="danger">
        {word.danger}
      </AnuimeButton>
      <AnuimeButton
        character={character}
        variant="secondary"
        busy={busy}
        onClick={() => setBusy(true)}
      >
        {word.run}
      </AnuimeButton>
      <AnuimeButton character={character} variant="secondary" disabled>
        Disabled
      </AnuimeButton>
    </div>
  );
}
