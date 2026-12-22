"use client";

import { AnuimeCutawayPrice } from "./anuime-cutaway-price";

export function Preview() {
  return (
    <AnuimeCutawayPrice
      note="One radio, tax included."
      parts={[
        { name: "Rent and light", amount: 14 },
        { name: "Shipping, both ways", amount: 18 },
        { name: "People who make it", amount: 46 },
        { name: "Steel and timber", amount: 38 },
        { name: "Fixing it later", amount: 12 },
        { name: "What we keep", amount: 20 },
      ]}
    />
  );
}
