"use client";

import type { AnuimeCharacter } from "@/lib/anuime-recipe";

import { AnuimeAvatar, AnuimeAvatarGroup } from "./anuime-avatar";

const faces = {
  kira: { src: "/characters/concepts/kira-face-calm.webp", alt: "Kira" },
  mochi: { src: "/characters/concepts/mochi-face-wink.webp", alt: "Mochi" },
  atlas: { src: "/characters/concepts/atlas-face-half-smile.webp", alt: "Atlas" },
} as const;

export function Preview({ character = "kira" }: { character?: AnuimeCharacter }) {
  return (
    <div className="grid justify-items-center gap-6">
      <AnuimeAvatarGroup label="The three of them">
        {(["kira", "mochi", "atlas"] as const).map((name) => (
          <AnuimeAvatar key={name} character={character} size="lg" {...faces[name]} />
        ))}
      </AnuimeAvatarGroup>
      <div className="flex items-center gap-5">
        <AnuimeAvatar character={character} size="sm" fallback="JP" alt="Jo Park" />
        <AnuimeAvatar character={character} fallback="AR" alt="Ana Ruiz" status="online" />
        <AnuimeAvatar character={character} fallback="SK" alt="Sam Kaur" status="busy" />
        <AnuimeAvatar character={character} fallback="LO" alt="Lee Osei" status="offline" />
      </div>
    </div>
  );
}
