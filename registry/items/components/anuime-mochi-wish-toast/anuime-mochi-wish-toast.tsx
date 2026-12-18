"use client";

import type { HTMLAttributes } from "react";

export type AnuimeMochiWishToastProps = Omit<HTMLAttributes<HTMLDivElement>, "title"> & {
  title: string;
  description?: string;
  tone?: "info" | "success" | "error";
  onDismiss?: () => void;
};

/** Settles into place; the pearl opens on success and turns to the error colour on failure. */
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
      className={`mwt relative flex w-full max-w-sm items-start gap-3 rounded-xl border border-[var(--anuime-border-strong,var(--border))] bg-[var(--anuime-surface,var(--background))] p-4 shadow-[0_12px_30px_-18px_var(--anuime-accent,var(--primary))] ${className}`}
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
      <style>{`.mwt{transition:transform 480ms cubic-bezier(.34,1.56,.64,1),opacity 320ms ease-in-out}.mwt-bloom{transition:transform 600ms cubic-bezier(.34,1.56,.64,1)}@starting-style{.mwt{transform:translateY(10px) scale(.96);opacity:0}.mwt[data-tone=success] .mwt-bloom{transform:scale(0)}}.mwt[data-tone=error] .mwt-bloom{background:var(--destructive)}@media (prefers-reduced-motion:reduce){.mwt,.mwt *{transition:none!important}}`}</style>
    </div>
  );
}
