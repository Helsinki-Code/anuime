"use client";

import { AnuimePearlShelf } from "./anuime-pearl-shelf";

export function Preview() {
  return (
    <AnuimePearlShelf
      label="Favourites, best view first"
      defaultValue={["Biscuit", "Tuesday", "Sir Rolls", "Small Thunder", "Plum"]}
    />
  );
}
