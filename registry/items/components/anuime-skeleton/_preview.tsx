"use client";

import type { AnuimeCharacter } from "@/lib/anuime-recipe";

import { AnuimeSkeleton } from "./anuime-skeleton";

export function Preview({ character = "kira" }: { character?: AnuimeCharacter }) {
  return (
    <div className="grid w-full max-w-md gap-8">
      <AnuimeSkeleton character={character} avatar label="Loading the profile" />
      <AnuimeSkeleton character={character} lines={5} label="Loading the page" />
    </div>
  );
}
