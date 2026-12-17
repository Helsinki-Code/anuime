"use client";

import { AnuimeMochiMagicalReveal } from "./anuime-mochi-magical-reveal";
export function Preview() {
  return (
    <AnuimeMochiMagicalReveal>
      <div className="w-72 border bg-background p-5">
        <p className="font-semibold">Mochi panel</p>
        <p className="mt-1 text-sm text-muted-foreground">Revealed with the Mochi entrance.</p>
      </div>
    </AnuimeMochiMagicalReveal>
  );
}
