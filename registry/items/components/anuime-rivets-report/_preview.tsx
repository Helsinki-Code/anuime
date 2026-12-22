"use client";

import { useState } from "react";

import { AnuimeRivetsReport } from "./anuime-rivets-report";

export function Preview() {
  const [state, setState] = useState<"fault" | "fixing" | "fixed">("fault");
  return (
    <AnuimeRivetsReport
      state={state}
      imageBase="/characters/cast/"
      actionLabel={state === "fixed" ? "Break it again" : "Close the joint"}
      onAction={() => {
        if (state === "fixed") setState("fault");
        else {
          setState("fixing");
          setTimeout(() => setState("fixed"), 1500);
        }
      }}
    />
  );
}
