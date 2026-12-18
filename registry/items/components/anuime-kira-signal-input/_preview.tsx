"use client";

import { AnuimeKiraSignalInput } from "./anuime-kira-signal-input";
export function Preview() {
  return (
    <div className="grid w-72 gap-4">
      <AnuimeKiraSignalInput label="Callsign" placeholder="KIRA-01" hint="Visible to your squad" />
      <AnuimeKiraSignalInput
        label="Frequency"
        defaultValue="88.0"
        error="Signal lost. Check the channel."
      />
    </div>
  );
}
