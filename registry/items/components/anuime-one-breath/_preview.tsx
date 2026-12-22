"use client";

import { AnuimeOneBreath } from "./anuime-one-breath";

const files = [
  { id: "plan", title: "Launch plan", note: "Edited today" },
  { id: "logos", title: "Old logo ideas", note: "Last opened in March" },
  { id: "notes", title: "Meeting notes, Tuesday", note: "Shared with two people" },
  { id: "blank", title: "Untitled 14", note: "Empty" },
];

export function Preview() {
  return <AnuimeOneBreath label="Files" items={files} onRestore={() => {}} />;
}
