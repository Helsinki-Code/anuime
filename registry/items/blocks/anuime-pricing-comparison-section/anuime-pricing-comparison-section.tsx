"use client";

import { AnuimeBadge } from "@/components/ui/anuime-badge";
import { AnuimeButton } from "@/components/ui/anuime-button";
import { AnuimeCheckbox } from "@/components/ui/anuime-checkbox";
import { AnuimeComparisonCard } from "@/components/ui/anuime-comparison-card";
import { AnuimeStickyRail } from "@/components/ui/anuime-sticky-rail";
import {
  AnuimeTable,
  AnuimeTableBody,
  AnuimeTableCell,
  AnuimeTableHead,
  AnuimeTableHeader,
  AnuimeTableRow,
} from "@/components/ui/anuime-table";
import { AnuimeTooltip } from "@/components/ui/anuime-tooltip";
import { anuimeCharacter, type AnuimeCharacter } from "@/lib/anuime-recipe";

const columns = ["What you get", "Starter", "Team", "Studio"];
const rows = [
  ["Projects", "3", "20", "No limit"],
  ["People", "1", "10", "40"],
  ["Version history", "7 days", "90 days", "1 year"],
  ["Support", "Email", "Email and chat", "Named contact"],
];

export type AnuimePricingComparisonSectionProps = {
  character?: AnuimeCharacter;
  className?: string;
};

export function AnuimePricingComparisonSection({
  character = anuimeCharacter("kira"),
  className = "",
}: AnuimePricingComparisonSectionProps) {
  return (
    <section
      data-anuime-section="anuime-pricing-comparison-section"
      data-anuime-category="pricing"
      data-anuime-laws="global.two-tier global.theme-geometry-parity global.token-only-color global.reduced-motion"
      className={`w-full bg-background text-foreground ${className}`}
    >
      <div className="mx-auto grid max-w-7xl gap-8 p-6 md:p-10">
        <header className="grid max-w-3xl gap-4">
          <p className="font-mono text-xs tracking-[0.16em] text-muted-foreground uppercase">
            pricing
          </p>
          <h2 className="max-w-3xl text-3xl font-bold tracking-tight sm:text-5xl">
            Compare the details that change the decision.
          </h2>
          <p className="max-w-2xl text-base leading-7 text-muted-foreground">
            Keep plan differences aligned, labeled, and available while the table moves.
          </p>
        </header>
        <div
          data-section-content=""
          className="grid grid-cols-[repeat(auto-fit,minmax(min(100%,16rem),1fr))] items-start gap-5"
        >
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
          <div className="min-w-0" data-composes="anuime-checkbox">
            <AnuimeCheckbox
              character={character}
              label="Keep me informed"
              description="Send relevant updates about this decision."
              defaultChecked
            />
          </div>
          <div className="min-w-0" data-composes="anuime-badge">
            <AnuimeBadge character={character}>Pricing Comparison</AnuimeBadge>
          </div>
          <div className="min-w-0" data-composes="anuime-button">
            <AnuimeButton character={character}>Compare plans</AnuimeButton>
          </div>
          <div className="min-w-0" data-composes="anuime-tooltip">
            <AnuimeTooltip character={character} label="More context is available">
              <span className="inline-flex min-h-10 items-center border border-border px-3 text-sm">
                Inspect detail
              </span>
            </AnuimeTooltip>
          </div>
          <div className="min-w-0" data-composes="anuime-comparison-card">
            <AnuimeComparisonCard
              character={character}
              eyebrow="Recommended"
              title="Pricing Comparison"
              price="Built in"
              selected
              features={[
                { label: "Character-aware construction" },
                { label: "Accessible defaults" },
                { label: "Opaque hand-rolled styling", included: false },
              ]}
            />
          </div>
          <div className="min-w-0" data-composes="anuime-sticky-rail">
            <AnuimeStickyRail
              character={character}
              items={[
                { id: "overview", label: "Overview" },
                { id: "details", label: "Details" },
                { id: "next", label: "Next step" },
              ]}
              activeId="overview"
              onSelect={() => undefined}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
