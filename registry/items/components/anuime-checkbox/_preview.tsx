"use client";

import { useState } from "react";

import type { AnuimeCharacter } from "@/lib/anuime-recipe";

import { AnuimeCheckbox } from "./anuime-checkbox";

const channels = ["Release notes", "Security notices", "Monthly summary"];

export function Preview({ character = "kira" }: { character?: AnuimeCharacter }) {
  const [on, setOn] = useState(["Release notes", "Security notices"]);
  const all = on.length === channels.length;
  return (
    <div className="grid gap-1">
      <AnuimeCheckbox
        character={character}
        label="Email me"
        description="Choose what reaches your inbox."
        checked={all}
        indeterminate={on.length > 0 && !all}
        onChange={() => setOn(all ? [] : channels)}
      />
      <div className="grid gap-1 pl-7">
        {channels.map((channel) => (
          <AnuimeCheckbox
            key={channel}
            character={character}
            label={channel}
            checked={on.includes(channel)}
            onChange={() =>
              setOn(on.includes(channel) ? on.filter((name) => name !== channel) : [...on, channel])
            }
          />
        ))}
        <AnuimeCheckbox character={character} label="Text messages" disabled />
      </div>
    </div>
  );
}
