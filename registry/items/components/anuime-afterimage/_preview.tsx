"use client";

import { AnuimeAfterimage } from "./anuime-afterimage";

export function Preview() {
  return (
    <AnuimeAfterimage
      label="Versions of the page"
      versions={[
        {
          name: "Monday",
          note: "First draft.",
          parts: {
            Title: [6, 8, 56, 16],
            Picture: [6, 30, 88, 36],
            Price: [6, 72, 26, 16],
            Button: [66, 72, 28, 16],
          },
        },
        {
          name: "Tuesday",
          note: "Priya moved the price beside the title.",
          parts: {
            Title: [6, 8, 56, 16],
            Picture: [6, 30, 88, 36],
            Price: [68, 8, 26, 16],
            Button: [66, 72, 28, 16],
          },
        },
        {
          name: "Today",
          note: "You put the picture on the right.",
          parts: {
            Title: [6, 8, 40, 26],
            Picture: [50, 8, 44, 84],
            Price: [6, 42, 26, 16],
            Button: [6, 76, 38, 16],
          },
        },
      ]}
    />
  );
}
