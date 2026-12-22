"use client";

import type { AnuimeCharacter } from "@/lib/anuime-recipe";

import { AnuimeTagInput } from "./anuime-tag-input";

const tags = {
  kira: { label: "Coffee tags", words: ["black", "canned", "no sugar"] },
  mochi: { label: "Describe your dream", words: ["fluffy", "a bit salty", "pink"] },
  atlas: { label: "Label the part", words: ["load-bearing", "galvanised", "spare"] },
};

export function Preview({ character = "kira" }: { character?: AnuimeCharacter }) {
  return (
    <div className="mx-auto w-full max-w-xl">
      <AnuimeTagInput
        key={character}
        character={character}
        label={tags[character].label}
        hint="Press Enter or comma to keep a tag."
        defaultValue={tags[character].words}
      />
    </div>
  );
}
