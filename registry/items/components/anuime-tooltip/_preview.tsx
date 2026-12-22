"use client";

import { AnuimeButton } from "@/components/ui/anuime-button";
import type { AnuimeCharacter } from "@/lib/anuime-recipe";

import { AnuimeTooltip } from "./anuime-tooltip";

export function Preview({ character = "kira" }: { character?: AnuimeCharacter }) {
  return (
    <div className="pt-16">
      <AnuimeTooltip character={character} label="Saves to every device">
        <AnuimeButton character={character} variant="secondary">
          Focus or hover
        </AnuimeButton>
      </AnuimeTooltip>
    </div>
  );
}
