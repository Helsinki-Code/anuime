"use client";

import type { AnuimeCharacter } from "@/lib/anuime-recipe";

import { AnuimeStepper } from "./anuime-stepper";

export function Preview({ character = "kira" }: { character?: AnuimeCharacter }) {
  return (
    <AnuimeStepper
      character={character}
      aria-label="Publish a page"
      steps={["Draft", "Review", "Publish"]}
      defaultStep={1}
    />
  );
}
