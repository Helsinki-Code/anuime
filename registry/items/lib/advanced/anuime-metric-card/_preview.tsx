import type { AnuimeCharacter } from "@/lib/anuime-recipe";

import { AnuimeMetricCard } from "./anuime-metric-card";

export function Preview({ character = "kira" }: { character?: AnuimeCharacter }) {
  return (
    <div className="grid w-full max-w-xl grid-cols-[repeat(auto-fit,minmax(min(100%,13rem),1fr))] gap-4">
      <AnuimeMetricCard
        character={character}
        label="New sign-ups"
        value="1,284"
        delta="18% from last week"
        direction="up"
        tone="success"
        points={[22, 30, 26, 38, 44, 40, 58, 66, 74]}
      />
      <AnuimeMetricCard
        character={character}
        label="Open tickets"
        value="12"
        delta="3 fewer than Monday"
        direction="down"
      />
    </div>
  );
}
