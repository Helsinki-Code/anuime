import { useId } from "react";
import type { InputHTMLAttributes } from "react";

export type AnuimeMochiBloomInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "id"> & {
  label: string;
  hint?: string;
  error?: string;
  id?: string;
};

/** A pearl blooms at the start of the field on focus; errors fade out as sparkles. */
export function AnuimeMochiBloomInput({
  label,
  hint,
  error,
  id,
  className = "",
  ...props
}: AnuimeMochiBloomInputProps) {
  const generated = useId();
  const inputId = id ?? generated;
  const hintId = hint ? `${inputId}-hint` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;
  return (
    <div
      data-character="mochi"
      data-invalid={error ? "" : undefined}
      className={`mbi grid gap-1.5 ${className}`}
    >
      <label htmlFor={inputId} className="text-sm font-medium">
        {label}
      </label>
      <div className="mbi-field relative">
        <span
          aria-hidden="true"
          className="mbi-pearl pointer-events-none absolute top-1/2 left-3 size-2.5 -translate-y-1/2 scale-0 rounded-full bg-[radial-gradient(circle_at_35%_30%,white,var(--anuime-accent,var(--primary)))]"
        />
        <input
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={[errorId, hintId].filter(Boolean).join(" ") || undefined}
          className="mbi-input min-h-11 w-full rounded-2xl border border-[var(--anuime-border-strong,var(--border))] bg-[var(--anuime-surface,var(--background))] px-4 text-sm outline-none placeholder:text-muted-foreground disabled:opacity-50"
          {...props}
        />
      </div>
      {error ? (
        <p id={errorId} className="mbi-error text-xs font-medium text-destructive">
          {error}
        </p>
      ) : null}
      {hint ? (
        <p id={hintId} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
      <style>{`.mbi-input{transition:padding 360ms cubic-bezier(.34,1.56,.64,1),box-shadow 240ms}.mbi-pearl{transition:transform 420ms cubic-bezier(.34,1.56,.64,1)}.mbi-field:focus-within .mbi-pearl{transform:translateY(-50%) scale(1)}.mbi-field:focus-within .mbi-input{padding-left:1.75rem;box-shadow:0 0 0 3px color-mix(in oklab,var(--anuime-accent,var(--ring)) 30%,transparent)}.mbi[data-invalid] .mbi-input{border-color:var(--destructive)}.mbi[data-invalid] .mbi-error{animation:mbi-sparkle 700ms ease-out 1}@keyframes mbi-sparkle{0%{opacity:0;letter-spacing:.2em;filter:blur(2px)}100%{opacity:1;letter-spacing:normal;filter:none}}@media (prefers-reduced-motion:reduce){.mbi *{animation:none!important;transition:none!important}}`}</style>
    </div>
  );
}
