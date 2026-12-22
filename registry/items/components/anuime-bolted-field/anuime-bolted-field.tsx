"use client";

import { useId, useState, type InputHTMLAttributes, type ReactNode } from "react";

import { AnuimeBolt, AnuimeNote, useAnuimeValue } from "@/lib/anuime-form-parts";
import { AnuimeSpecialStyle, anuimeOwn } from "@/lib/anuime-special-parts";

export type AnuimeBoltedFieldProps = Omit<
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
.anuime-bolted-field{display:grid;width:100%;max-width:440px;gap:8px;color:var(--foreground)}
.anuime-bolted-field__label{font-weight:600}
.anuime-bolted-field__box{position:relative;height:58px}
.anuime-bolted-field__box:has(:disabled){opacity:.5}
.anuime-bolted-field__box[data-character="atlas"]{background:var(--muted);box-shadow:inset 0 -3px var(--input);transition:box-shadow .2s linear}
.anuime-bolted-field__box[data-character="atlas"]:focus-within{box-shadow:inset 0 -3px var(--ring),0 0 0 2px var(--ring)}
.anuime-bolted-field__box[data-character="atlas"][data-error="true"]{box-shadow:inset 0 -3px var(--part-bad)}
.anuime-bolted-field__input{position:absolute;inset:0;width:100%;height:100%;border:0;padding:0 64px 0 15px;background:none;color:inherit;font:inherit;font-size:19px;outline:0}
.anuime-part .anuime-bolted-field__input:focus-visible{outline:0}
.anuime-bolted-field__input[data-shut="true"]{color:transparent;caret-color:transparent}
.anuime-bolted-field__input[data-shut="true"]::selection{background:none}
.anuime-bolted-field__bolts{position:absolute;inset:0 64px 0 15px;display:flex;align-items:center;gap:4px;overflow:hidden;pointer-events:none}
.anuime-bolted-field__bolts>b{display:none;width:2px;height:26px;margin-left:2px;background:var(--ring)}
.anuime-bolted-field__box:focus-within .anuime-bolted-field__bolts>b{display:block}
.anuime-bolted-field__see{position:absolute;inset:0 0 0 auto;display:grid;width:56px;place-items:center;border:0;background:none;color:var(--part-mute);cursor:pointer}
.anuime-bolted-field__see:hover:not(:disabled){color:var(--foreground)}
.anuime-bolted-field__see>svg{width:27px;overflow:visible}
.anuime-bolted-field__shackle{fill:none;stroke:currentColor;stroke-width:2.4}
.anuime-bolted-field[data-character="atlas"] .anuime-bolted-field__shackle{transition:transform .3s var(--part-settle)}
.anuime-bolted-field__see[data-open="true"] .anuime-bolted-field__shackle{transform:translateY(-4px)}
`;

/** Atlas's password field. Each letter is a bolt turned home, and the padlock lifts when you look. */
export function AnuimeBoltedField({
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
}: AnuimeBoltedFieldProps) {
  const made = useId();
  const field = id ?? made;
  const [typed, setTyped] = useAnuimeValue(value, defaultValue, onValueChange);
  const [open, setOpen] = useState(false);
  return (
    <>
      <AnuimeSpecialStyle name="bolted-field" css={css} />
      <div
        {...anuimeOwn("atlas")}
        data-anuime-component="bolted-field"
        className={`anuime-part anuime-bolted-field ${className}`}
      >
        <label htmlFor={field} className="anuime-bolted-field__label">
          {label}
        </label>
        <div
          data-character="atlas"
          data-error={Boolean(error) || undefined}
          className="anuime-bolted-field__box"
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
            className="anuime-bolted-field__input"
          />
          {open ? null : (
            <span aria-hidden="true" className="anuime-bolted-field__bolts">
              {Array.from(typed, (_, bolt) => (
                <AnuimeBolt key={bolt} seated size={18} />
              ))}
              <b />
            </span>
          )}
          <button
            type="button"
            disabled={disabled}
            data-open={open || undefined}
            aria-label={`${open ? "Hide" : "Show"} ${secretName}`}
            onClick={() => setOpen(!open)}
            className="anuime-bolted-field__see"
          >
            <svg aria-hidden="true" viewBox="0 0 24 24">
              <path className="anuime-bolted-field__shackle" d="M7 11V8a5 5 0 0 1 10 0v3" />
              <path d="M5 11H19V20H5Z" fill="currentColor" />
            </svg>
          </button>
        </div>
        <AnuimeNote id={`${field}-note`} hint={hint} error={error} live />
      </div>
    </>
  );
}
