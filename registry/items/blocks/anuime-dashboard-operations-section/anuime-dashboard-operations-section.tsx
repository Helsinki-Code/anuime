"use client";

import { AnuimeAlert } from "@/components/ui/anuime-alert";
import { AnuimeNodeMap } from "@/components/ui/anuime-node-map";
import { AnuimeProgress } from "@/components/ui/anuime-progress";
import { AnuimeSidebar } from "@/components/ui/anuime-sidebar";
import { AnuimeSignalCard } from "@/components/ui/anuime-signal-card";
import {
  AnuimeTable,
  AnuimeTableBody,
  AnuimeTableCell,
  AnuimeTableHead,
  AnuimeTableHeader,
  AnuimeTableRow,
} from "@/components/ui/anuime-table";
import { AnuimeTimelineFlow } from "@/components/ui/anuime-timeline-flow";
import { AnuimeToolbar, AnuimeToolbarButton } from "@/components/ui/anuime-toolbar";
import { anuimeCharacter, type AnuimeCharacter } from "@/lib/anuime-recipe";

const columns = ["Service", "State", "Last event"];
const rows = [
  ["Checkout", "Running", "2 minutes ago"],
  ["Search", "Slow", "11 minutes ago"],
  ["Email", "Running", "1 hour ago"],
];

export type AnuimeDashboardOperationsSectionProps = {
  character?: AnuimeCharacter;
  className?: string;
};

export function AnuimeDashboardOperationsSection({
  character = anuimeCharacter("kira"),
  className = "",
}: AnuimeDashboardOperationsSectionProps) {
  return (
    <section
      data-anuime-section="anuime-dashboard-operations-section"
      data-anuime-category="dashboard"
      data-anuime-laws="global.two-tier global.theme-geometry-parity global.token-only-color global.reduced-motion"
      className={`w-full bg-background text-foreground ${className}`}
    >
      <div className="mx-auto grid max-w-[90rem] gap-8 p-6 md:p-10">
        <AnuimeToolbar character={character} label="View">
          <AnuimeToolbarButton character={character} aria-pressed>
            All services
          </AnuimeToolbarButton>
          <AnuimeToolbarButton character={character}>Incidents</AnuimeToolbarButton>
          <AnuimeToolbarButton character={character}>History</AnuimeToolbarButton>
        </AnuimeToolbar>
        <header className="grid max-w-3xl gap-4">
          <p className="font-mono text-xs tracking-[0.16em] text-muted-foreground uppercase">
            dashboard
          </p>
          <h2 className="max-w-3xl text-3xl font-bold tracking-tight sm:text-5xl">
            Operate from signal, not surprise.
          </h2>
          <p className="max-w-2xl text-base leading-7 text-muted-foreground">
            Align service state, active incidents, and recent operational events.
          </p>
        </header>
        <div
          data-section-content=""
          className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,16rem),1fr))] items-start gap-5"
        >
          <div className="min-w-0 lg:col-span-2" data-composes="anuime-sidebar">
            <AnuimeSidebar character={character} />
          </div>
          <div className="min-w-0 lg:col-span-2" data-composes="anuime-table">
            <AnuimeTable character={character}>
              <AnuimeTableHeader>
                <AnuimeTableRow>
                  {columns.map((column) => (
                    <AnuimeTableHead key={column}>{column}</AnuimeTableHead>
                  ))}
                </AnuimeTableRow>
              </AnuimeTableHeader>
              <AnuimeTableBody>
                {rows.map((row) => (
                  <AnuimeTableRow key={row.join()}>
                    {row.map((cell, index) => (
                      <AnuimeTableCell key={columns[index]}>{cell}</AnuimeTableCell>
                    ))}
                  </AnuimeTableRow>
                ))}
              </AnuimeTableBody>
            </AnuimeTable>
          </div>
          <div className="min-w-0" data-composes="anuime-progress">
            <AnuimeProgress character={character} label="Completion" value={68} />
          </div>
          <div className="min-w-0" data-composes="anuime-alert">
            <AnuimeAlert
              character={character}
              title="Context preserved"
              description="Align service state, active incidents, and recent operational events."
            />
          </div>
          <div className="min-w-0" data-composes="anuime-signal-card">
            <AnuimeSignalCard
              character={character}
              label="Live signal"
              title="All systems nominal"
              description="Align service state, active incidents, and recent operational events."
              status="healthy"
            />
          </div>
          <div className="min-w-0 lg:col-span-2" data-composes="anuime-node-map">
            <AnuimeNodeMap
              character={character}
              nodes={[
                { id: "source", label: "Source", x: 16, y: 52, active: true },
                { id: "process", label: "Process", x: 50, y: 26 },
                { id: "outcome", label: "Outcome", x: 84, y: 62 },
              ]}
              links={[
                ["source", "process"],
                ["process", "outcome"],
              ]}
            />
          </div>
          <div className="min-w-0 lg:col-span-2" data-composes="anuime-timeline-flow">
            <AnuimeTimelineFlow
              character={character}
              currentId="active"
              items={[
                { id: "planned", title: "Planned", detail: "Scope and owner confirmed" },
                { id: "active", title: "Active", detail: "Work is in progress" },
                { id: "complete", title: "Complete", detail: "Outcome verified" },
              ]}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
