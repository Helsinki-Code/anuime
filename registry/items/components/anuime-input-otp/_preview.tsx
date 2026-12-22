"use client";

import type { AnuimeCharacter } from "@/lib/anuime-recipe";

import { AnuimeInputOtp } from "./anuime-input-otp";

export function Preview({ character = "kira" }: { character?: AnuimeCharacter }) {
  return (
    <div className="mx-auto w-full max-w-sm">
      <AnuimeInputOtp character={character} defaultValue="704" />
    </div>
  );
}
