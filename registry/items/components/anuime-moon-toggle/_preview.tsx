"use client";

import { AnuimeMoonToggle } from "./anuime-moon-toggle";

export function Preview() {
  return (
    <div className="flex w-full flex-wrap items-center justify-center gap-8">
      <AnuimeMoonToggle label="Night mode" />
      <AnuimeMoonToggle label="Quiet hours" size="small" defaultChecked />
    </div>
  );
}
