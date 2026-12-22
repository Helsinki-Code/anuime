"use client";

import type { AnuimeCharacter } from "@/lib/anuime-recipe";

import { AnuimeHoverCard } from "./anuime-hover-card";

export function Preview({ character = "kira" }: { character?: AnuimeCharacter }) {
  return (
    <div className="pt-28">
      <AnuimeHoverCard character={character} trigger="Order 1042">
        Two lamps and a notebook. Packed this morning, arriving on Friday.
      </AnuimeHoverCard>
    </div>
  );
}
