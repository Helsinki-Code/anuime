"use client";

import { useState } from "react";

import { AnuimePracticeDream } from "./anuime-practice-dream";

const moods = {
  oops: {
    title: "Oops, that was a practice dream.",
    text: "Your page wandered off for a second. Want to try the real one?",
    action: "Try again",
    face: "curious",
    alt: "Mochi leaning in, curious",
  },
  grin: {
    title: "It bloomed! Did you see?",
    text: "It was right there and it went poof, the good kind.",
    action: "Break it again",
    face: "excited",
    alt: "Mochi, delighted",
  },
  hush: {
    title: "...Okay.",
    text: "It's fine.",
    action: "Wait, come back",
    face: "hurt",
    alt: "Mochi, gone quiet",
  },
} as const;

export function Preview() {
  const [mood, setMood] = useState<keyof typeof moods>("oops");
  const now = moods[mood];
  return (
    <AnuimePracticeDream
      title={now.title}
      actionLabel={now.action}
      onAction={() => setMood(mood === "oops" ? "grin" : "oops")}
      leaveLabel={mood === "oops" ? "Leave it" : undefined}
      onLeave={() => setMood("hush")}
      image={`/characters/concepts/mochi-face-${now.face}.webp`}
      imageAlt={now.alt}
    >
      {now.text}
    </AnuimePracticeDream>
  );
}
