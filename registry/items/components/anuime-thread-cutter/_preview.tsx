"use client";

import { AnuimeThreadCutter } from "./anuime-thread-cutter";

const threads = [
  { id: "stream", name: "Streaming, extra", note: "$12 a month", cost: 12 },
  { id: "quiz", name: "A quiz from 2019", note: "Reads your contacts", cost: 0 },
  { id: "cloud", name: "Cloud storage, second one", note: "$6 a month", cost: 6 },
  { id: "gym", name: "Gym you moved away from", note: "$31 a month", cost: 31 },
  { id: "weather", name: "Weather widget", note: "Knows where you are", cost: 0 },
];

export function Preview() {
  return (
    <AnuimeThreadCutter
      label="Subscriptions and app access"
      items={threads}
      summary={(cut) => {
        const saved = threads.reduce(
          (sum, thread) => sum + (cut.includes(thread.id) ? thread.cost : 0),
          0,
        );
        return saved > 0 ? `$${saved} a month saved.` : "One fewer app watching.";
      }}
    />
  );
}
