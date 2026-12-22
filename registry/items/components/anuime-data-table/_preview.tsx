"use client";

import { AnuimeBadge } from "@/components/ui/anuime-badge";
import { AnuimeTableLevel } from "@/components/ui/anuime-table";
import type { AnuimeCharacter } from "@/lib/anuime-recipe";

import { AnuimeDataTable } from "./anuime-data-table";

const rows = [
  { id: "north", service: "North server", state: "Running", load: 42 },
  { id: "east", service: "East server", state: "Stopped", load: 0 },
  { id: "south", service: "South server", state: "Busy", load: 88 },
  { id: "west", service: "West server", state: "Running", load: 61 },
];
const tones: Record<string, "success" | "danger" | "warning"> = {
  Running: "success",
  Stopped: "danger",
  Busy: "warning",
};

export function Preview({ character = "kira" }: { character?: AnuimeCharacter }) {
  return (
    <AnuimeDataTable
      character={character}
      caption="Servers"
      rows={rows}
      defaultSort={{ key: "load", direction: "descending" }}
      columns={[
        { key: "service", header: "Server" },
        {
          key: "state",
          header: "State",
          render: (value) => (
            <AnuimeBadge character={character} tone={tones[value]}>
              {value}
            </AnuimeBadge>
          ),
        },
        {
          key: "load",
          header: "Load",
          render: (value) => <AnuimeTableLevel character={character} value={Number(value)} />,
        },
      ]}
    />
  );
}
