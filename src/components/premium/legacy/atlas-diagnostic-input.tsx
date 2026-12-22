import { useId } from "react";
import type { InputHTMLAttributes } from "react";

export type AnuimeAtlasDiagnosticInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "id"> & {
  label: string;
  hint?: string;
  error?: string;
  id?: string;
};

/** Corner brackets dock and one scan passes the field on focus; errors are reported as a diagnostic code. */
export function AnuimeAtlasDiagnosticInput({
  label,
  hint,
  error,
  id,
  className = "",
  ...props
}: AnuimeAtlasDiagnosticInputProps) {
  const generated = useId();
  const inputId = id ?? generated;
  const hintId = hint ? `${inputId}-hint` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;
  return (
    <div
      data-character="atlas"
      data-invalid={error ? "" : undefined}
      className={`adi grid gap-1.5 ${className}`}
    >
      <label
        htmlFor={inputId}
        className="flex justify-between font-mono text-[11px] tracking-[0.12em] uppercase"
      >
        <span>{label}</span>
        <span aria-hidden="true" className="adi-status text-muted-foreground">
          {error ? "FAULT" : "READY"}
        </span>
      </label>
      <div className="adi-field relative overflow-hidden rounded-[2px] border border-[var(--anuime-border-strong,var(--border))] bg-[var(--anuime-surface,var(--background))]">
        <input
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={[errorId, hintId].filter(Boolean).join(" ") || undefined}
          className="min-h-10 w-full bg-transparent px-3 font-mono text-sm outline-none placeholder:text-muted-foreground disabled:opacity-50"
          {...props}
        />
        <span
          aria-hidden="true"
          className="adi-bracket adi-tl pointer-events-none absolute top-0 left-0 size-2 border-t-2 border-l-2 border-[var(--anuime-accent,var(--ring))]"
        />
        <span
          aria-hidden="true"
          className="adi-bracket adi-tr pointer-events-none absolute top-0 right-0 size-2 border-t-2 border-r-2 border-[var(--anuime-accent,var(--ring))]"
        />
        <span
          aria-hidden="true"
          className="adi-bracket adi-bl pointer-events-none absolute bottom-0 left-0 size-2 border-b-2 border-l-2 border-[var(--anuime-accent,var(--ring))]"
        />
        <span
          aria-hidden="true"
          className="adi-bracket adi-br pointer-events-none absolute right-0 bottom-0 size-2 border-r-2 border-b-2 border-[var(--anuime-accent,var(--ring))]"
        />
        <span
          aria-hidden="true"
          className="adi-scan pointer-events-none absolute inset-y-0 -left-[15%] w-10 bg-[linear-gradient(76deg,transparent,color-mix(in_oklab,var(--anuime-accent,var(--primary))_35%,transparent),transparent)] opacity-0"
        />
      </div>
      {error ? (
        <p id={errorId} className="flex gap-2 font-mono text-xs text-destructive">
          <span aria-hidden="true">⚠ DIAG</span>
          {error}
        </p>
      ) : null}
      {hint ? (
        <p id={hintId} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
      <style>{`.adi-field{transition:border-color 180ms linear}.adi-field:focus-within{border-color:var(--anuime-accent,var(--ring))}.adi-bracket{opacity:0;transition:transform 180ms linear,opacity 180ms linear}.adi-tl{transform:translate(4px,4px)}.adi-tr{transform:translate(-4px,4px)}.adi-bl{transform:translate(4px,-4px)}.adi-br{transform:translate(-4px,-4px)}.adi-field:focus-within .adi-bracket{opacity:1;transform:none}.adi-field:focus-within .adi-scan{left:105%;opacity:1;transition:left 360ms linear}.adi[data-invalid] .adi-field{border-color:var(--destructive);background-image:repeating-linear-gradient(76deg,color-mix(in oklab,var(--destructive) 8%,transparent) 0 6px,transparent 6px 12px)}.adi[data-invalid] .adi-bracket{border-color:var(--destructive)}.adi[data-invalid] .adi-status{color:var(--destructive)}@media (prefers-reduced-motion:reduce){.adi *{transition:none!important}.adi-field:focus-within .adi-scan{opacity:0}}`}</style>
    </div>
  );
}
