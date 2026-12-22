"use client";

import type { AnuimeCharacter } from "@/lib/anuime-recipe";

import { AnuimeRangeSlider, AnuimeSlider } from "./anuime-slider";

export function Preview({ character = "kira" }: { character?: AnuimeCharacter }) {
  return (
    <div className="mx-auto grid w-full max-w-sm gap-6">
      <AnuimeSlider character={character} label="Volume" defaultValue={42} />
      <AnuimeRangeSlider character={character} label="Price" lower={25} upper={75} />
    </div>
  );
}
