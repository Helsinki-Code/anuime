"use client";

import { useEffect, useState } from "react";

import { AnuimeButton } from "@/components/ui/anuime-button";

import { AnuimeThreeBolts } from "./anuime-three-bolts";

export function Preview() {
  const [saved, setSaved] = useState(3);
  const [online, setOnline] = useState(true);
  useEffect(() => {
    if (saved >= (online ? 3 : 1)) return undefined;
    const timer = setTimeout(() => setSaved(saved + 1), 900);
    return () => clearTimeout(timer);
  }, [online, saved]);
  return (
    <div className="grid w-full max-w-[520px] gap-3">
      <AnuimeThreeBolts saved={saved} online={online} />
      <div className="flex flex-wrap gap-3">
        <AnuimeButton character="atlas" onClick={() => setSaved(0)}>
          Change something
        </AnuimeButton>
        <AnuimeButton character="atlas" variant="secondary" onClick={() => setOnline(!online)}>
          {online ? "Unplug the cable" : "Plug it in"}
        </AnuimeButton>
      </div>
    </div>
  );
}
