"use client";

import type { AnuimeCharacter } from "@/lib/anuime-recipe";

import { AnuimeInputGroup } from "./anuime-input-group";

export function Preview({ character = "kira" }: { character?: AnuimeCharacter }) {
  return (
    <div className="grid w-full max-w-sm gap-6">
      <AnuimeInputGroup character={character} label="Search projects" placeholder="Name or owner" />
      <AnuimeInputGroup
        character={character}
        label="Monthly budget"
        leading="$"
        trailing="USD"
        defaultValue="1,200"
        inputMode="decimal"
      />
    </div>
  );
}
