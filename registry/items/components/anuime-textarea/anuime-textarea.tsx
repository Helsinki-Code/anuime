"use client";

import { useId, useState, type CSSProperties, type TextareaHTMLAttributes } from "react";

import { AnuimeBox, AnuimeFormField, AnuimePearl } from "@/lib/anuime-form-parts";
import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";

export type AnuimeTextareaProps = TextareaHTMLAttributes<HTMLTextAreaElement> & {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  label: string;
  hint?: string;
  error?: string;
};

const css = `
.anuime-textarea__input{display:block;min-height:112px;padding-block:12px;line-height:1.5;resize:vertical}
.anuime-textarea__room{display:flex;align-items:center;gap:12px;color:var(--part-mute);font-size:14px}
.anuime-textarea__line{flex:1;height:3px;background:linear-gradient(to right,var(--part-ink) var(--used),var(--border) var(--used))}
.anuime-textarea__room[data-character="mochi"]{justify-content:space-between;padding-inline:6px}
.anuime-textarea__pearls{display:flex;gap:4px}
.anuime-textarea__line[data-character="atlas"]{height:9px;background:linear-gradient(to right,var(--part-ink) var(--used),var(--input) var(--used));mask:repeating-linear-gradient(to right,black 0 2px,transparent 2px 5%)}
`;

export function AnuimeTextarea({
  character = anuimeCharacter("kira"),
  recipe,
  label,
  hint,
  error,
  id,
  className = "",
  maxLength,
  value,
  defaultValue,
  onChange,
  ...props
}: AnuimeTextareaProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const noteId = `${inputId}-note`;
  const roomId = `${inputId}-room`;
  const [typed, setTyped] = useState(String(defaultValue ?? "").length);
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "textarea");
  const system = resolved.structureSystem;
  const length = value === undefined ? typed : String(value).length;
  const used = maxLength ? Math.min(1, length / maxLength) : 0;
  const describedBy = [hint || error ? noteId : "", maxLength ? roomId : ""].join(" ").trim();
  return (
    <AnuimeFormField
      recipe={resolved}
      name="textarea"
      css={css}
      label={label}
      htmlFor={inputId}
      hint={hint}
      error={error}
      noteId={noteId}
    >
      <AnuimeBox recipe={resolved} error={Boolean(error)}>
        <textarea
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy || undefined}
          className={`anuime-box__input anuime-textarea__input ${className}`}
          maxLength={maxLength}
          value={value}
          defaultValue={defaultValue}
          onChange={(event) => {
            setTyped(event.target.value.length);
            onChange?.(event);
          }}
          {...props}
        />
      </AnuimeBox>
      {maxLength ? (
        <span className="anuime-textarea__room" data-character={system}>
          {system === "mochi" ? (
            <span className="anuime-textarea__pearls" aria-hidden="true">
              {Array.from({ length: 10 }, (_, index) => (
                <AnuimePearl key={index} size={12} lit={index < Math.round(used * 10)} />
              ))}
            </span>
          ) : (
            <span
              aria-hidden="true"
              className="anuime-textarea__line"
              data-character={system}
              style={{ "--used": `${used * 100}%` } as CSSProperties}
            />
          )}
          <span id={roomId}>{maxLength - length} left</span>
        </span>
      ) : null}
    </AnuimeFormField>
  );
}
