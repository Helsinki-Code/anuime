"use client";

import { AnuimeCutButton } from "./anuime-cut-button";

export function Preview() {
  return (
    <div className="grid w-full justify-items-center gap-4">
      <AnuimeCutButton>Deploy</AnuimeCutButton>
      <AnuimeCutButton locked>Deploy</AnuimeCutButton>
    </div>
  );
}
