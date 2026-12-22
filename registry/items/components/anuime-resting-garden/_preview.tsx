"use client";

import { AnuimeRestingGarden } from "./anuime-resting-garden";

const days = (marks: string) => Array.from(marks, (mark) => mark === "1");

export function Preview() {
  return (
    <AnuimeRestingGarden
      label="Habits, last fourteen days"
      defaultHabits={[
        { name: "Walk", days: days("11011100110110") },
        { name: "Read", days: days("10110010011010") },
        { name: "Call someone", days: days("00100000100001") },
      ]}
    />
  );
}
