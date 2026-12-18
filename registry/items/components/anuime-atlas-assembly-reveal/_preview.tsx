"use client";

import { AnuimeAtlasAssemblyReveal } from "./anuime-atlas-assembly-reveal";
export function Preview() {
  return (
    <AnuimeAtlasAssemblyReveal>
      <div className="w-72 border bg-background p-5">
        <p className="font-semibold">Atlas panel</p>
        <p className="mt-1 text-sm text-muted-foreground">Revealed with the Atlas entrance.</p>
      </div>
    </AnuimeAtlasAssemblyReveal>
  );
}
