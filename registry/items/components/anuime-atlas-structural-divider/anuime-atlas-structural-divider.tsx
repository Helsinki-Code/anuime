import type { HTMLAttributes } from "react";

export type AnuimeAtlasStructuralDividerProps = HTMLAttributes<HTMLDivElement> & { label?: string };

/** A load-bearing rule: rivets at the ends, measurement ticks along the span. */
export function AnuimeAtlasStructuralDivider({
  label,
  className = "",
  ...props
}: AnuimeAtlasStructuralDividerProps) {
  return (
    <div
      data-character="atlas"
      role="separator"
      aria-label={label}
      className={`flex items-center gap-2 py-2 ${className}`}
      {...props}
    >
      <span
        aria-hidden="true"
        className="size-2 rounded-full border-2 border-[var(--anuime-accent,var(--primary))]"
      />
      <span
        aria-hidden="true"
        className="h-2 flex-1 border-b border-[var(--anuime-border-strong,var(--border))] bg-[repeating-linear-gradient(to_right,var(--anuime-border-strong,var(--border))_0_1px,transparent_1px_12px)] [mask:linear-gradient(to_top,black_50%,transparent_50%)]"
      />
      {label ? (
        <span className="font-mono text-[10px] tracking-[0.18em] text-muted-foreground uppercase">
          {label}
        </span>
      ) : null}
      <span
        aria-hidden="true"
        className="h-2 flex-1 border-b border-[var(--anuime-border-strong,var(--border))] bg-[repeating-linear-gradient(to_right,var(--anuime-border-strong,var(--border))_0_1px,transparent_1px_12px)] [mask:linear-gradient(to_top,black_50%,transparent_50%)]"
      />
      <span
        aria-hidden="true"
        className="size-2 rounded-full border-2 border-[var(--anuime-accent,var(--primary))]"
      />
    </div>
  );
}
