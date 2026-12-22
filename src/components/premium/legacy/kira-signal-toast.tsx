"use client";

import type { HTMLAttributes } from "react";

export type AnuimeKiraSignalToastProps = Omit<HTMLAttributes<HTMLDivElement>, "title"> & {
  title: string;
  description?: string;
  tone?: "info" | "success" | "error";
  onDismiss?: () => void;
};

/** Cuts in from the side; success holds a clean accent edge, errors break it into an interrupted signal. */
export function AnuimeKiraSignalToast({
  title,
  description,
  tone = "info",
  onDismiss,
  className = "",
  ...props
}: AnuimeKiraSignalToastProps) {
  return (
    <div
      data-character="kira"
      data-tone={tone}
      role={tone === "error" ? "alert" : "status"}
      className={`kst relative flex w-full max-w-sm items-start gap-3 overflow-hidden border border-[var(--anuime-border-strong,var(--border))] bg-[var(--anuime-surface,var(--background))] p-4 pl-5 [clip-path:polygon(0_0,100%_0,100%_calc(100%-12px),calc(100%-12px)_100%,0_100%)] ${className}`}
      {...props}
    >
      <span
        aria-hidden="true"
        className="kst-edge absolute inset-y-0 left-0 w-1 bg-[var(--anuime-accent,var(--primary))]"
      />
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold">{title}</p>
        {description ? <p className="mt-1 text-sm text-muted-foreground">{description}</p> : null}
      </div>
      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="-m-1 grid size-8 place-items-center text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-[var(--anuime-accent,var(--ring))]"
        >
          <span aria-hidden="true">×</span>
        </button>
      ) : null}
      <style>{`.kst{transition:transform 120ms cubic-bezier(.2,.9,.1,1),opacity 120ms ease-out}@starting-style{.kst{transform:translateX(16px);opacity:0}}.kst[data-tone=error] .kst-edge{background:repeating-linear-gradient(114deg,var(--destructive) 0 3px,transparent 3px 5px)}@media (prefers-reduced-motion:reduce){.kst{transition:none!important}}`}</style>
    </div>
  );
}
