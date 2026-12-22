"use client";

import { AnuimeLoadStack } from "./anuime-load-stack";

export function Preview() {
  return (
    <AnuimeLoadStack
      label="What the app stands on"
      items={[
        { name: "Confetti", weight: 1 },
        { name: "Interface", weight: 2 },
        { name: "Database", weight: 4 },
        { name: "API", weight: 3 },
        { name: "Foundation", weight: 5 },
      ]}
    />
  );
}
