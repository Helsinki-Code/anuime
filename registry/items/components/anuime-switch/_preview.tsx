"use client";

import type { AnuimeCharacter } from "@/lib/anuime-recipe";

import { AnuimeSwitch } from "./anuime-switch";

export function Preview({ character = "kira" }: { character?: AnuimeCharacter }) {
  return (
    <div className="grid w-full max-w-md gap-6">
      <AnuimeSwitch
        character={character}
        label="Night watch"
        description="Send alerts only for things that cannot wait."
        defaultChecked
      />
      <AnuimeSwitch character={character} label="Weekly summary" />
      <AnuimeSwitch character={character} label="Beta features" disabled />
    </div>
  );
}
