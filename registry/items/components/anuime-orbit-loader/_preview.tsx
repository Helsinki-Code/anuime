"use client";

import { useState } from "react";

import { AnuimeButton } from "@/components/ui/anuime-button";

import { AnuimeOrbitLoader } from "./anuime-orbit-loader";

export function Preview() {
  const [value, setValue] = useState(64);
  return (
    <div className="grid w-full justify-items-center gap-6">
      <AnuimeOrbitLoader value={value} label="Remembering your place" />
      <AnuimeButton
        character="mochi"
        variant="secondary"
        onClick={() => setValue(value === 100 ? 8 : Math.min(100, value + 12))}
      >
        {value === 100 ? "Start again" : "Move it on"}
      </AnuimeButton>
    </div>
  );
}
