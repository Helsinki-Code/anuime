"use client";

import { AnuimeBuildButton } from "./anuime-build-button";

export function Preview() {
  return (
    <div className="grid w-full justify-items-center">
      <AnuimeBuildButton>Build it</AnuimeBuildButton>
      <AnuimeBuildButton hot>Build it</AnuimeBuildButton>
    </div>
  );
}
