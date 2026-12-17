"use client";

import { AnuimeMochiPearlButton } from "./anuime-mochi-pearl-button";
export function Preview() {
  return (
    <div className="flex flex-wrap gap-3">
      <AnuimeMochiPearlButton>Make a wish</AnuimeMochiPearlButton>
      <AnuimeMochiPearlButton variant="soft">Later</AnuimeMochiPearlButton>
      <AnuimeMochiPearlButton loading>Sending</AnuimeMochiPearlButton>
    </div>
  );
}
