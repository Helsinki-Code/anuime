"use client";

import { useId, type SelectHTMLAttributes } from "react";

import { AnuimeBox, AnuimeFormField } from "@/lib/anuime-form-parts";
import { AnuimeIcon } from "@/lib/anuime-parts";
import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";

export type AnuimeSelectOption = { value: string; label: string };
export type AnuimeSelectProps = SelectHTMLAttributes<HTMLSelectElement> & {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  label: string;
  options: AnuimeSelectOption[];
  hint?: string;
  error?: string;
};

const css = `
.anuime-select__input{align-items:center;padding-right:46px;appearance:none;text-overflow:ellipsis;cursor:pointer}
.anuime-select__input option{background:var(--popover);color:var(--popover-foreground)}
.anuime-box>.anuime-select__arrow{position:absolute;right:15px;color:var(--part-mute);pointer-events:none;transition:transform var(--part-time) var(--part-settle)}
.anuime-box:has(select:open)>.anuime-select__arrow{transform:scaleY(-1)}
@supports (appearance:base-select){.anuime-select__input,.anuime-select__input::picker(select){appearance:base-select}}
.anuime-select__input::picker-icon{display:none}
.anuime-select__input::picker(select){margin:8px 0;border:0;padding:6px;border-radius:var(--part-r-sheet);background:var(--part-sheet);color:var(--foreground);box-shadow:var(--part-edge),var(--part-lift)}
.anuime-select__input option{min-height:44px;align-items:center;gap:12px;border-radius:var(--part-r-row);padding:4px 14px;font-size:15px;cursor:pointer}
.anuime-select__input option:is(:hover,:focus-visible){background:var(--part-hover);color:var(--part-hover-ink);outline:0}
.anuime-select__input option::checkmark{order:1;margin-left:auto;color:var(--part-ink)}
.anuime-select__input option:is(:hover,:focus-visible)::checkmark{color:currentColor}
.anuime-select__input[data-character="mochi"] option::before{content:"";width:14px;height:14px;flex:none;border-radius:50%;background:color-mix(in oklab,var(--foreground) 18%,transparent)}
.anuime-select__input[data-character="mochi"] option:checked::before{border-radius:50%;background:radial-gradient(circle at 36% 30%,white,var(--accent) 60%)}
.anuime-select__input[data-character="mochi"] option::checkmark{display:none}
.anuime-select__input[data-character="mochi"] option{font-weight:500}
.anuime-select__input[data-character="atlas"]{font-weight:600}
.anuime-select__input[data-character="atlas"] option{margin-block:2px;background:var(--card);font-weight:600}
.anuime-select__input[data-character="atlas"] option:is(:hover,:focus-visible){background:var(--part-hover)}
`;

/**
 * The browser's own select, so keyboards, phones and forms work as they always do. Browsers that
 * can style the open list show the character's sheet. The others show their system list.
 */
export function AnuimeSelect({
  character = anuimeCharacter("kira"),
  recipe,
  label,
  options,
  hint,
  error,
  id,
  className = "",
  ...props
}: AnuimeSelectProps) {
  const generatedId = useId();
  const selectId = id ?? generatedId;
  const noteId = `${selectId}-note`;
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "select");
  return (
    <AnuimeFormField
      recipe={resolved}
      name="select"
      css={css}
      label={label}
      htmlFor={selectId}
      hint={hint}
      error={error}
      noteId={noteId}
    >
      <AnuimeBox recipe={resolved} error={Boolean(error)}>
        <select
          id={selectId}
          aria-invalid={error ? true : undefined}
          aria-describedby={hint || error ? noteId : undefined}
          data-character={resolved.structureSystem}
          className={`anuime-box__input anuime-select__input ${className}`}
          {...props}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <AnuimeIcon name="down" className="anuime-select__arrow" />
      </AnuimeBox>
    </AnuimeFormField>
  );
}
