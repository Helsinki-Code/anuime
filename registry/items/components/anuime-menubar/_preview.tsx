"use client";

import type { AnuimeCharacter } from "@/lib/anuime-recipe";

import { AnuimeMenubar } from "./anuime-menubar";

export function Preview({ character = "kira" }: { character?: AnuimeCharacter }) {
  return (
    <div className="min-h-64 w-full">
      <AnuimeMenubar
        character={character}
        endContent={<span className="text-sm text-muted-foreground">Saved</span>}
        items={[
          {
            id: "file",
            label: "File",
            items: [
              { id: "new", label: "New page", icon: "plus", shortcut: "⌘N" },
              { id: "copy", label: "Duplicate", icon: "copy", shortcut: "⌘D" },
              { id: "delete", label: "Delete", icon: "trash", danger: true, separated: true },
            ],
          },
          {
            id: "edit",
            label: "Edit",
            items: [
              { id: "undo", label: "Undo", shortcut: "⌘Z" },
              { id: "redo", label: "Redo", shortcut: "⇧⌘Z", disabled: true },
            ],
          },
          { id: "view", label: "View", items: [{ id: "grid", label: "Show the grid" }] },
        ]}
      />
    </div>
  );
}
