"use client";

import { AnuimeGive } from "./anuime-give";

export function Preview() {
  return (
    <AnuimeGive
      label="Rent"
      min={600}
      max={1800}
      defaultValue={{ target: 1000, give: 80 }}
      noun={["home", "homes"]}
      format={(amount) => `$${amount.toLocaleString("en")}`}
      options={[
        640, 720, 790, 835, 880, 910, 940, 985, 1010, 1060, 1095, 1180, 1240, 1290, 1360, 1480,
        1590, 1720,
      ]}
    />
  );
}
