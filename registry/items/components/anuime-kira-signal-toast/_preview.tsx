"use client";

import { AnuimeKiraSignalToast } from "./anuime-kira-signal-toast";
export function Preview() {
  return (
    <div className="grid gap-3">
      <AnuimeKiraSignalToast
        tone="success"
        title="Deployed"
        description="Production is live in 0.8s."
      />
      <AnuimeKiraSignalToast
        tone="error"
        title="Signal interrupted"
        description="Retrying the connection."
      />
    </div>
  );
}
