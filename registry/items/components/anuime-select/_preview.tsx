"use client";

import type { AnuimeCharacter } from "@/lib/anuime-recipe";

import { AnuimeSelect } from "./anuime-select";

export function Preview({ character = "kira" }: { character?: AnuimeCharacter }) {
  return (
    <div className="mx-auto min-h-72 w-full max-w-sm">
      <AnuimeSelect
        character={character}
        label="Choose your familiar"
        options={[
          { value: "kira", label: "Kira, precise" },
          { value: "mochi", label: "Mochi, gentle" },
          { value: "atlas", label: "Atlas, solid" },
        ]}
        hint="You can mix their looks later."
      />
    </div>
  );
}
