"use client";

import { AnuimeButton } from "@/components/ui/anuime-button";
import type { AnuimeCharacter } from "@/lib/anuime-recipe";

import { AnuimeEmptyState } from "./anuime-empty-state";

export function Preview({ character = "kira" }: { character?: AnuimeCharacter }) {
  return (
    <AnuimeEmptyState
      character={character}
      title="No projects yet"
      description="Start one and it will show up here."
      action={<AnuimeButton character={character}>New project</AnuimeButton>}
    />
  );
}
