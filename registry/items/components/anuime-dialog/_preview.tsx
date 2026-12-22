"use client";

import type { AnuimeCharacter } from "@/lib/anuime-recipe";

import { AnuimeDialog } from "./anuime-dialog";

export function Preview({ character = "kira" }: { character?: AnuimeCharacter }) {
  return (
    <AnuimeDialog
      character={character}
      title="Invite your team"
      description="Anyone with the link can join until Friday."
      closeLabel="Done"
    />
  );
}
