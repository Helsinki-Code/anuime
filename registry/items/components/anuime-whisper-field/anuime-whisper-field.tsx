"use client";

import { useId, useState, type InputHTMLAttributes, type ReactNode } from "react";

import { AnuimeMoon, AnuimeNote, AnuimePearl, useAnuimeValue } from "@/lib/anuime-form-parts";
import { AnuimeSpecialStyle, anuimeOwn } from "@/lib/anuime-special-parts";

export type AnuimeWhisperFieldProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "value" | "defaultValue" | "onChange"
> & {
  label?: ReactNode;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  hint?: ReactNode;
  error?: ReactNode;
  /** What is hidden, for the button's name: "Show secret word". */
  secretName?: string;
};

const tones = ["pink", "lavender", "cream"] as const;

const css = `
.anuime-whisper-field{display:grid;width:100%;max-width:360px;gap:9px;color:var(--foreground)}
.anuime-whisper-field__label{padding-left:6px;font-weight:700}
.anuime-whisper-field__box{position:relative;height:66px}
.anuime-whisper-field__box:has(:disabled){opacity:.5}
.anuime-whisper-field__box[data-character="mochi"]{border-radius:99px;background:var(--card);box-shadow:inset 0 3px 8px color-mix(in oklab,var(--foreground) 12%,transparent),inset 0 0 0 1.5px var(--input);transition:box-shadow .25s ease-out}
.anuime-whisper-field__box[data-character="mochi"]:focus-within{box-shadow:inset 0 0 0 3px var(--ring),0 0 0 6px color-mix(in oklab,var(--accent) 34%,transparent)}
.anuime-whisper-field__box[data-character="mochi"][data-error="true"]{box-shadow:inset 0 0 0 3px var(--part-bad)}
.anuime-whisper-field__input{position:absolute;inset:0;width:100%;height:100%;border:0;border-radius:inherit;padding:0 74px 0 22px;background:none;color:inherit;font:inherit;font-size:18px;outline:0}
.anuime-part .anuime-whisper-field__input:focus-visible{outline:0}
.anuime-whisper-field__input[data-shut="true"]{color:transparent;caret-color:transparent}
.anuime-whisper-field__input[data-shut="true"]::selection{background:none}
.anuime-whisper-field__beads{position:absolute;inset:0 74px 0 22px;display:flex;align-items:center;gap:3px;overflow:hidden;pointer-events:none}
.anuime-whisper-field__beads>b{display:none;width:3px;height:24px;margin-left:3px;border-radius:9px;background:var(--ring)}
.anuime-whisper-field__box:focus-within .anuime-whisper-field__beads>b{display:block}
.anuime-whisper-field[data-character="mochi"] .anuime-whisper-field__see{position:absolute;top:7px;right:7px;display:grid;width:52px;height:52px;place-items:center;border:0;border-radius:50%;background:var(--secondary);cursor:pointer;transition:transform .32s var(--part-ease)}
.anuime-whisper-field[data-character="mochi"] .anuime-whisper-field__see:hover:not(:disabled){transform:scale(1.06)}
`;

/** Mochi's password field. Each letter becomes a pearl, and the moon fills when you ask to see it. */
export function AnuimeWhisperField({
  label = "Your secret word",
  value,
  defaultValue = "",
  onValueChange,
  hint,
  error,
  secretName = "secret word",
  id,
  disabled,
  className = "",
  ...props
}: AnuimeWhisperFieldProps) {
  const made = useId();
  const field = id ?? made;
  const [typed, setTyped] = useAnuimeValue(value, defaultValue, onValueChange);
  const [open, setOpen] = useState(false);
  return (
    <>
      <AnuimeSpecialStyle name="whisper-field" css={css} />
      <div
        {...anuimeOwn("mochi")}
        data-anuime-component="whisper-field"
        className={`anuime-part anuime-whisper-field ${className}`}
      >
        <label htmlFor={field} className="anuime-whisper-field__label">
          {label}
        </label>
        <div
          data-character="mochi"
          data-error={Boolean(error) || undefined}
          className="anuime-whisper-field__box"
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
            className="anuime-whisper-field__input"
          />
          {open ? null : (
            <span aria-hidden="true" className="anuime-whisper-field__beads">
              {Array.from(typed, (_, bead) => (
                <AnuimePearl key={bead} size={17} tone={tones[bead % 3]} />
              ))}
              <b />
            </span>
          )}
          <button
            type="button"
            disabled={disabled}
            aria-label={`${open ? "Hide" : "Show"} ${secretName}`}
            onClick={() => setOpen(!open)}
            className="anuime-whisper-field__see"
          >
            <AnuimeMoon phase={open ? 0.5 : 0.12} size={34} />
          </button>
        </div>
        <AnuimeNote id={`${field}-note`} hint={hint} error={error} live />
      </div>
    </>
  );
}
