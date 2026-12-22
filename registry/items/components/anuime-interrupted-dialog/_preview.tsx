"use client";

import { useState } from "react";

import { AnuimeInterruptedDialog } from "./anuime-interrupted-dialog";

export function Preview() {
  const [open, setOpen] = useState(true);
  return (
    <AnuimeInterruptedDialog
      open={open}
      title={open ? "Interrupted." : "Clean."}
      actionLabel={open ? "Again" : "Break it"}
      onAction={() => setOpen(!open)}
      leaveLabel={open ? "Leave" : undefined}
      image="/characters/scenes/kira-night.webp"
      imageAlt="Kira, seen through the cut"
    >
      {open ? "Trace it back. Cut once." : "The signal holds."}
    </AnuimeInterruptedDialog>
  );
}
