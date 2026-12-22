"use client";

import { AnuimeIcon } from "@/lib/anuime-parts";
import type { AnuimeCharacter } from "@/lib/anuime-recipe";

import { AnuimeToolbar, AnuimeToolbarButton } from "./anuime-toolbar";

export function Preview({ character = "kira" }: { character?: AnuimeCharacter }) {
  return (
    <AnuimeToolbar character={character} label="Document">
      <AnuimeToolbarButton character={character} aria-pressed>
        <AnuimeIcon name="edit" />
        Edit
      </AnuimeToolbarButton>
      <AnuimeToolbarButton character={character}>
        <AnuimeIcon name="copy" />
        Copy
      </AnuimeToolbarButton>
      <AnuimeToolbarButton character={character} aria-label="Delete">
        <AnuimeIcon name="trash" />
      </AnuimeToolbarButton>
    </AnuimeToolbar>
  );
}
