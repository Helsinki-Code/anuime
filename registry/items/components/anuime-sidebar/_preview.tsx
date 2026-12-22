"use client";

import { useState } from "react";

import type { AnuimeCharacter } from "@/lib/anuime-recipe";

import { AnuimeSidebar } from "./anuime-sidebar";

const pages = [
  { id: "projects", label: "Projects", note: "3" },
  { id: "reviews", label: "Reviews", note: "11" },
  { id: "people", label: "People" },
  { id: "settings", label: "Settings" },
];

export function Preview({ character = "kira" }: { character?: AnuimeCharacter }) {
  const [here, setHere] = useState("projects");
  return (
    // A real page changes the address. Here a press only moves the mark.
    <div
      className="w-full max-w-68"
      onClickCapture={(event) => {
        const link = event.target instanceof Element ? event.target.closest("a") : null;
        if (!link) return;
        event.preventDefault();
        setHere(link.hash.slice(1));
      }}
    >
      <AnuimeSidebar
        character={character}
        title="Workspace"
        items={pages.map((page) => ({
          ...page,
          href: `#${page.id}`,
          active: page.id === here,
        }))}
      />
    </div>
  );
}
