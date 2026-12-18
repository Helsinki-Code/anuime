"use client";

import { AnuimeMochiBloomInput } from "./anuime-mochi-bloom-input";
export function Preview() {
  return (
    <div className="grid w-72 gap-4">
      <AnuimeMochiBloomInput label="Your name" placeholder="Mochi" hint="We'll greet you by it" />
      <AnuimeMochiBloomInput
        label="Email"
        defaultValue="mochi@"
        error="That address drifted away. Try again?"
      />
    </div>
  );
}
