import type { HTMLAttributes } from "react";

export type AnuimeAtlasEngineeringHudSystem = {
  label: string;
  status: "nominal" | "degraded" | "offline";
  reading?: string;
};

export type AnuimeAtlasEngineeringHudProps = HTMLAttributes<HTMLElement> & {
  title?: string;
  systems?: AnuimeAtlasEngineeringHudSystem[];
  load?: number;
};

const defaults: AnuimeAtlasEngineeringHudSystem[] = [
  { label: "Build pipeline", status: "nominal", reading: "42s" },
  { label: "Edge cache", status: "nominal", reading: "98.4%" },
  { label: "Search index", status: "degraded", reading: "lag 3m" },
  { label: "Billing sync", status: "offline", reading: "retry 02:10" },
];

const mark = { nominal: "■", degraded: "▲", offline: "✕" } as const;

/** Subsystem status, readouts and a load gauge for operational dashboards. */
export function AnuimeAtlasEngineeringHud({
  title = "Engineering HUD",
  systems = defaults,
  load = 64,
  className = "",
  ...props
}: AnuimeAtlasEngineeringHudProps) {
  const clamped = Math.min(100, Math.max(0, load));
  return (
    <section
      data-character="atlas"
      aria-label={title}
      className={`grid w-full max-w-md gap-4 rounded-[2px] border border-[var(--anuime-border-strong,var(--border))] bg-[var(--anuime-surface,var(--background))] p-5 ${className}`}
      {...props}
    >
      <header className="flex items-center justify-between">
        <h3 className="font-mono text-[11px] tracking-[0.2em] uppercase">{title}</h3>
        <span className="font-mono text-[10px] text-muted-foreground">
          {systems.filter((s) => s.status === "nominal").length}/{systems.length} nominal
        </span>
      </header>
      <div
        role="meter"
        aria-label="System load"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={clamped}
        className="grid gap-1"
      >
        <div className="flex justify-between font-mono text-[10px] tracking-[0.14em] uppercase">
          <span>Load</span>
          <span>{clamped}%</span>
        </div>
        <div className="grid h-2 grid-cols-20 gap-px">
          {Array.from({ length: 20 }, (_, i) => (
            <span
              key={i}
              className={
                i < Math.round(clamped / 5)
                  ? "bg-[var(--anuime-accent,var(--primary))]"
                  : "bg-[var(--anuime-secondary,var(--muted))]"
              }
            />
          ))}
        </div>
      </div>
      <table className="w-full font-mono text-xs">
        <caption className="sr-only">Subsystem status</caption>
        <thead className="text-left text-[10px] tracking-[0.14em] text-muted-foreground uppercase">
          <tr>
            <th scope="col" className="pb-1 font-normal">
              System
            </th>
            <th scope="col" className="pb-1 font-normal">
              Status
            </th>
            <th scope="col" className="pb-1 text-right font-normal">
              Reading
            </th>
          </tr>
        </thead>
        <tbody>
          {systems.map((system) => (
            <tr
              key={system.label}
              className="border-t border-[var(--anuime-border-strong,var(--border))]"
            >
              <th scope="row" className="py-1.5 text-left font-normal">
                {system.label}
              </th>
              <td
                className={
                  system.status === "nominal"
                    ? ""
                    : system.status === "degraded"
                      ? "text-[var(--anuime-secondary-accent,var(--foreground))]"
                      : "text-destructive"
                }
              >
                <span aria-hidden="true">{mark[system.status]} </span>
                {system.status}
              </td>
              <td className="text-right">{system.reading ?? "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
