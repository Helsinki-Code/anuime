"use client";

import { useId, type InputHTMLAttributes, type ReactNode } from "react";

import { AnuimeBox, AnuimeFormField } from "@/lib/anuime-form-parts";
import { AnuimeIcon } from "@/lib/anuime-parts";
import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";

export type AnuimeInputGroupProps = InputHTMLAttributes<HTMLInputElement> & {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  label?: string;
  /** Sits before the text, such as an icon or a currency sign. It is decoration. */
  leading?: ReactNode;
  /** Sits after the text, such as a unit or a button. */
  trailing?: ReactNode;
};

const css = `
.anuime-box__side{display:flex;flex:none;align-items:center;color:var(--part-mute);font-size:15px}
.anuime-box__side:first-child{padding-inline-start:16px}
.anuime-box__side:first-child+.anuime-box__input{padding-inline-start:10px}
.anuime-box__side:last-child{padding-inline-end:6px}
.anuime-box__unit{padding-inline-end:10px}
.anuime-box[data-character="mochi"] .anuime-box__side:first-child{padding-inline-start:20px}
.anuime-box[data-character="atlas"] .anuime-box__side:first-child{align-self:stretch;padding-inline:14px;background:var(--input);color:var(--background);font-weight:600}
.anuime-box[data-character="atlas"] .anuime-box__side:first-child+.anuime-box__input{padding-inline-start:14px}
`;

/** A text box with something fixed at one or both ends. */
export function AnuimeInputGroup({
  character = anuimeCharacter("kira"),
  recipe,
  label = "Search",
  leading = <AnuimeIcon name="search" />,
  trailing,
  id,
  className = "",
  ...props
}: AnuimeInputGroupProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "input-group");
  return (
    <AnuimeFormField
      recipe={resolved}
      name="input-group"
      css={css}
      label={label}
      htmlFor={inputId}
      noteId={`${inputId}-note`}
    >
      <AnuimeBox recipe={resolved} error={props["aria-invalid"] === true}>
        {leading ? (
          <span aria-hidden="true" className="anuime-box__side">
            {leading}
          </span>
        ) : null}
        <input id={inputId} className={`anuime-box__input ${className}`} {...props} />
        {trailing ? (
          <span className="anuime-box__side">
            {typeof trailing === "string" ? (
              <span className="anuime-box__unit">{trailing}</span>
            ) : (
              trailing
            )}
          </span>
        ) : null}
      </AnuimeBox>
    </AnuimeFormField>
  );
}
