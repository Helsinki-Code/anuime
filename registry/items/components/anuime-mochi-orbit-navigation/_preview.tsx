"use client";

import { AnuimeMochiOrbitNavigation } from "./anuime-mochi-orbit-navigation";
export function Preview() {
  return (
    <AnuimeMochiOrbitNavigation
      aria-label="Sections"
      defaultValue="studio"
      items={[
        { value: "home", label: "Home" },
        { value: "studio", label: "Studio" },
        { value: "docs", label: "Docs" },
      ]}
    />
  );
}
