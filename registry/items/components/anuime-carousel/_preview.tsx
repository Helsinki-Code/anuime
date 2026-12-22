"use client";

import type { AnuimeCharacter } from "@/lib/anuime-recipe";

import { AnuimeCarousel } from "./anuime-carousel";

const slides = [
  { id: "plan", title: "Plan the week", detail: "Drag a task onto a day." },
  { id: "share", title: "Share a page", detail: "Anyone with the link can read it." },
  { id: "search", title: "Search everything", detail: "Press Ctrl K from any page." },
  { id: "offline", title: "Work offline", detail: "It catches up when you are back." },
  { id: "export", title: "Take it with you", detail: "Export any page as a PDF." },
];

export function Preview({ character = "kira" }: { character?: AnuimeCharacter }) {
  return (
    <div className="w-full max-w-2xl min-w-0">
      <AnuimeCarousel character={character} label="What you can do" slides={slides} />
    </div>
  );
}
