"use client";

import type { AnuimeCharacter } from "@/lib/anuime-recipe";

import { AnuimeFileDrop } from "./anuime-file-drop";

export function Preview({ character = "kira" }: { character?: AnuimeCharacter }) {
  return (
    <div className="mx-auto w-full max-w-lg">
      <AnuimeFileDrop character={character} label="Attachments" maxFiles={3} maxSize={5_242_880} />
    </div>
  );
}
