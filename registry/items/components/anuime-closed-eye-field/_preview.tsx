"use client";

import { useState } from "react";

import { AnuimeClosedEyeField } from "./anuime-closed-eye-field";

export function Preview() {
  const [value, setValue] = useState("one-clean-cut");
  return (
    <AnuimeClosedEyeField
      value={value}
      onValueChange={setValue}
      autoComplete="off"
      hint={!value ? "Say something." : value.length < 12 ? "Too short." : "Strong."}
    />
  );
}
