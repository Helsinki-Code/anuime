"use client";

import { AnuimeDreamJar } from "./anuime-dream-jar";

export function Preview() {
  return (
    <AnuimeDreamJar
      items={[
        { title: "A recipe for plum jam", note: "Saved 14 months ago" },
        { title: "That tiny house video", note: "Saved in April" },
        { title: "How to whistle loudly", note: "Saved twice, somehow" },
        { title: "A lamp shaped like a goose", note: "Saved at 1:40 a.m." },
        { title: "Trains that sleep eight", note: "Saved last winter" },
        { title: "The good dumpling place", note: "Saved by Ana, for you" },
        { title: "Learn one card trick", note: "Saved 2 years ago" },
        { title: "Rain sounds, ten hours", note: "Saved on a Sunday" },
        { title: "The blue bicycle", note: "Saved before it sold" },
        { title: "Soup, but purple", note: "Saved last week" },
      ]}
    />
  );
}
