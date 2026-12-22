"use client";

import { AnuimeBestOfSeven } from "./anuime-best-of-seven";

export function Preview() {
  return (
    <AnuimeBestOfSeven
      label="The best coffee"
      items={[
        "Black, no sugar",
        "Milk, too sweet",
        "Gold can, barista",
        "Cold brew, tall",
        "Caramel, regrettable",
        "Decaf",
        "Double shot",
        "Oat, surprising",
      ]}
    />
  );
}
