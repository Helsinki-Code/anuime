"use client";

import { AnuimeKiraBladeButton } from "./anuime-kira-blade-button";
export function Preview() {
  return (
    <div className="flex flex-wrap gap-3">
      <AnuimeKiraBladeButton>Strike</AnuimeKiraBladeButton>
      <AnuimeKiraBladeButton variant="outline">Parry</AnuimeKiraBladeButton>
      <AnuimeKiraBladeButton loading>Charging</AnuimeKiraBladeButton>
    </div>
  );
}
