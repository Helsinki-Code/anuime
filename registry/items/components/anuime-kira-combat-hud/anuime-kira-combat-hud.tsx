import type { HTMLAttributes } from "react";

export type AnuimeKiraCombatHudMeter = { label: string; value: number; max?: number };

export type AnuimeKiraCombatHudProps = HTMLAttributes<HTMLElement> & {
  title?: string;
  objective?: string;
  meters?: AnuimeKiraCombatHudMeter[];
  combo?: number;
};

const defaultMeters: AnuimeKiraCombatHudMeter[] = [
  { label: "Focus", value: 82 },
  { label: "Edge", value: 64 },
  { label: "Signal", value: 91 },
];

/** A compact status HUD for dashboards and game-like flows. */
export function AnuimeKiraCombatHud({
  title = "Combat HUD",
  objective = "Ship the release before midnight",
  meters = defaultMeters,
  combo = 12,
  className = "",
  ...props
}: AnuimeKiraCombatHudProps) {
  return (
    <section
      data-character="kira"
      aria-label={title}
      className={`relative grid w-full max-w-sm gap-4 border border-[var(--anuime-border-strong,var(--border))] bg-[var(--anuime-surface,var(--background))] p-5 [clip-path:polygon(14px_0,100%_0,100%_calc(100%-14px),calc(100%-14px)_100%,0_100%,0_14px)] ${className}`}
      {...props}
    >
      <header className="flex items-baseline justify-between gap-3">
        <h3 className="font-mono text-[11px] tracking-[0.2em] uppercase">{title}</h3>
        <p className="font-mono text-xs">
          <span className="text-2xl font-bold text-[var(--anuime-accent-foreground,var(--primary))]">
            {combo}
          </span>{" "}
          combo
        </p>
      </header>
      <p className="text-sm">
        <span className="font-mono text-[10px] tracking-[0.16em] text-muted-foreground uppercase">
          Objective ·{" "}
        </span>
        {objective}
      </p>
      <dl className="grid gap-3">
        {meters.map((meter) => {
          const max = meter.max ?? 100;
          const pct = Math.min(100, Math.max(0, (meter.value / max) * 100));
          return (
            <div key={meter.label} className="grid gap-1">
              <dt className="flex justify-between font-mono text-[10px] tracking-[0.14em] uppercase">
                <span>{meter.label}</span>
                <span>
                  {meter.value}/{max}
                </span>
              </dt>
              <dd className="h-1.5 -skew-x-[30deg] bg-[var(--anuime-secondary,var(--muted))]">
                <span
                  className="block h-full bg-[var(--anuime-accent,var(--primary))]"
                  style={{ width: `${pct}%` }}
                />
              </dd>
            </div>
          );
        })}
      </dl>
    </section>
  );
}
