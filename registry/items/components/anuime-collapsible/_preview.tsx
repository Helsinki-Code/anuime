"use client";

import type { AnuimeCharacter } from "@/lib/anuime-recipe";

import { AnuimeCollapsible } from "./anuime-collapsible";

export function Preview({ character = "kira" }: { character?: AnuimeCharacter }) {
  return (
    <AnuimeCollapsible character={character} title="Delivery details" open>
      It leaves the workshop on Monday and takes two to four days.
    </AnuimeCollapsible>
  );
}
