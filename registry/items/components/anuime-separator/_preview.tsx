"use client";

import type { AnuimeCharacter } from "@/lib/anuime-recipe";

import { AnuimeSeparator } from "./anuime-separator";

export function Preview({ character = "kira" }: { character?: AnuimeCharacter }) {
  return (
    <div className="grid w-full max-w-md gap-4 text-base">
      <p>Everything above the line is done.</p>
      <AnuimeSeparator character={character} />
      <div className="flex h-14 items-center gap-3">
        Drafts
        <AnuimeSeparator character={character} orientation="vertical" />
        Sent
        <AnuimeSeparator character={character} orientation="vertical" />
        Archive
      </div>
    </div>
  );
}
