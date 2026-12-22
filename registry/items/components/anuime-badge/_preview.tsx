"use client";

import { AnuimeIconButton } from "@/components/ui/anuime-icon-button";
import type { AnuimeCharacter } from "@/lib/anuime-recipe";

import { AnuimeBadge, AnuimeCount, AnuimeStatusIndicator } from "./anuime-badge";

export function Preview({ character = "kira" }: { character?: AnuimeCharacter }) {
  return (
    <div className="flex max-w-md flex-wrap items-center justify-center gap-3">
      <AnuimeBadge character={character} tone="accent">
        New
      </AnuimeBadge>
      <AnuimeBadge character={character}>Draft</AnuimeBadge>
      <AnuimeBadge character={character} tone="success">
        Live
      </AnuimeBadge>
      <AnuimeBadge character={character} tone="warning">
        Expiring
      </AnuimeBadge>
      <AnuimeBadge character={character} tone="danger">
        Failed
      </AnuimeBadge>
      <AnuimeStatusIndicator character={character} label="Ready to install" />
      <AnuimeCount character={character} count={3}>
        <AnuimeIconButton character={character} icon="bell" label="Notifications, 3 unread" />
      </AnuimeCount>
    </div>
  );
}
