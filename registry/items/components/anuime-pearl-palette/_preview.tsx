"use client";

import { AnuimePearlPalette } from "./anuime-pearl-palette";

export function Preview() {
  return (
    <AnuimePearlPalette
      pictures={[
        { src: "/characters/scenes/mochi-day.webp", alt: "Mochi's world by day" },
        { src: "/characters/scenes/kira-night.webp", alt: "Kira's world at night" },
        { src: "/characters/scenes/atlas-day.webp", alt: "Atlas's world by day" },
      ]}
    />
  );
}
