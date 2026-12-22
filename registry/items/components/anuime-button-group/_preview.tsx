"use client";

import type { AnuimeCharacter } from "@/lib/anuime-recipe";

import {
  AnuimeButtonGroup,
  AnuimeButtonGroupItem,
  AnuimeSegmentedControl,
  AnuimeSplitButton,
} from "./anuime-button-group";

const ranges = [
  { id: "day", label: "Day" },
  { id: "week", label: "Week" },
  { id: "month", label: "Month" },
];

export function Preview({ character = "kira" }: { character?: AnuimeCharacter }) {
  return (
    <div className="flex flex-wrap items-center justify-center gap-5">
      <AnuimeSegmentedControl
        character={character}
        label="Range"
        segments={ranges}
        defaultValue="week"
      />
      <AnuimeButtonGroup character={character} aria-label="History">
        <AnuimeButtonGroupItem>Undo</AnuimeButtonGroupItem>
        <AnuimeButtonGroupItem>Redo</AnuimeButtonGroupItem>
      </AnuimeButtonGroup>
      <AnuimeSplitButton character={character}>Save</AnuimeSplitButton>
    </div>
  );
}
