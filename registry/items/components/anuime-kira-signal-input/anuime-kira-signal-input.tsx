import { useId } from "react";
import type { InputHTMLAttributes } from "react";

export type AnuimeKiraSignalInputProps = Omit<InputHTMLAttributes<HTMLInputElement>, "id"> & {
  label: string;
  hint?: string;
  /** Shows the interrupted-signal state and is announced to assistive technology. */
  error?: string;
  id?: string;
};

/** A luminous focus trace runs along the edge; errors flicker like an interrupted signal. */
export function AnuimeKiraSignalInput({
  label,
  hint,
  error,
  id,
  className = "",
  ...props
}: AnuimeKiraSignalInputProps) {
  const generated = useId();
  const inputId = id ?? generated;
  const hintId = hint ? `${inputId}-hint` : undefined;
  const errorId = error ? `${inputId}-error` : undefined;
  return (
    <div
      data-character="kira"
      data-invalid={error ? "" : undefined}
      className={`ksi grid gap-1.5 ${className}`}
    >
      <label htmlFor={inputId} className="font-mono text-[11px] tracking-[0.14em] uppercase">
        {label}
      </label>
      <div className="ksi-field relative">
        <input
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={[errorId, hintId].filter(Boolean).join(" ") || undefined}
          className="min-h-10 w-full border-0 border-b border-[var(--anuime-border-strong,var(--border))] bg-[var(--anuime-surface,transparent)] px-3 text-sm outline-none placeholder:text-muted-foreground disabled:opacity-50"
          {...props}
        />
        <span
          aria-hidden="true"
          className="ksi-trace pointer-events-none absolute right-0 bottom-0 left-0 h-0.5 origin-left scale-x-0 bg-[var(--anuime-accent,var(--ring))] shadow-[0_0_10px_var(--anuime-accent,var(--ring))]"
        />
      </div>
      {error ? (
        <p id={errorId} className="ksi-error text-xs font-medium text-destructive">
          {error}
        </p>
      ) : null}
      {hint ? (
        <p id={hintId} className="text-xs text-muted-foreground">
          {hint}
        </p>
      ) : null}
      <style>{`.ksi-trace{transition:transform 160ms cubic-bezier(.2,.9,.1,1)}.ksi-field:focus-within .ksi-trace{transform:scaleX(1)}.ksi[data-invalid] .ksi-trace{transform:scaleX(1);background:var(--destructive);box-shadow:none;background-image:repeating-linear-gradient(90deg,var(--destructive) 0 14px,transparent 14px 20px)}.ksi[data-invalid] .ksi-error{animation:ksi-flicker 420ms steps(2) 1}@keyframes ksi-flicker{0%,40%{opacity:.2}20%,60%,100%{opacity:1}}@media (prefers-reduced-motion:reduce){.ksi *{animation:none!important;transition:none!important}}`}</style>
    </div>
  );
}
