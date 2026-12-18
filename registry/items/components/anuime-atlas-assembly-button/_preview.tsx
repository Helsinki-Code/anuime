"use client";

import { AnuimeAtlasAssemblyButton } from "./anuime-atlas-assembly-button";
export function Preview() {
  return (
    <div className="flex flex-wrap gap-4">
      <AnuimeAtlasAssemblyButton>Engage</AnuimeAtlasAssemblyButton>
      <AnuimeAtlasAssemblyButton variant="outline">Standby</AnuimeAtlasAssemblyButton>
      <AnuimeAtlasAssemblyButton loading>Assembling</AnuimeAtlasAssemblyButton>
    </div>
  );
}
