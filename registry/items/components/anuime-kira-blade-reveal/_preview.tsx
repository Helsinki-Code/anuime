"use client";

import { AnuimeKiraBladeReveal } from "./anuime-kira-blade-reveal";
export function Preview() {
  return (
    <AnuimeKiraBladeReveal>
      <div className="w-72 border bg-background p-5">
        <p className="font-semibold">Kira panel</p>
        <p className="mt-1 text-sm text-muted-foreground">Revealed with the Kira entrance.</p>
      </div>
    </AnuimeKiraBladeReveal>
  );
}
