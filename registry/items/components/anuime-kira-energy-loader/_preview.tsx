"use client";

import { AnuimeKiraEnergyLoader } from "./anuime-kira-energy-loader";
export function Preview() {
  return (
    <div className="grid w-64 gap-4">
      <AnuimeKiraEnergyLoader />
      <AnuimeKiraEnergyLoader label="Upload" value={64} />
    </div>
  );
}
