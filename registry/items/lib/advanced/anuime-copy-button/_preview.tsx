"use client";

import type { AnuimeCharacter } from "@/lib/anuime-recipe";

import { AnuimeCopyButton } from "./anuime-copy-button";

export function Preview({ character = "kira" }: { character?: AnuimeCharacter }) {
  return (
    <div className="flex max-w-full flex-wrap items-center justify-center gap-4">
      <AnuimeCopyButton character={character} value="npx anuime add card" showValue />
      <AnuimeCopyButton character={character} value="npx anuime add card" />
    </div>
  );
}
