"use client";

import type { AnuimeCharacter } from "@/lib/anuime-recipe";

import { AnuimeDrawer } from "./anuime-drawer";

export function Preview({ character = "kira" }: { character?: AnuimeCharacter }) {
  return (
    <div className="flex flex-wrap justify-center gap-3">
      <AnuimeDrawer
        character={character}
        triggerLabel="From the bottom"
        title="Order 1042"
        description="Two items, sent on Tuesday."
      />
      <AnuimeDrawer
        character={character}
        placement="left"
        triggerLabel="From the left"
        title="Filters"
        description="Nothing is filtered yet."
      />
    </div>
  );
}
