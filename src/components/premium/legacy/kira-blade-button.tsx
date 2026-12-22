import type { ButtonHTMLAttributes } from "react";

export type AnuimeKiraBladeButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  /** Solid blade or outlined edge. */
  variant?: "solid" | "outline";
  /** Shows the charge mark and blocks repeat presses. */
  loading?: boolean;
};

/** Angled blade edges and a fast slash that crosses the face while pressed. Rapid and decisive. */
export function AnuimeKiraBladeButton({
  variant = "solid",
  loading = false,
  disabled,
  className = "",
  children = "Button",
  type = "button",
  ...props
}: AnuimeKiraBladeButtonProps) {
  const solid = variant === "solid";
  return (
    <button
      type={type}
      data-character="kira"
      data-variant={variant}
      aria-busy={loading || undefined}
      disabled={disabled || loading}
      className={`kbb group relative inline-flex min-h-10 items-center justify-center gap-2 overflow-hidden px-6 text-sm font-semibold tracking-[0.04em] uppercase [clip-path:polygon(10px_0,100%_0,calc(100%-10px)_100%,0_100%)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--anuime-accent,var(--ring))] disabled:cursor-not-allowed disabled:opacity-50 ${
        solid
          ? "bg-primary text-primary-foreground"
          : "bg-transparent text-foreground shadow-[inset_0_0_0_1px_var(--anuime-accent,var(--border))]"
      } ${className}`}
      {...props}
    >
      <span
        aria-hidden="true"
        className="kbb-slash pointer-events-none absolute inset-y-0 -left-1/2 w-1/3 skew-x-[-24deg] bg-[linear-gradient(114deg,transparent,color-mix(in_oklab,currentColor_55%,transparent),transparent)] opacity-0"
      />
      {loading ? (
        <span aria-hidden="true" className="kbb-charge h-0.5 w-6 bg-current opacity-70" />
      ) : null}
      <span className="relative">{children}</span>
      <style>{`.kbb{transition:transform 120ms cubic-bezier(.2,.9,.1,1),filter 120ms ease-out}.kbb:hover:not(:disabled){filter:brightness(1.08)}.kbb:active:not(:disabled){transform:translateX(2px)}.kbb:active:not(:disabled) .kbb-slash{opacity:1;transform:translateX(420%) skewX(-24deg);transition:transform 180ms cubic-bezier(.2,.9,.1,1)}@media (prefers-reduced-motion:reduce){.kbb,.kbb *{transition:none!important}.kbb:active .kbb-slash{opacity:0}}`}</style>
    </button>
  );
}
