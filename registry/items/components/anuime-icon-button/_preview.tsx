"use client";

import { useState } from "react";

import type { AnuimeCharacter } from "@/lib/anuime-recipe";

import { AnuimeIconButton } from "./anuime-icon-button";

const tools = [
  { icon: "edit", label: "Edit" },
  { icon: "copy", label: "Duplicate" },
  { icon: "bell", label: "Notify" },
  { icon: "trash", label: "Delete" },
] as const;

export function Preview({ character = "kira" }: { character?: AnuimeCharacter }) {
  const [on, setOn] = useState("edit");
  return (
    <div className="flex flex-wrap items-center justify-center gap-3">
      {tools.map((tool) => (
        <AnuimeIconButton
          key={tool.icon}
          character={character}
          icon={tool.icon}
          label={tool.label}
          pressed={on === tool.icon}
          onClick={() => setOn(on === tool.icon ? "" : tool.icon)}
        />
      ))}
    </div>
  );
}
