"use client";

import { useId } from "react";

import { AnuimeBloom, AnuimeFormStyle, useAnuimeValue } from "@/lib/anuime-form-parts";
import { anuimePart } from "@/lib/anuime-parts";
import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";

export type AnuimeRatingProps = {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  label: string;
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  max?: number;
  /** What each score means, lowest first. The chosen one shows under the marks. */
  words?: string[];
  name?: string;
  disabled?: boolean;
  className?: string;
};

const css = `
.anuime-rating{display:grid;justify-items:start;gap:4px;margin:0;border:0;padding:0;color:var(--foreground)}
.anuime-rating:disabled{opacity:.5}
.anuime-rating__legend{padding:0;font-size:15px;font-weight:var(--part-weight)}
.anuime-rating__row{display:flex}
.anuime-rating__option{position:relative;display:grid;width:48px;height:60px;place-items:center;border-radius:8px;cursor:pointer}
.anuime-rating:disabled .anuime-rating__option{cursor:not-allowed}
.anuime-rating__input{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:inherit}
.anuime-rating__option:has(:focus-visible){outline:2px solid var(--ring);outline-offset:-2px}
.anuime-rating__option[data-character="kira"] .anuime-rating__slash{width:9px;height:42px;border-radius:3px;background:color-mix(in oklab,var(--foreground) 24%,transparent);transform:skewX(-17deg);transition:height .2s cubic-bezier(.2,.8,.2,1)}
.anuime-rating__option[data-character="kira"] .anuime-rating__slash[data-on="true"]{background:var(--ring)}
.anuime-rating__option[data-character="kira"]:hover .anuime-rating__slash{height:50px}
.anuime-rating__option[data-character="mochi"]{width:58px;border-radius:24px}
.anuime-rating__option[data-character="mochi"] .anuime-rating__bloom{display:grid;transition:transform .35s var(--part-ease)}
.anuime-rating__option[data-character="mochi"] .anuime-rating__bloom[data-on="false"]{opacity:.5;transform:scale(.74)}
.anuime-rating__option[data-character="mochi"]:hover .anuime-rating__bloom{transform:translateY(-6px)}
.anuime-rating__option[data-character="atlas"]{width:46px;border-radius:0}
.anuime-rating__option[data-character="atlas"] .anuime-rating__girder{width:38px;fill:color-mix(in oklab,var(--foreground) 24%,transparent);transition:transform .3s var(--part-settle)}
.anuime-rating__option[data-character="atlas"] .anuime-rating__girder[data-on="true"]{fill:var(--ring)}
.anuime-rating__option[data-character="atlas"]:hover .anuime-rating__girder{transform:translateY(-3px)}
.anuime-rating__word{min-height:1.5em;color:var(--part-mute);font-size:15px}
`;

/** A score out of five. Kira counts cuts, Mochi counts blooms, and Atlas counts girders. */
export function AnuimeRating({
  character = anuimeCharacter("kira"),
  recipe,
  label,
  value,
  defaultValue = 0,
  onValueChange,
  max = 5,
  words,
  name,
  disabled,
  className = "",
}: AnuimeRatingProps) {
  const id = useId();
  const [score, choose] = useAnuimeValue(value, defaultValue, onValueChange);
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "rating");
  const system = resolved.structureSystem;
  return (
    <>
      <AnuimeFormStyle name="rating" css={css} />
      <fieldset
        disabled={disabled}
        {...anuimePart(resolved)}
        data-anuime-component="rating"
        className={`anuime-part anuime-rating ${className}`}
      >
        <legend className="anuime-rating__legend">{label}</legend>
        <div className="anuime-rating__row">
          {Array.from({ length: max }, (_, index) => {
            const mark = index + 1;
            const on = mark <= score;
            return (
              <label key={mark} className="anuime-rating__option" data-character={system}>
                <input
                  type="radio"
                  name={name ?? id}
                  value={mark}
                  checked={mark === score}
                  aria-label={`${mark} of ${max}${words?.[index] ? `, ${words[index]}` : ""}`}
                  className="anuime-rating__input"
                  onChange={() => choose(mark)}
                />
                {system === "kira" ? (
                  <span aria-hidden="true" className="anuime-rating__slash" data-on={on} />
                ) : null}
                {system === "mochi" ? (
                  <span aria-hidden="true" className="anuime-rating__bloom" data-on={on}>
                    <AnuimeBloom open={on} size={36} />
                  </span>
                ) : null}
                {system === "atlas" ? (
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 40 52"
                    className="anuime-rating__girder"
                    data-on={on}
                  >
                    <path d="M4 4H36V13H25V39H36V48H4V39H15V13H4Z" />
                  </svg>
                ) : null}
              </label>
            );
          })}
        </div>
        {words ? (
          <span className="anuime-rating__word" aria-hidden="true">
            {words[score - 1]}
          </span>
        ) : null}
      </fieldset>
    </>
  );
}
