"use client";

import { useState } from "react";

import { AnuimeButton } from "@/components/ui/anuime-button";

import { AnuimeMemoryMoon } from "./anuime-memory-moon";

export function Preview() {
  const [left, setLeft] = useState(8);
  return (
    <div className="grid w-full justify-items-center gap-3">
      <AnuimeMemoryMoon left={left} onAction={() => setLeft(12)} />
      <AnuimeButton
        character="mochi"
        variant="secondary"
        disabled={left === 0}
        onClick={() => setLeft(left - 1)}
      >
        Spend one
      </AnuimeButton>
    </div>
  );
}
