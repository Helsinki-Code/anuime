"use client";

import { AnuimeSoftGoodbye } from "./anuime-soft-goodbye";

export function Preview() {
  return (
    <AnuimeSoftGoodbye
      items={[
        { name: "Photos", count: 214 },
        { name: "Notes", count: 38 },
        { name: "Playlists", count: 6 },
      ]}
      terms="You won't be charged again. Everything here is deleted in 30 days, unless you visit."
      onLeave={() => {}}
      image="/characters/concepts/mochi-face-relief.webp"
      stayImage="/characters/concepts/mochi-face-excited.webp"
    />
  );
}
