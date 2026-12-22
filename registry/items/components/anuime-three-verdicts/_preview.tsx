"use client";

import { AnuimeThreeVerdicts } from "./anuime-three-verdicts";

export function Preview() {
  return (
    <AnuimeThreeVerdicts
      imageBase="/characters/concepts/"
      defaultValue="Our app is basically the best way to plan a trip. It really just works, always. My dad used it to find a ferry at 5 a.m. in the rain."
    />
  );
}
