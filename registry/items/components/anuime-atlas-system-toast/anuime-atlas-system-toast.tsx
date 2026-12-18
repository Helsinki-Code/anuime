"use client";

import type { HTMLAttributes } from "react";

export type AnuimeAtlasSystemToastProps = Omit<HTMLAttributes<HTMLDivElement>, "title"> & {
  title: string;
  description?: string;
  tone?: "info" | "success" | "error";
  /** Optional system code shown beside the status, e.g. "E-204". */
  code?: string;
  onDismiss?: () => void;
};

const status = { info: "NOTICE", success: "LOCKED", error: "WARNING" } as const;

/** Docks into place; success seats the system lock, errors raise a diagnostic warning. */
export function AnuimeAtlasSystemToast({
  title,
  description,
  tone = "info",
  code,
  onDismiss,
  className = "",
  ...props
}: AnuimeAtlasSystemToastProps) {
  return (
    <div
      data-character="atlas"
      data-tone={tone}
      role={tone === "error" ? "alert" : "status"}
      className={`ast relative grid w-full max-w-sm grid-cols-[auto_1fr_auto] gap-3 rounded-[2px] border border-[var(--anuime-border-strong,var(--border))] bg-[var(--anuime-surface,var(--background))] p-4 ${className}`}
      {...props}
    >
      <span
        aria-hidden="true"
        className="ast-lock mt-0.5 grid size-5 place-items-center border-2 border-[var(--anuime-accent,var(--primary))]"
      >
        <span className="size-1.5 bg-[var(--anuime-accent,var(--primary))]" />
      </span>
      <div className="min-w-0">
        <p className="font-mono text-[10px] tracking-[0.18em] text-muted-foreground uppercase">
          {status[tone]}
          {code ? ` · ${code}` : ""}
        </p>
        <p className="mt-1 text-sm font-semibold">{title}</p>
        {description ? <p className="mt-1 text-sm text-muted-foreground">{description}</p> : null}
      </div>
      {onDismiss ? (
        <button
          type="button"
          onClick={onDismiss}
          aria-label="Dismiss notification"
          className="-m-1 grid size-8 place-items-center font-mono text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-[var(--anuime-accent,var(--ring))]"
        >
          <span aria-hidden="true">×</span>
        </button>
      ) : null}
      <style>{`.ast{transition:transform 180ms linear,opacity 180ms linear}.ast-lock{transition:transform 180ms linear}@starting-style{.ast{transform:translateY(-8px);opacity:0}.ast[data-tone=success] .ast-lock{transform:rotate(-90deg) scale(.6)}}.ast[data-tone=error]{border-color:var(--destructive);background-image:repeating-linear-gradient(76deg,color-mix(in oklab,var(--destructive) 7%,transparent) 0 8px,transparent 8px 16px)}.ast[data-tone=error] .ast-lock{border-color:var(--destructive)}.ast[data-tone=error] .ast-lock>span{background:var(--destructive)}@media (prefers-reduced-motion:reduce){.ast,.ast *{transition:none!important}}`}</style>
    </div>
  );
}
