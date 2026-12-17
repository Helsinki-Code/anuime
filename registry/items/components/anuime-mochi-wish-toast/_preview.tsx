"use client";

import { AnuimeMochiWishToast } from "./anuime-mochi-wish-toast";
export function Preview() {
  return (
    <div className="grid gap-3">
      <AnuimeMochiWishToast
        tone="success"
        title="Wish granted"
        description="Your invite is on its way."
      />
      <AnuimeMochiWishToast
        tone="error"
        title="It slipped away"
        description="We couldn't save that. Try once more."
      />
    </div>
  );
}
