"use client";

import { AnuimeKiraSlashNavigation } from "./anuime-kira-slash-navigation";
export function Preview() {
  return (
    <AnuimeKiraSlashNavigation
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
