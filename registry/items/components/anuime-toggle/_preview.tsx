"use client";

import type { AnuimeCharacter } from "@/lib/anuime-recipe";

import { AnuimeToggle } from "./anuime-toggle";

export function Preview({ character = "kira" }: { character?: AnuimeCharacter }) {
  return (
    <div className="flex flex-wrap items-center gap-3">
      <AnuimeToggle character={character} defaultPressed>
        Pinned
      </AnuimeToggle>
      <AnuimeToggle character={character}>Muted</AnuimeToggle>
      <AnuimeToggle character={character} disabled>
        Locked
      </AnuimeToggle>
    </div>
  );
}
