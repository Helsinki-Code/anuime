"use client";

import { useState } from "react";

import type { AnuimeCharacter } from "@/lib/anuime-recipe";

import { AnuimeDropdownMenu } from "./anuime-dropdown-menu";

export function Preview({ character = "kira" }: { character?: AnuimeCharacter }) {
  const [last, setLast] = useState("Nothing chosen yet.");
  return (
    <div className="grid min-h-72 content-start justify-items-center gap-3">
      <AnuimeDropdownMenu
        character={character}
        trigger="Options"
        label="Options"
        align="start"
        items={[
          { id: "rename", label: "Rename", icon: "edit", onSelect: () => setLast("Renamed.") },
          {
            id: "duplicate",
            label: "Duplicate",
            icon: "copy",
            onSelect: () => setLast("Duplicated."),
          },
          {
            id: "delete",
            label: "Delete",
            icon: "trash",
            danger: true,
            separated: true,
            onSelect: () => setLast("Deleted."),
          },
        ]}
      />
      <p className="text-sm text-muted-foreground" aria-live="polite">
        {last}
      </p>
    </div>
  );
}
