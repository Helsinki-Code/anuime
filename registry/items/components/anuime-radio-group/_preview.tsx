"use client";

import type { AnuimeCharacter } from "@/lib/anuime-recipe";

import { AnuimeRadioGroup } from "./anuime-radio-group";

export function Preview({ character = "kira" }: { character?: AnuimeCharacter }) {
  return (
    <AnuimeRadioGroup
      character={character}
      legend="Delivery"
      defaultValue="standard"
      options={[
        { value: "standard", label: "Standard", description: "Three to five days." },
        { value: "express", label: "Express", description: "Tomorrow, before noon." },
        { value: "collect", label: "Collect it", description: "Closed this week.", disabled: true },
      ]}
    />
  );
}
