import type { ButtonHTMLAttributes } from "react";

export type AnuimeAtlasAssemblyButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "solid" | "outline";
  loading?: boolean;
};

/** A mechanical control: brackets dock on hover, the body locks down on press. */
export function AnuimeAtlasAssemblyButton({
  variant = "solid",
  loading = false,
  disabled,
  className = "",
  children = "Engage",
  type = "button",
  ...props
}: AnuimeAtlasAssemblyButtonProps) {
  const solid = variant === "solid";
  return (
    <button
      type={type}
      data-character="atlas"
      data-variant={variant}
      aria-busy={loading || undefined}
      disabled={disabled || loading}
      className={`aab relative inline-flex min-h-10 items-center justify-center gap-2 rounded-[2px] px-6 font-mono text-xs font-semibold tracking-[0.14em] uppercase focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[var(--anuime-accent,var(--ring))] disabled:cursor-not-allowed disabled:opacity-50 ${
        solid
          ? "bg-primary text-primary-foreground shadow-[inset_0_-3px_0_color-mix(in_oklab,black_25%,transparent)]"
          : "border border-[var(--anuime-border-strong,var(--border))] bg-transparent text-foreground"
      } ${className}`}
      {...props}
    >
      <span
        aria-hidden="true"
        className="aab-bracket aab-l pointer-events-none absolute inset-y-[-4px] left-[-6px] w-2 border-y-2 border-l-2 border-[var(--anuime-accent,var(--primary))]"
      />
      <span
        aria-hidden="true"
        className="aab-bracket aab-r pointer-events-none absolute inset-y-[-4px] right-[-6px] w-2 border-y-2 border-r-2 border-[var(--anuime-accent,var(--primary))]"
      />
      {loading ? (
        <span aria-hidden="true" className="grid grid-cols-2 gap-0.5">
          {[0, 1, 2, 3].map((i) => (
            <span
              key={i}
              className="aab-cell size-1 bg-current"
              style={{ animationDelay: `${i * 140}ms` }}
            />
          ))}
        </span>
      ) : null}
      <span>{children}</span>
      <style>{`.aab{transition:transform 260ms cubic-bezier(.6,0,.2,1),box-shadow 260ms}.aab-bracket{opacity:0;transition:transform 320ms cubic-bezier(.6,0,.2,1),opacity 200ms}.aab-l{transform:translateX(-6px)}.aab-r{transform:translateX(6px)}.aab:hover:not(:disabled) .aab-bracket,.aab:focus-visible .aab-bracket{opacity:1;transform:none}.aab:active:not(:disabled){transform:translateY(2px);box-shadow:inset 0 -1px 0 color-mix(in oklab,black 25%,transparent)}.aab-cell{animation:aab-step 560ms steps(1) infinite}@keyframes aab-step{50%{opacity:.2}}@media (prefers-reduced-motion:reduce){.aab,.aab *{animation:none!important;transition:none!important}}`}</style>
    </button>
  );
}
