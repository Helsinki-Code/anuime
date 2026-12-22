"use client";

import { AnuimeSlider } from "@/components/ui/anuime-slider";
import type { AnuimeCharacter } from "@/lib/anuime-recipe";

import { AnuimeSheet } from "./anuime-sheet";

export function Preview({ character = "kira" }: { character?: AnuimeCharacter }) {
  return (
    <AnuimeSheet
      character={character}
      triggerLabel="Open settings"
      title="Settings"
      description="Changes save as you make them."
    >
      <AnuimeSlider character={character} label="Volume" defaultValue={60} />
    </AnuimeSheet>
  );
}
