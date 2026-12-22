"use client";

import type { AnuimeCharacter } from "@/lib/anuime-recipe";

import { AnuimeSpinner } from "./anuime-spinner";

export function Preview({ character = "kira" }: { character?: AnuimeCharacter }) {
  return (
    <div className="flex items-center gap-10">
      <AnuimeSpinner character={character} size="sm" label="Loading the small one" />
      <AnuimeSpinner character={character} />
      <AnuimeSpinner character={character} size="lg" label="Loading the large one" />
    </div>
  );
}
