"use client";

import { AnuimeBadge } from "@/components/ui/anuime-badge";
import type { AnuimeCharacter } from "@/lib/anuime-recipe";

import {
  AnuimeTable,
  AnuimeTableBody,
  AnuimeTableCell,
  AnuimeTableHead,
  AnuimeTableHeader,
  AnuimeTableLevel,
  AnuimeTableRow,
} from "./anuime-table";

const plans = [
  { name: "Starter", seats: 3, tone: "success", state: "Active", used: 42 },
  { name: "Team", seats: 12, tone: "warning", state: "Almost full", used: 88 },
  { name: "Studio", seats: 40, tone: "danger", state: "Past due", used: 100 },
] as const;

export function Preview({ character = "kira" }: { character?: AnuimeCharacter }) {
  return (
    <AnuimeTable character={character}>
      <AnuimeTableHeader>
        <AnuimeTableRow>
          <AnuimeTableHead>Plan</AnuimeTableHead>
          <AnuimeTableHead>State</AnuimeTableHead>
          <AnuimeTableHead>Seats</AnuimeTableHead>
          <AnuimeTableHead>Used</AnuimeTableHead>
        </AnuimeTableRow>
      </AnuimeTableHeader>
      <AnuimeTableBody>
        {plans.map((plan) => (
          <AnuimeTableRow key={plan.name}>
            <AnuimeTableCell>{plan.name}</AnuimeTableCell>
            <AnuimeTableCell>
              <AnuimeBadge character={character} tone={plan.tone}>
                {plan.state}
              </AnuimeBadge>
            </AnuimeTableCell>
            <AnuimeTableCell>{plan.seats}</AnuimeTableCell>
            <AnuimeTableCell>
              <AnuimeTableLevel character={character} value={plan.used} />
            </AnuimeTableCell>
          </AnuimeTableRow>
        ))}
      </AnuimeTableBody>
    </AnuimeTable>
  );
}
