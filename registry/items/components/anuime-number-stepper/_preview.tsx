"use client";

import type { AnuimeCharacter } from "@/lib/anuime-recipe";

import { AnuimeNumberStepper } from "./anuime-number-stepper";

export function Preview({ character = "kira" }: { character?: AnuimeCharacter }) {
  return (
    <div className="flex flex-wrap items-end justify-center gap-8">
      <AnuimeNumberStepper character={character} label="Quantity" defaultValue={3} max={6} />
      <AnuimeNumberStepper
        character={character}
        label="Seats"
        defaultValue={24}
        max={250}
        unit="seats"
      />
    </div>
  );
}
