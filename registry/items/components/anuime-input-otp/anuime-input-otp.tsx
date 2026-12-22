"use client";

import { useId, useState, type CSSProperties, type InputHTMLAttributes } from "react";

import { AnuimeFormField } from "@/lib/anuime-form-parts";
import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";

export type AnuimeInputOtpProps = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "inputMode" | "pattern" | "maxLength"
> & {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  label?: string;
  length?: number;
  /** Replaces the count of digits still to go. */
  hint?: string;
  error?: string;
  /** Called once, when the last digit goes in. */
  onComplete?: (code: string) => void;
};

const css = `
.anuime-otp{position:relative;display:grid;grid-template-columns:repeat(var(--count),minmax(0,1fr));gap:8px}
.anuime-otp[data-character="atlas"]{gap:4px}
.anuime-otp__input{position:absolute;z-index:1;inset:0;width:100%;height:100%;border:0;background:none;color:transparent;caret-color:transparent;font-size:16px;opacity:0;cursor:text}
.anuime-otp__input:disabled{cursor:not-allowed}
.anuime-otp:has(:disabled){opacity:.5}
.anuime-otp__cell{display:grid;height:56px;place-items:center;border-radius:7px;background:var(--part-well);color:var(--foreground);font-size:24px;font-weight:600}
.anuime-otp__cell[data-character="kira"]{box-shadow:inset 0 0 0 1.5px var(--input)}
.anuime-otp__cell[data-character="kira"]:empty::before{content:"";width:2px;height:20px;background:var(--part-mute);transform:skewX(-17deg)}
.anuime-otp__cell[data-character="mochi"]{width:min(100%,58px);height:auto;aspect-ratio:1;justify-self:center;border-radius:50%;background:var(--card);box-shadow:inset 0 4px 9px color-mix(in oklab,var(--foreground) 16%,transparent),inset 0 0 0 1.5px var(--input);font-weight:700}
.anuime-otp__cell[data-character="mochi"][data-filled="true"]{border-radius:50%;background:radial-gradient(circle at 33% 27%,white 0 9%,transparent 24%),radial-gradient(circle at 38% 32%,white,color-mix(in oklab,var(--accent) 50%,white) 45%,var(--accent));box-shadow:0 5px 10px color-mix(in oklab,var(--anuime-accent,var(--accent)) 24%,transparent);color:var(--accent-foreground)}
.anuime-otp__cell[data-character="atlas"]{height:58px;border-radius:0;background:var(--muted);box-shadow:inset 0 -3px var(--input);font-family:var(--anuime-heading-font,inherit);font-size:28px;font-weight:700}
.anuime-otp__cell[data-character="atlas"][data-filled="true"]{box-shadow:inset 0 -3px var(--ring)}
.anuime-otp[data-error="true"] .anuime-otp__cell{box-shadow:inset 0 0 0 2px var(--part-bad)}
.anuime-otp__input:focus~.anuime-otp__cell[data-next="true"]{outline:2.5px solid var(--ring);outline-offset:1px}
`;

const left = {
  kira: (count: number) => `${count} to go.`,
  mochi: (count: number) => `${count} more!`,
  atlas: (count: number) => `${count} ${count === 1 ? "digit" : "digits"} to go.`,
};
const complete = { kira: "Complete.", mochi: "That's all of them!", atlas: "All in." };

/** One field drawn as separate cells, so pasting and code autofill work. */
export function AnuimeInputOtp({
  character = anuimeCharacter("kira"),
  recipe,
  label = "Verification code",
  length = 6,
  hint,
  error,
  id,
  className = "",
  value,
  defaultValue = "",
  onChange,
  onComplete,
  ...props
}: AnuimeInputOtpProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const noteId = `${inputId}-note`;
  const [kept, setKept] = useState(String(defaultValue));
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "input-otp");
  const system = resolved.structureSystem;
  const code = value === undefined ? kept : String(value);
  const remaining = length - code.length;
  return (
    <AnuimeFormField
      recipe={resolved}
      name="input-otp"
      css={css}
      label={label}
      htmlFor={inputId}
      hint={hint ?? (remaining > 0 ? left[system](remaining) : complete[system])}
      error={error}
      noteId={noteId}
      live
    >
      <span
        className="anuime-otp"
        data-character={system}
        data-error={Boolean(error) || undefined}
        style={{ "--count": length } as CSSProperties}
      >
        <input
          id={inputId}
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern={`[0-9]{${length}}`}
          aria-invalid={error ? true : undefined}
          aria-describedby={noteId}
          className={`anuime-otp__input ${className}`}
          value={code}
          onChange={(event) => {
            // Pasted codes often arrive as "123 456" or "123-456".
            const digits = event.target.value.replace(/\D/gu, "").slice(0, length);
            event.target.value = digits;
            setKept(digits);
            onChange?.(event);
            if (digits.length === length && digits !== code) onComplete?.(digits);
          }}
          {...props}
        />
        {Array.from({ length }, (_, index) => (
          <span
            key={index}
            aria-hidden="true"
            data-character={system}
            data-filled={index < code.length || undefined}
            data-next={index === Math.min(code.length, length - 1) || undefined}
            className="anuime-otp__cell"
          >
            {code[index]}
          </span>
        ))}
      </span>
    </AnuimeFormField>
  );
}
