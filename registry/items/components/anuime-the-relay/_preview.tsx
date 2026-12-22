"use client";

import { AnuimeTheRelay } from "./anuime-the-relay";

export function Preview() {
  return (
    <AnuimeTheRelay
      heading="Your lamp is on its way"
      action="Track it"
      imageBase="/characters/concepts/"
      pieces={[
        { text: "We are just writing to inform you that ", by: "kira" },
        { text: "Asha, ", by: "mochi" },
        { text: "your order " },
        { text: "(the blue lamp!) ", by: "mochi" },
        { text: "has " },
        { text: "now been ", by: "kira" },
        { text: "shipped and " },
        { text: "all being well it ", by: "kira" },
        { text: "arrives on Thursday" },
        { text: ", in time for the party", by: "mochi" },
        { text: "." },
      ]}
    />
  );
}
