"use client";

import { useState } from "react";

import { AnuimeBoltedField } from "./anuime-bolted-field";

export function Preview() {
  const [value, setValue] = useState("measuretwice");
  return (
    <AnuimeBoltedField
      value={value}
      onValueChange={setValue}
      autoComplete="off"
      hint={
        !value
          ? "Nothing to hold yet."
          : value.length < 10
            ? `${10 - value.length} more. It won't take the weight.`
            : "That holds."
      }
    />
  );
}
