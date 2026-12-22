"use client";

import { useState } from "react";

import { AnuimeButton } from "@/components/ui/anuime-button";

import { AnuimeHeatGauge } from "./anuime-heat-gauge";

export function Preview() {
  const [heat, setHeat] = useState(6);
  return (
    <div className="grid w-full justify-items-center gap-4">
      <AnuimeHeatGauge value={heat} onAction={() => setHeat(0)} />
      <AnuimeButton
        character="atlas"
        variant="secondary"
        disabled={heat >= 8}
        onClick={() => setHeat(heat + 1)}
      >
        Run a build
      </AnuimeButton>
    </div>
  );
}
