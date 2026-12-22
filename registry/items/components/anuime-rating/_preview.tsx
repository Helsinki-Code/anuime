"use client";

import type { AnuimeCharacter } from "@/lib/anuime-recipe";

import { AnuimeRating } from "./anuime-rating";

const scores = {
  kira: {
    label: "Rate the coffee",
    words: ["Waste.", "Warm water.", "Drinkable.", "Good.", "Clean."],
  },
  mochi: {
    label: "Rate the dream",
    words: ["Oh.", "Had a nice hat?", "Good dream!", "Really good dream!", "Keep it FOREVER."],
  },
  atlas: {
    label: "How solid is it",
    words: [
      "Don't stand under it.",
      "Won't take the weight.",
      "It'll do for now.",
      "Solid.",
      "Load-bearing.",
    ],
  },
};

export function Preview({ character = "kira" }: { character?: AnuimeCharacter }) {
  return <AnuimeRating character={character} defaultValue={4} {...scores[character]} />;
}
