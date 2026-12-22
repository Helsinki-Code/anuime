"use client";

import { useId, useState, type InputHTMLAttributes, type ReactNode } from "react";

import { AnuimeEye, AnuimeNote, useAnuimeValue } from "@/lib/anuime-form-parts";
import { AnuimeSpecialStyle, anuimeOwn } from "@/lib/anuime-special-parts";

export type AnuimeClosedEyeFieldProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "value" | "defaultValue" | "onChange"
> & {
  label?: ReactNode;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  hint?: ReactNode;
  error?: ReactNode;
  /** What is hidden, for the button's name: "Show passphrase". */
  secretName?: string;
};

const css = `
.anuime-closed-eye-field{display:grid;width:100%;max-width:440px;gap:8px;color:var(--foreground)}
.anuime-closed-eye-field__label{padding-left:2px;color:var(--part-mute);font-size:15px}
.anuime-closed-eye-field__box{position:relative;height:72px}
.anuime-closed-eye-field__box:has(:disabled){opacity:.5}
.anuime-closed-eye-field__box[data-character="kira"]{border:2px solid transparent;border-radius:8px;background:linear-gradient(var(--card),var(--card)) padding-box,linear-gradient(170deg,var(--input),var(--input)) border-box}
.anuime-closed-eye-field__box[data-character="kira"]:focus-within{background:linear-gradient(var(--card),var(--card)) padding-box,linear-gradient(var(--ring),var(--ring)) border-box}
.anuime-closed-eye-field__box[data-character="kira"][data-error="true"]{background:linear-gradient(var(--card),var(--card)) padding-box,linear-gradient(var(--part-bad),var(--part-bad)) border-box}
.anuime-closed-eye-field__input{position:absolute;inset:0;width:100%;height:100%;border:0;border-radius:inherit;padding:0 80px 0 22px;background:none;color:inherit;font:inherit;font-size:21px;outline:0}
.anuime-part .anuime-closed-eye-field__input:focus-visible{outline:0}
.anuime-closed-eye-field__input[data-shut="true"]{color:transparent;caret-color:transparent}
.anuime-closed-eye-field__input[data-shut="true"]::selection{background:none}
.anuime-closed-eye-field__marks{position:absolute;inset:0 80px 0 26px;display:flex;align-items:center;gap:9px;overflow:hidden;padding-left:4px;pointer-events:none}
.anuime-closed-eye-field[data-character="kira"] .anuime-closed-eye-field__marks>i{width:3px;height:24px;flex:none;border-radius:3px;background:var(--foreground);transform:skewX(-17deg)}
.anuime-closed-eye-field[data-character="kira"] .anuime-closed-eye-field__marks>b{display:none;width:2px;height:28px;flex:none;background:var(--accent)}
.anuime-closed-eye-field__box:focus-within .anuime-closed-eye-field__marks>b{display:block}
.anuime-closed-eye-field__see{position:absolute;top:6px;right:6px;display:grid;width:56px;height:56px;place-items:center;border:0;border-radius:var(--part-round);background:var(--foreground);color:var(--background);cursor:pointer}
.anuime-closed-eye-field[data-character="kira"] .anuime-closed-eye-field__see circle{fill:var(--accent)}
.anuime-closed-eye-field__see:disabled{cursor:not-allowed}
`;

/** Kira's password field. Each letter is one slash, and the crest opens its eye when you look. */
export function AnuimeClosedEyeField({
  label = "Passphrase",
  value,
  defaultValue = "",
  onValueChange,
  hint,
  error,
  secretName = "passphrase",
  id,
  disabled,
  className = "",
  ...props
}: AnuimeClosedEyeFieldProps) {
  const made = useId();
  const field = id ?? made;
  const [typed, setTyped] = useAnuimeValue(value, defaultValue, onValueChange);
  const [open, setOpen] = useState(false);
  return (
    <>
      <AnuimeSpecialStyle name="closed-eye-field" css={css} />
      <div
        {...anuimeOwn("kira")}
        data-anuime-component="closed-eye-field"
        className={`anuime-part anuime-closed-eye-field ${className}`}
      >
        <label htmlFor={field} className="anuime-closed-eye-field__label">
          {label}
        </label>
        <div
          data-character="kira"
          data-error={Boolean(error) || undefined}
          className="anuime-closed-eye-field__box"
        >
          <input
            autoComplete="current-password"
            spellCheck={false}
            {...props}
            id={field}
            type={open ? "text" : "password"}
            value={typed}
            disabled={disabled}
            data-shut={!open || undefined}
            aria-invalid={Boolean(error) || undefined}
            aria-describedby={`${field}-note`}
            onChange={(event) => setTyped(event.target.value)}
            className="anuime-closed-eye-field__input"
          />
          {open ? null : (
            <span aria-hidden="true" className="anuime-closed-eye-field__marks">
              {Array.from(typed, (_, mark) => (
                <i key={mark} />
              ))}
              <b />
            </span>
          )}
          <button
            type="button"
            disabled={disabled}
            aria-label={`${open ? "Hide" : "Show"} ${secretName}`}
            onClick={() => setOpen(!open)}
            className="anuime-closed-eye-field__see"
          >
            <AnuimeEye open={open} size={34} />
          </button>
        </div>
        <AnuimeNote id={`${field}-note`} hint={hint} error={error} live />
      </div>
    </>
  );
}
