"use client";

import type { AnuimeCharacter } from "@/lib/anuime-recipe";

import { AnuimeKbd } from "./anuime-kbd";

export function Preview({ character = "kira" }: { character?: AnuimeCharacter }) {
  return (
    <p className="flex flex-wrap items-center gap-2 text-base">
      Press <AnuimeKbd character={character}>⌘</AnuimeKbd>
      <AnuimeKbd character={character}>K</AnuimeKbd> to search, or
      <AnuimeKbd character={character}>Esc</AnuimeKbd> to leave.
    </p>
  );
}
