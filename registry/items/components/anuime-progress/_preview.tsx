"use client";

import { useState } from "react";

import { AnuimeButton } from "@/components/ui/anuime-button";
import type { AnuimeCharacter } from "@/lib/anuime-recipe";

import { AnuimeProgress } from "./anuime-progress";

export function Preview({ character = "kira" }: { character?: AnuimeCharacter }) {
  const [value, setValue] = useState(68);
  return (
    <div className="grid w-full max-w-md justify-items-center gap-7">
      <AnuimeProgress character={character} label="Uploading photos" value={value} />
      <AnuimeProgress character={character} label="Looking for updates" />
      <AnuimeProgress character={character} label="Storage used" shape="ring" value={value} />
      <AnuimeButton
        character={character}
        variant="secondary"
        onClick={() => setValue(value >= 100 ? 8 : Math.min(100, value + 16))}
      >
        Add more
      </AnuimeButton>
    </div>
  );
}
