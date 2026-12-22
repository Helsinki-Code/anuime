"use client";

import type { AnuimeCharacter } from "@/lib/anuime-recipe";

import { AnuimeBarChart } from "./anuime-bar-chart";

export function Preview({ character = "kira" }: { character?: AnuimeCharacter }) {
  return (
    <AnuimeBarChart
      character={character}
      label="Orders each day this week"
      unit="orders"
      limit={character === "atlas" ? 8 : undefined}
      bars={[
        { label: "Mon", value: 5 },
        { label: "Tue", value: 7 },
        { label: "Wed", value: 4 },
        { label: "Thu", value: 10 },
        { label: "Fri", value: 6 },
        { label: "Sat", value: 9 },
        { label: "Sun", value: 1 },
      ]}
    />
  );
}
