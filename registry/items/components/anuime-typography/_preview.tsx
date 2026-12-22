"use client";

import type { AnuimeCharacter } from "@/lib/anuime-recipe";

import { AnuimeCode, AnuimeTypography } from "./anuime-typography";

export function Preview({ character = "kira" }: { character?: AnuimeCharacter }) {
  return (
    <div className="grid gap-4">
      <AnuimeTypography character={character} heading="A small release, done properly">
        Every heading, paragraph and scrap of code keeps the same voice. Set{" "}
        <AnuimeCode character={character}>character</AnuimeCode> once and the rest follows.
      </AnuimeTypography>
    </div>
  );
}
