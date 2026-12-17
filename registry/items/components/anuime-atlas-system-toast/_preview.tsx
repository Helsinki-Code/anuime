"use client";

import { AnuimeAtlasSystemToast } from "./anuime-atlas-system-toast";
export function Preview() {
  return (
    <div className="grid gap-3">
      <AnuimeAtlasSystemToast
        tone="success"
        title="Configuration locked"
        description="All 12 checks passed."
      />
      <AnuimeAtlasSystemToast
        tone="error"
        code="E-204"
        title="Disk pressure"
        description="Volume at 94%. Rotate logs."
      />
    </div>
  );
}
