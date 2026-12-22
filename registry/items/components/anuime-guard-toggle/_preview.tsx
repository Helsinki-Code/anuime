"use client";

import { AnuimeGuardToggle } from "./anuime-guard-toggle";

export function Preview() {
  return (
    <div className="flex w-full flex-wrap items-center justify-center gap-8">
      <AnuimeGuardToggle label="Guard this branch" defaultChecked />
      <AnuimeGuardToggle label="Guard the drafts" size="small" />
    </div>
  );
}
