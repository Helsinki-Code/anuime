"use client";

import { useState } from "react";

import { AnuimeButton } from "@/components/ui/anuime-button";

import { AnuimeWhereWasI } from "./anuime-where-was-i";

const tale = [
  "The heron came back on the first day of the rains, which nobody had planned for.",
  "It stood in the car park as if the car park were a lake that had forgotten itself.",
  "By noon there were nine people at the window and a small argument about its name.",
  "Lou wanted Gerald. Ana wanted something with dignity.",
  "The heron looked at a puddle, and then at the bus timetable, and then at the puddle.",
  "At four it ate half a sandwich that had not been offered.",
  "Lou said he was staying, and went to find a bigger puddle.",
  "They wrote it on the whiteboard under Visitors, and nobody rubbed it out.",
  "In spring there were two of them, and one was definitely called Gerald.",
];

export function Preview() {
  const [away, setAway] = useState(false);
  return (
    <div className="grid w-full justify-items-center gap-4">
      <AnuimeWhereWasI
        label="A short story"
        passages={tale}
        away={away}
        awayTitle="Three days go by."
        image="/characters/concepts/mochi-face-relief.webp"
        onReturn={() => setAway(false)}
      />
      <AnuimeButton
        character="mochi"
        variant="secondary"
        disabled={away}
        onClick={() => setAway(true)}
      >
        Leave for a while
      </AnuimeButton>
    </div>
  );
}
