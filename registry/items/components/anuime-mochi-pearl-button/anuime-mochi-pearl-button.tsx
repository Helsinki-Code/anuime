import type { ButtonHTMLAttributes } from "react";

export type AnuimeMochiPearlButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "solid" | "soft";
  loading?: boolean;
};

/** Soft tactile pearl: an elastic squish on press and a sheen that follows hover. */
export function AnuimeMochiPearlButton({
  variant = "solid",
  loading = false,
  disabled,
  className = "",
  children = "Make a wish",
  type = "button",
  ...props
}: AnuimeMochiPearlButtonProps) {
  const solid = variant === "solid";
  return (
    <button
      type={type}
      data-character="mochi"
      data-variant={variant}
      aria-busy={loading || undefined}
      disabled={disabled || loading}
      className={`mpb relative inline-flex min-h-11 items-center justify-center gap-2 overflow-hidden rounded-full px-6 text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--anuime-accent,var(--ring))] disabled:cursor-not-allowed disabled:opacity-50 ${
        solid
          ? "bg-primary text-primary-foreground shadow-[0_6px_18px_-8px_var(--anuime-accent,var(--primary)),inset_0_2px_0_color-mix(in_oklab,white_45%,transparent)]"
          : "bg-[var(--anuime-secondary,var(--secondary))] text-foreground shadow-[inset_0_2px_0_color-mix(in_oklab,white_55%,transparent)]"
      } ${className}`}
      {...props}
    >
      <span
        aria-hidden="true"
        className="mpb-sheen pointer-events-none absolute -top-1/2 left-1/4 h-full w-1/2 rounded-full bg-[radial-gradient(closest-side,color-mix(in_oklab,white_60%,transparent),transparent)]"
      />
      {loading ? (
        <span aria-hidden="true" className="flex gap-1">
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              className="mpb-dot size-1.5 rounded-full bg-current"
              style={{ animationDelay: `${i * 120}ms` }}
            />
          ))}
        </span>
      ) : null}
      <span className="relative">{children}</span>
      <style>{`.mpb{transition:transform 320ms cubic-bezier(.34,1.56,.64,1)}.mpb:hover:not(:disabled){transform:translateY(-1px) scale(1.02)}.mpb:active:not(:disabled){transform:scale(.94,.9)}.mpb-dot{animation:mpb-bob 720ms cubic-bezier(.34,1.56,.64,1) infinite}@keyframes mpb-bob{0%,100%{transform:translateY(0)}50%{transform:translateY(-4px)}}@media (prefers-reduced-motion:reduce){.mpb,.mpb *{animation:none!important;transition:none!important}}`}</style>
    </button>
  );
}
