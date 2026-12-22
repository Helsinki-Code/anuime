"use client";

import { AnuimeSilenceDial } from "./anuime-silence-dial";

export function Preview() {
  return (
    <AnuimeSilenceDial
      callers={[
        { name: "Mum", weight: 101 },
        { name: "On-call alert", weight: 88 },
        { name: "Your team", weight: 68 },
        { name: "Calendar", weight: 48 },
        { name: "Shop offers", weight: 28 },
        { name: "App tips", weight: 10 },
      ]}
    />
  );
}
