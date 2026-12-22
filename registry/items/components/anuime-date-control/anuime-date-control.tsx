"use client";

import { useId, useRef, useState, type InputHTMLAttributes } from "react";

import { AnuimeCalendar } from "@/components/ui/anuime-calendar";
import { AnuimeBox, AnuimeFormField, typeInto } from "@/lib/anuime-form-parts";
import { AnuimeIcon, useAnuimePopup } from "@/lib/anuime-parts";
import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";

export type AnuimeDateControlProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  label: string;
  hint?: string;
  error?: string;
};

const css = `
.anuime-date{position:relative}
.anuime-date__input::-webkit-calendar-picker-indicator{display:none}
.anuime-date__open{display:grid;width:46px;height:46px;flex:none;place-items:center;border:0;border-radius:var(--part-r);padding:0;background:none;color:var(--part-mute);cursor:pointer}
.anuime-date__open:is(:hover,[aria-expanded="true"]):not(:disabled){color:var(--part-ink)}
.anuime-part .anuime-date__open:focus-visible{outline-offset:-5px}
.anuime-date__open:disabled{cursor:not-allowed}
.anuime-date__sheet{position:absolute;z-index:40;top:calc(100% + 8px);right:0;left:0;border-radius:var(--part-r-sheet);padding:6px;background:var(--part-sheet);box-shadow:var(--part-edge),var(--part-lift)}
`;

/** The browser's date field, which takes typing in the visitor's own format, with a calendar to pick from. */
export function AnuimeDateControl({
  character = anuimeCharacter("kira"),
  recipe,
  label,
  hint,
  error,
  id,
  className = "",
  value,
  defaultValue = "",
  min,
  max,
  disabled,
  onChange,
  ...props
}: AnuimeDateControlProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const noteId = `${inputId}-note`;
  const inputRef = useRef<HTMLInputElement>(null);
  const [kept, setKept] = useState(String(defaultValue));
  const { open, setOpen, close, rootRef, triggerRef } = useAnuimePopup<
    HTMLDivElement,
    HTMLButtonElement
  >();
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "date-control");
  const day = value === undefined ? kept : String(value);
  return (
    <AnuimeFormField
      recipe={resolved}
      name="date-control"
      css={css}
      label={label}
      htmlFor={inputId}
      hint={hint}
      error={error}
      noteId={noteId}
    >
      <div
        ref={rootRef}
        className="anuime-date"
        onBlur={(event) => {
          if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget)) {
            setOpen(false);
          }
        }}
      >
        <AnuimeBox recipe={resolved} error={Boolean(error)} open={open}>
          <input
            ref={inputRef}
            id={inputId}
            type="date"
            min={min}
            max={max}
            disabled={disabled}
            aria-invalid={error ? true : undefined}
            aria-describedby={hint || error ? noteId : undefined}
            className={`anuime-box__input anuime-date__input ${className}`}
            value={day}
            onChange={(event) => {
              setKept(event.target.value);
              onChange?.(event);
            }}
            {...props}
          />
          <button
            ref={triggerRef}
            type="button"
            aria-label={`Open the calendar for ${label}`}
            aria-haspopup="dialog"
            aria-expanded={open}
            disabled={disabled}
            className="anuime-date__open"
            onClick={() => setOpen(!open)}
          >
            <AnuimeIcon name="calendar" />
          </button>
        </AnuimeBox>
        {open ? (
          <div role="dialog" aria-label={`${label}: calendar`} className="anuime-date__sheet">
            <AnuimeCalendar
              bare
              focusOnOpen
              recipe={resolved}
              label={label}
              value={day}
              min={min === undefined ? undefined : String(min)}
              max={max === undefined ? undefined : String(max)}
              onValueChange={(picked) => {
                if (inputRef.current) typeInto(inputRef.current, picked);
                close();
              }}
            />
          </div>
        ) : null}
      </div>
    </AnuimeFormField>
  );
}
