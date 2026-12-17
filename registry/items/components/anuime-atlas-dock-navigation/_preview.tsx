"use client";

import { AnuimeAtlasDockNavigation } from "./anuime-atlas-dock-navigation";
export function Preview() {
  return (
    <AnuimeAtlasDockNavigation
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
