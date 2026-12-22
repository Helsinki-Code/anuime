"use client";

import { useState } from "react";

import { AnuimeWhisperField } from "./anuime-whisper-field";

export function Preview() {
  const [value, setValue] = useState("moonmochi");
  return (
    <AnuimeWhisperField
      value={value}
      onValueChange={setValue}
      autoComplete="off"
      hint={
        !value
          ? "Whisper something!"
          : value.length < 8
            ? "A little longer?"
            : "Safe in the pearls."
      }
    />
  );
}
