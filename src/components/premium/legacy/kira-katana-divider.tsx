import type { HTMLAttributes } from "react";

export type AnuimeKiraKatanaDividerProps = HTMLAttributes<HTMLDivElement> & {
  /** Optional caption set into the guard. */
  label?: string;
};

/** A drawn blade with a tsuba notch; decorative unless labelled. */
export function AnuimeKiraKatanaDivider({
  label,
  className = "",
  ...props
}: AnuimeKiraKatanaDividerProps) {
  return (
    <div
      data-character="kira"
      role="separator"
      aria-label={label}
      className={`flex items-center gap-3 py-2 ${className}`}
      {...props}
    >
      <span
        aria-hidden="true"
        className="h-px flex-1 bg-[linear-gradient(114deg,transparent,var(--anuime-border-strong,var(--border)))]"
      />
      <span
        aria-hidden="true"
        className="size-2.5 rotate-45 border border-[var(--anuime-accent,var(--primary))]"
      />
      {label ? (
        <span className="font-mono text-[10px] tracking-[0.2em] text-muted-foreground uppercase">
          {label}
        </span>
      ) : null}
      <span
        aria-hidden="true"
        className="h-0.5 flex-[2] skew-x-[-24deg] bg-[linear-gradient(114deg,var(--anuime-accent,var(--primary)),transparent)]"
      />
    </div>
  );
}
