import { useId } from "react";
import type { InputHTMLAttributes } from "react";

export type AnuimeAtlasDiagnosticInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "id"> & {
  label: string;
  hint?: string;
  error?: string;
  id?: string;
};

/** A scanning indicator sweeps the field on focus; errors are reported as a diagnostic code. */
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
          className="adi-scan pointer-events-none absolute inset-y-0 w-10 bg-[linear-gradient(90deg,transparent,color-mix(in_oklab,var(--anuime-accent,var(--primary))_35%,transparent),transparent)] opacity-0"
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
      <style>{`.adi-field:focus-within{border-color:var(--anuime-accent,var(--ring));box-shadow:0 0 0 1px var(--anuime-accent,var(--ring))}.adi-field:focus-within .adi-scan{animation:adi-scan 1.4s cubic-bezier(.6,0,.2,1) infinite}.adi[data-invalid] .adi-field{border-color:var(--destructive);background-image:repeating-linear-gradient(135deg,color-mix(in oklab,var(--destructive) 8%,transparent) 0 6px,transparent 6px 12px)}.adi[data-invalid] .adi-status{color:var(--destructive)}@keyframes adi-scan{0%{left:-15%;opacity:1}100%{left:105%;opacity:1}}@media (prefers-reduced-motion:reduce){.adi *{animation:none!important}}`}</style>
    </div>
  );
}
