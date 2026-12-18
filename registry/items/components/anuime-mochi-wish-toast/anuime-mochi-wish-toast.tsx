"use client";

import type { HTMLAttributes } from "react";

export type AnuimeMochiWishToastProps = Omit<HTMLAttributes<HTMLDivElement>, "title"> & {
  title: string;
  description?: string;
  tone?: "info" | "success" | "error";
  onDismiss?: () => void;
};

/** Success blooms open; errors settle with fading sparkles. */
export function AnuimeMochiWishToast({
  title,
  description,
  tone = "info",
  onDismiss,
  className = "",
  ...props
}: AnuimeMochiWishToastProps) {
  return (
    <div
      data-character="mochi"
      data-tone={tone}
      role={tone === "error" ? "alert" : "status"}
      className={`mwt relative flex w-full max-w-sm items-start gap-3 rounded-3xl border border-[var(--anuime-border-strong,var(--border))] bg-[var(--anuime-surface,var(--background))] p-4 shadow-[0_12px_30px_-18px_var(--anuime-accent,var(--primary))] ${className}`}
      {...props}
    >
      <span
        aria-hidden="true"
        className="mwt-bloom mt-0.5 size-5 shrink-0 rounded-full bg-[radial-gradient(circle_at_35%_30%,white,var(--anuime-accent,var(--primary)))]"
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
          className="-m-1 grid size-8 place-items-center rounded-full text-muted-foreground hover:bg-[var(--anuime-secondary,var(--muted))] hover:text-foreground focus-visible:outline-2 focus-visible:outline-[var(--anuime-accent,var(--ring))]"
        >
          <span aria-hidden="true">×</span>
        </button>
      ) : null}
      <style>{`.mwt{animation:mwt-in 480ms cubic-bezier(.34,1.56,.64,1)}.mwt[data-tone=success] .mwt-bloom{animation:mwt-bloom 700ms cubic-bezier(.34,1.56,.64,1)}.mwt[data-tone=error] .mwt-bloom{background:var(--destructive);animation:mwt-fade 900ms ease-out}@keyframes mwt-in{from{transform:translateY(10px) scale(.96);opacity:0}}@keyframes mwt-bloom{0%{transform:scale(0)}60%{transform:scale(1.4);box-shadow:0 0 0 10px color-mix(in oklab,var(--anuime-accent,var(--primary)) 20%,transparent)}100%{transform:scale(1)}}@keyframes mwt-fade{0%{opacity:0;filter:blur(3px)}50%{opacity:1}70%{opacity:.5}100%{opacity:1;filter:none}}@media (prefers-reduced-motion:reduce){.mwt,.mwt *{animation:none!important}}`}</style>
    </div>
  );
}
