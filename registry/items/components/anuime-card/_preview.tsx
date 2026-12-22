"use client";

import { AnuimeButton } from "@/components/ui/anuime-button";
import type { AnuimeCharacter } from "@/lib/anuime-recipe";

import { AnuimeCard } from "./anuime-card";

export function Preview({ character = "kira" }: { character?: AnuimeCharacter }) {
  return (
    <AnuimeCard
      character={character}
      eyebrow="Friday release"
      title="Everything is ready to ship."
      description="Twelve changes are reviewed and tested. Nothing is waiting on you."
      action={<AnuimeButton character={character}>Ship it</AnuimeButton>}
    />
  );
}
