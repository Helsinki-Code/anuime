import type { HTMLAttributes } from "react";

export type AnuimeKiraEnergyLoaderProps = HTMLAttributes<HTMLDivElement> & {
  label?: string;
  /** 0–100 for a determinate charge; omit for an indeterminate pulse. */
  value?: number;
};

/** Blade energy charges along the edge, then releases. */
export function AnuimeKiraEnergyLoader({
  label = "Charging",
  value,
  className = "",
  ...props
}: AnuimeKiraEnergyLoaderProps) {
  const determinate = typeof value === "number";
  const clamped = determinate ? Math.min(100, Math.max(0, value)) : 0;
  return (
    <div
      data-character="kira"
      role={determinate ? "progressbar" : "status"}
      aria-label={label}
      aria-valuemin={determinate ? 0 : undefined}
      aria-valuemax={determinate ? 100 : undefined}
      aria-valuenow={determinate ? Math.round(clamped) : undefined}
      className={`kel grid w-full max-w-64 gap-2 ${className}`}
      {...props}
    >
      <div className="flex items-center justify-between font-mono text-[10px] tracking-[0.16em] uppercase">
        <span>{label}</span>
        {determinate ? <span>{Math.round(clamped)}%</span> : null}
      </div>
      <div className="relative h-2 overflow-hidden bg-[var(--anuime-surface,var(--muted))] [clip-path:polygon(6px_0,100%_0,calc(100%-6px)_100%,0_100%)]">
        <span
          aria-hidden="true"
          className={`absolute inset-y-0 left-0 bg-[var(--anuime-accent,var(--primary))] shadow-[0_0_12px_var(--anuime-accent,var(--primary))] ${determinate ? "transition-[width] duration-150" : "kel-run w-1/3"}`}
          style={determinate ? { width: `${clamped}%` } : undefined}
        />
      </div>
      <style>{`.kel-run{animation:kel-run 0.9s cubic-bezier(.6,0,.2,1) infinite}@keyframes kel-run{0%{transform:translateX(-110%)}70%{transform:translateX(320%)}100%{transform:translateX(320%)}}@media (prefers-reduced-motion:reduce){.kel-run{animation:none;width:100%;opacity:.6}}`}</style>
    </div>
  );
}
