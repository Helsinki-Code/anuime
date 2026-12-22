"use client";

import type { AnuimeCharacter } from "@/lib/anuime-recipe";

import { AnuimeTextarea } from "./anuime-textarea";

export function Preview({ character = "kira" }: { character?: AnuimeCharacter }) {
  return (
    <div className="mx-auto w-full max-w-sm">
      <AnuimeTextarea
        character={character}
        label="Mission brief"
        placeholder="Describe the intended experience…"
        defaultValue="Trace it back. Cut once."
        maxLength={80}
      />
    </div>
  );
}
