"use client";

import type { AnuimeCharacter } from "@/lib/anuime-recipe";

import { AnuimeCalendar } from "./anuime-calendar";

export function Preview({ character = "kira" }: { character?: AnuimeCharacter }) {
  return (
    <div className="flex w-full flex-wrap items-start justify-center gap-6">
      <AnuimeCalendar character={character} label="Launch date" defaultValue="2027-01-13" />
      <AnuimeCalendar
        character={character}
        label="Trip"
        mode="range"
        defaultValue="2027-01-11"
        defaultEndValue="2027-01-15"
      />
    </div>
  );
}
