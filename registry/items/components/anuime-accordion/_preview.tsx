"use client";

import type { AnuimeCharacter } from "@/lib/anuime-recipe";

import { AnuimeAccordion } from "./anuime-accordion";

export function Preview({ character = "kira" }: { character?: AnuimeCharacter }) {
  return (
    <AnuimeAccordion
      character={character}
      items={[
        {
          id: "keyboard",
          title: "Does it work with a keyboard?",
          content: "Yes. Tab to a question and press Enter to open it.",
        },
        {
          id: "color",
          title: "Can I change the colors?",
          content: "Yes. They come from the theme you installed, so change them in one place.",
        },
        {
          id: "script",
          title: "Does it need JavaScript to open?",
          content: "No. The rows are the browser's own.",
        },
      ]}
    />
  );
}
