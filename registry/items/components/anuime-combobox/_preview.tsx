"use client";

import type { AnuimeCharacter } from "@/lib/anuime-recipe";

import { AnuimeCombobox } from "./anuime-combobox";

const parts = ["Accordion", "Badge", "Button", "Calendar", "Dialog", "Slider"];

export function Preview({ character = "kira" }: { character?: AnuimeCharacter }) {
  return (
    <div className="mx-auto min-h-96 w-full max-w-sm">
      <AnuimeCombobox
        character={character}
        label="Find a component"
        placeholder="Start typing…"
        options={parts.map((part) => ({ value: part.toLowerCase(), label: part }))}
      />
    </div>
  );
}
