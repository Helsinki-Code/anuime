"use client";

import type { HTMLAttributes } from "react";

export type AnuimeKiraSignalToastProps = Omit<HTMLAttributes<HTMLDivElement>, "title"> & {
  title: string;
  description?: string;
  tone?: "info" | "success" | "error";
  onDismiss?: () => void;
};

/** Success lands as a precision slash; errors read as an interrupted signal. */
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
      <style>{`.kst{animation:kst-in 160ms cubic-bezier(.2,.9,.1,1)}.kst[data-tone=error] .kst-edge{background:repeating-linear-gradient(180deg,var(--destructive) 0 8px,transparent 8px 12px);animation:kst-signal 480ms steps(3) 1}.kst[data-tone=success]::after{content:"";position:absolute;inset:auto -10% 50% -10%;height:2px;background:var(--anuime-accent,var(--primary));transform:skewY(-8deg);animation:kst-slash 260ms cubic-bezier(.2,.9,.1,1) forwards}@keyframes kst-in{from{transform:translateX(16px);opacity:0}}@keyframes kst-slash{from{clip-path:inset(0 100% 0 0);opacity:1}60%{clip-path:inset(0);opacity:1}to{opacity:0}}@keyframes kst-signal{0%,66%{opacity:.25}33%,100%{opacity:1}}@media (prefers-reduced-motion:reduce){.kst,.kst *,.kst::after{animation:none!important}.kst::after{display:none}}`}</style>
    </div>
  );
}
