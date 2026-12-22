"use client";

import { useState } from "react";

import { AnuimeButton } from "@/components/ui/anuime-button";
import type { AnuimeCharacter } from "@/lib/anuime-recipe";

import { AnuimeAlert } from "./anuime-alert";

const messages = [
  { tone: "info", title: "Maintenance on Sunday", description: "The site restarts at 02:00." },
  { tone: "success", title: "Everything is backed up", description: "Last copy, a minute ago." },
  { tone: "warning", title: "Almost full", description: "You have used 9 of 10 seats." },
  { tone: "error", title: "Payment failed", description: "Check the card and try again." },
] as const;

export function Preview({ character = "kira" }: { character?: AnuimeCharacter }) {
  const [gone, setGone] = useState<string[]>([]);
  const left = messages.filter((message) => !gone.includes(message.tone));
  return (
    <div className="grid w-full max-w-xl justify-items-center gap-2.5">
      {left.map((message) => (
        <AnuimeAlert
          key={message.tone}
          character={character}
          {...message}
          onDismiss={() => setGone([...gone, message.tone])}
        />
      ))}
      {left.length === 0 ? (
        <AnuimeButton character={character} variant="secondary" onClick={() => setGone([])}>
          Bring them back
        </AnuimeButton>
      ) : null}
    </div>
  );
}
