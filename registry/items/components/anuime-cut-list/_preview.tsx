"use client";

import { AnuimeCutList } from "./anuime-cut-list";

export function Preview() {
  return (
    <AnuimeCutList
      label="Coffee, best first"
      defaultValue={["Black", "Midnight Roast", "Milk", "Atlas's Pick"]}
    />
  );
}
