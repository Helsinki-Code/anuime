"use client";

import { useId, useRef, useState, type InputHTMLAttributes } from "react";

import { AnuimeBox, AnuimeFormField, AnuimePearl, typeInto } from "@/lib/anuime-form-parts";
import { AnuimeIcon, useAnuimePopup } from "@/lib/anuime-parts";
import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";

export type AnuimeComboboxOption = { value: string; label: string };
export type AnuimeComboboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, "list"> & {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  label: string;
  options: AnuimeComboboxOption[];
  hint?: string;
  error?: string;
  /** Shown in the list when nothing matches. */
  emptyLabel?: string;
  /** Called with the option when one is chosen from the list. */
  onOptionSelect?: (option: AnuimeComboboxOption) => void;
};

const css = `
.anuime-combobox{position:relative}
`;

const emptyLabels = {
  kira: "Nothing. Silence.",
  mochi: "Hmm, not one of mine.",
  atlas: "Not in the bin. Not yet.",
} as const;

/** A text field that offers matching options. Choosing one puts its label in the field. */
export function AnuimeCombobox({
  character = anuimeCharacter("kira"),
  recipe,
  label,
  options,
  hint,
  error,
  emptyLabel,
  onOptionSelect,
  id,
  className = "",
  value,
  defaultValue = "",
  onChange,
  onKeyDown,
  ...props
}: AnuimeComboboxProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const listId = `${inputId}-options`;
  const noteId = `${inputId}-note`;
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "combobox");
  const system = resolved.structureSystem;
  const { open, setOpen, rootRef, triggerRef } = useAnuimePopup<HTMLDivElement, HTMLInputElement>();
  const [kept, setKept] = useState(String(defaultValue));
  const [active, setActive] = useState(0);
  const picking = useRef(false);
  const text = value === undefined ? kept : String(value);
  const query = text.trim().toLowerCase();
  // Once the field holds a whole option, offer the full list again rather than that one row.
  const settled = options.some((option) => option.label.toLowerCase() === query);
  const matches = settled
    ? options
    : options.filter((option) => option.label.toLowerCase().includes(query));
  const highlighted = Math.min(active, matches.length - 1);

  function choose(option: AnuimeComboboxOption) {
    const input = triggerRef.current;
    if (!input) return;
    picking.current = true;
    typeInto(input, option.label);
    picking.current = false;
    input.focus();
    setOpen(false);
    onOptionSelect?.(option);
  }

  return (
    <AnuimeFormField
      recipe={resolved}
      name="combobox"
      css={css}
      label={label}
      htmlFor={inputId}
      hint={hint}
      error={error}
      noteId={noteId}
    >
      <div ref={rootRef} className="anuime-combobox">
        <AnuimeBox recipe={resolved} error={Boolean(error)} open={open}>
          <AnuimeIcon name="search" />
          <input
            ref={triggerRef}
            id={inputId}
            role="combobox"
            autoComplete="off"
            aria-autocomplete="list"
            aria-expanded={open}
            aria-controls={open ? listId : undefined}
            aria-activedescendant={
              open && highlighted >= 0 ? `${listId}-${highlighted}` : undefined
            }
            aria-invalid={error ? true : undefined}
            aria-describedby={hint || error ? noteId : undefined}
            className={`anuime-box__input ${className}`}
            value={text}
            onChange={(event) => {
              setKept(event.target.value);
              onChange?.(event);
              if (picking.current) return;
              setActive(0);
              setOpen(true);
            }}
            onClick={() => setOpen(true)}
            onBlur={(event) => {
              if (!rootRef.current?.contains(event.relatedTarget)) setOpen(false);
            }}
            onKeyDown={(event) => {
              onKeyDown?.(event);
              if (event.defaultPrevented) return;
              if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                event.preventDefault();
                const step = event.key === "ArrowDown" ? 1 : -1;
                if (!open) setActive(step === 1 ? 0 : matches.length - 1);
                else if (matches.length) {
                  setActive((highlighted + step + matches.length) % matches.length);
                }
                setOpen(true);
              } else if (event.key === "Enter" && open && matches[highlighted]) {
                event.preventDefault();
                choose(matches[highlighted]);
              }
            }}
            {...props}
          />
        </AnuimeBox>
        {open ? (
          <div
            id={listId}
            role="listbox"
            tabIndex={-1}
            aria-label={label}
            className="anuime-list"
            data-character={system}
          >
            {matches.map((option, index) => (
              <div
                key={option.value}
                id={`${listId}-${index}`}
                role="option"
                tabIndex={-1}
                aria-selected={index === highlighted}
                data-character={system}
                className="anuime-list__row"
                // Keep the keyboard in the text field while the mouse picks.
                onPointerDown={(event) => event.preventDefault()}
                onPointerMove={() => setActive(index)}
                onClick={() => choose(option)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") choose(option);
                }}
              >
                {system === "mochi" ? <AnuimePearl size={14} lit={index === highlighted} /> : null}
                {option.label}
              </div>
            ))}
            {matches.length === 0 ? (
              <div className="anuime-list__none">{emptyLabel ?? emptyLabels[system]}</div>
            ) : null}
          </div>
        ) : null}
      </div>
    </AnuimeFormField>
  );
}
