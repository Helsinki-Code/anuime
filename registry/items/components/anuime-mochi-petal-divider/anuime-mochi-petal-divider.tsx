import type { HTMLAttributes } from "react";

export type AnuimeMochiPetalDividerProps = HTMLAttributes<HTMLDivElement> & { label?: string };

/** A soft rule that blooms into three petals at its centre. */
export function AnuimeMochiPetalDivider({
  label,
  className = "",
  ...props
}: AnuimeMochiPetalDividerProps) {
  return (
    <div
      data-character="mochi"
      role="separator"
      aria-label={label}
      className={`flex items-center gap-3 py-2 ${className}`}
      {...props}
    >
      <span
        aria-hidden="true"
        className="h-px flex-1 rounded-full bg-[linear-gradient(90deg,transparent,var(--anuime-border-strong,var(--border)))]"
      />
      <span aria-hidden="true" className="flex items-center gap-0.5">
        {[-20, 0, 20].map((deg) => (
          <span
            key={deg}
            className="h-3 w-2 rounded-[60%_40%_60%_40%] bg-[var(--anuime-accent,var(--primary))] opacity-80"
            style={{ transform: `rotate(${deg}deg)` }}
          />
        ))}
      </span>
      {label ? <span className="text-xs font-medium text-muted-foreground">{label}</span> : null}
      <span
        aria-hidden="true"
        className="h-px flex-1 rounded-full bg-[linear-gradient(90deg,var(--anuime-border-strong,var(--border)),transparent)]"
      />
    </div>
  );
}
