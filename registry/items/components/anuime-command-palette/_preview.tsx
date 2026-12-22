"use client";

import { useState } from "react";

import type { AnuimeCharacter } from "@/lib/anuime-recipe";

import { AnuimeCommandPalette } from "./anuime-command-palette";

const commands = [
  { id: "new", label: "New page", group: "Pages", shortcut: "N" },
  { id: "find", label: "Find a page", group: "Pages", shortcut: "F" },
  { id: "invite", label: "Invite someone", group: "Team", shortcut: "I" },
  { id: "theme", label: "Change the theme", group: "Settings", shortcut: "T" },
];

export function Preview({ character = "kira" }: { character?: AnuimeCharacter }) {
  const [said, setSaid] = useState("");
  return (
    <div className="grid justify-items-center gap-3">
      <AnuimeCommandPalette
        character={character}
        commands={commands.map((command) => ({
          ...command,
          onSelect: () => setSaid(`${command.label}.`),
        }))}
      />
      <p aria-live="polite" className="min-h-6 text-sm text-muted-foreground">
        {said}
      </p>
    </div>
  );
}
