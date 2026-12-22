"use client";

import type { AnuimeCharacter } from "@/lib/anuime-recipe";

import { AnuimeDateControl } from "./anuime-date-control";

export function Preview({ character = "kira" }: { character?: AnuimeCharacter }) {
  return (
    <div className="mx-auto min-h-[34rem] w-full max-w-sm">
      <AnuimeDateControl
        character={character}
        label="Launch date"
        hint="Type it, or open the calendar."
        defaultValue="2027-01-13"
      />
    </div>
  );
}
