"use client";

import { useState } from "react";

import { AnuimeButton } from "@/components/ui/anuime-button";

import { AnuimeCutsMeter } from "./anuime-cuts-meter";

export function Preview() {
  const [used, setUsed] = useState(12);
  return (
    <div className="grid w-full justify-items-center gap-5">
      <AnuimeCutsMeter used={used} resets="Resets in 4h" onRest={() => setUsed(0)} />
      <AnuimeButton
        character="kira"
        variant="secondary"
        disabled={used >= 20}
        onClick={() => setUsed(used + 1)}
      >
        Cut once
      </AnuimeButton>
    </div>
  );
}
