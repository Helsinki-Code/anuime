"use client";

import { useEffect, useState } from "react";

import { AnuimeButton } from "@/components/ui/anuime-button";

import { AnuimeLoadTransfer } from "./anuime-load-transfer";

export function Preview() {
  const [online, setOnline] = useState(false);
  const [queue, setQueue] = useState(["edit 1", "edit 2", "edit 3"]);
  const [next, setNext] = useState(4);
  useEffect(() => {
    if (!online || queue.length === 0) return undefined;
    const timer = setTimeout(() => setQueue((edits) => edits.slice(1)), 1100);
    return () => clearTimeout(timer);
  }, [online, queue]);
  return (
    <div className="grid w-full justify-items-center gap-4">
      <AnuimeLoadTransfer online={online} pending={queue} sent={next - 1 - queue.length} />
      <div className="flex flex-wrap justify-center gap-3">
        <AnuimeButton
          character="atlas"
          variant="secondary"
          disabled={queue.length > 4}
          onClick={() => {
            setQueue([...queue, `edit ${next}`]);
            setNext(next + 1);
          }}
        >
          Write something
        </AnuimeButton>
        <AnuimeButton character="atlas" onClick={() => setOnline(!online)}>
          {online ? "Pull the plug" : "Plug it back in"}
        </AnuimeButton>
      </div>
    </div>
  );
}
