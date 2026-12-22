"use client";

import { useState } from "react";

import { AnuimeScaffold } from "./anuime-scaffold";

const results: Record<string, string> = {
  filter: "Filtered to this week.",
  share: "Link copied. It stops working on Friday.",
  export: "Exported, margins and all.",
};

export function Preview() {
  const [done, setDone] = useState("");
  return (
    <AnuimeScaffold
      title="Orders"
      onUse={setDone}
      features={[
        { id: "filter", name: "Filter", note: "Now it remembers what you picked." },
        { id: "share", name: "Share", note: "Send a link that expires." },
        { id: "export", name: "Export", note: "PDF, at last." },
      ]}
    >
      {results[done] ?? "Three orders, nothing late."}
    </AnuimeScaffold>
  );
}
