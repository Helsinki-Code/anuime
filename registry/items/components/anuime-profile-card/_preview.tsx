"use client";

import type { AnuimeCharacter } from "@/lib/anuime-recipe";

import { AnuimeProfileCard } from "./anuime-profile-card";

const people = {
  kira: {
    name: "Kira Tsukishiro",
    detail: "Blade of Silence",
    src: "/characters/cast/kira1.webp",
    alt: "Kira kneeling in a black coat, her katana Hikari at her side",
  },
  mochi: {
    name: "Mochi",
    detail: "Weaver of Dreams",
    src: "/characters/cast/mochi1.webp",
    alt: "Mochi walking with the crescent-moon staff Luminelle",
  },
  atlas: {
    name: "Atlas Rennick",
    detail: "Architect of Tomorrow",
    src: "/characters/cast/atlas1.webp",
    alt: "Atlas swinging the Gridforge hammer over his shoulder",
  },
} as const;

export function Preview({ character = "kira" }: { character?: AnuimeCharacter }) {
  return <AnuimeProfileCard character={character} fit="contain" {...people[character]} />;
}
