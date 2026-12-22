"use client";

import { AnuimeFailsafeSwitch } from "./anuime-failsafe-switch";

export function Preview() {
  return (
    <div className="flex w-full flex-wrap items-center justify-center gap-8">
      <AnuimeFailsafeSwitch label="Keep a backup" defaultChecked />
      <AnuimeFailsafeSwitch label="Lock the door" size="small" />
    </div>
  );
}
