import type { AnuimeCharacter } from "@/lib/anuime-recipe";

import { AnuimeTimelineFlow } from "./anuime-timeline-flow";

export function Preview({ character = "kira" }: { character?: AnuimeCharacter }) {
  return (
    <AnuimeTimelineFlow
      character={character}
      currentId="sent"
      className="max-w-md"
      items={[
        { id: "paid", time: "09:10", title: "Paid", detail: "The receipt is in your inbox." },
        { id: "packed", time: "11:40", title: "Packed", detail: "One box, 2 kg." },
        { id: "sent", time: "14:05", title: "Sent", detail: "On its way to you." },
        { id: "arrives", time: "Next", title: "Arrives", detail: "Friday, before noon." },
      ]}
    />
  );
}
