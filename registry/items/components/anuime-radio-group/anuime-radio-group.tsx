"use client";

import { useId, type HTMLAttributes } from "react";

import { AnuimeEye, AnuimeFormStyle, AnuimeMoon, useAnuimeValue } from "@/lib/anuime-form-parts";
import { anuimePart } from "@/lib/anuime-parts";
import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";

export type AnuimeRadioOption = {
  value: string;
  label: string;
  description?: string;
  disabled?: boolean;
};
type AnuimeRadioGroupOwnProps = {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  legend: string;
  name?: string;
  options: AnuimeRadioOption[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  disabled?: boolean;
  /** Added to the root element's classes. */
  className?: string;
};
export type AnuimeRadioGroupProps = AnuimeRadioGroupOwnProps &
  Omit<HTMLAttributes<HTMLElement>, keyof AnuimeRadioGroupOwnProps>;

const css = `
.anuime-radio{display:grid;max-width:28rem;gap:2px;margin:0;border:0;padding:0;color:var(--foreground);font-size:16px}
.anuime-radio__legend{margin-bottom:6px;padding:0;font-size:15px;font-weight:var(--part-weight)}
.anuime-radio__row{position:relative;display:flex;min-height:46px;align-items:center;gap:14px;cursor:pointer}
.anuime-radio__row:has(:disabled){opacity:.5;cursor:not-allowed}
.anuime-radio__input{position:absolute;width:32px;height:32px;margin:0;opacity:0;cursor:inherit}
.anuime-radio__mark{display:grid;width:32px;height:32px;flex:none;place-items:center;border-radius:var(--part-round)}
.anuime-radio__input:focus-visible+.anuime-radio__mark{outline:2px solid var(--ring);outline-offset:3px}
.anuime-radio__mark[data-character="kira"]{background:var(--part-well);box-shadow:inset 0 0 0 1.5px var(--input);color:var(--part-mute)}
.anuime-radio__input:checked+.anuime-radio__mark[data-character="kira"]{box-shadow:inset 0 0 0 2px var(--ring);color:var(--foreground)}
.anuime-radio__mark[data-character="mochi"]{border-radius:50%;transition:transform .4s var(--part-ease)}
.anuime-radio__input:checked+.anuime-radio__mark[data-character="mochi"]{transform:scale(1.14)}
.anuime-radio__mark[data-character="atlas"]{width:32px;height:32px;border-radius:50%;background:var(--input)}
.anuime-radio__mark[data-character="atlas"]::before{content:"";width:22px;height:22px;border-radius:50%;background:var(--card)}
.anuime-radio__input:checked+.anuime-radio__mark[data-character="atlas"]::before{background:radial-gradient(circle,var(--part-live) 0 42%,var(--part-on-live) 48%)}
.anuime-radio__row[data-character="atlas"]{font-weight:600}
.anuime-radio__about{display:block;color:var(--part-mute);font-size:14px;font-weight:400;line-height:1.4}
`;

/** Native radio buttons. Kira's eye opens, Mochi's moon fills, and Atlas's lamp lights. */
export function AnuimeRadioGroup({
  character = anuimeCharacter("kira"),
  recipe,
  legend,
  name,
  options,
  value,
  defaultValue,
  onValueChange,
  disabled,
  className = "",
  ...props
}: AnuimeRadioGroupProps) {
  const id = useId();
  const [chosen, choose] = useAnuimeValue(value, defaultValue ?? "", onValueChange);
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "radio-group");
  const system = resolved.structureSystem;
  return (
    <>
      <AnuimeFormStyle name="radio-group" css={css} />
      <fieldset
        {...props}
        disabled={disabled}
        {...anuimePart(resolved)}
        data-anuime-component="radio-group"
        className={`anuime-part anuime-radio ${className}`}
      >
        <legend className="anuime-radio__legend">{legend}</legend>
        {options.map((option) => {
          const checked = chosen === option.value;
          return (
            <label key={option.value} className="anuime-radio__row" data-character={system}>
              <input
                type="radio"
                name={name ?? id}
                value={option.value}
                checked={checked}
                disabled={option.disabled}
                className="anuime-radio__input"
                onChange={() => choose(option.value)}
              />
              <span aria-hidden="true" className="anuime-radio__mark" data-character={system}>
                {system === "kira" ? <AnuimeEye open={checked} /> : null}
                {system === "mochi" ? <AnuimeMoon phase={checked ? 0.5 : 0.13} /> : null}
              </span>
              <span>
                {option.label}
                {option.description ? (
                  <span className="anuime-radio__about">{option.description}</span>
                ) : null}
              </span>
            </label>
          );
        })}
      </fieldset>
    </>
  );
}
