"use client";

import { useEffect, useId, useRef, type InputHTMLAttributes } from "react";

import { AnuimeBloom, AnuimeBolt, AnuimeFormStyle } from "@/lib/anuime-form-parts";
import { anuimePart } from "@/lib/anuime-parts";
import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";

export type AnuimeCheckboxProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  label: string;
  description?: string;
  /** Shows a dash: some, but not all, of the boxes under this one are ticked. */
  indeterminate?: boolean;
};

const css = `
.anuime-checkbox{--box:24px;position:relative;display:flex;max-width:24rem;min-height:44px;align-items:center;gap:14px;color:var(--foreground);font-size:16px;cursor:pointer}
.anuime-checkbox[data-character="mochi"]{--box:36px;gap:16px}
.anuime-checkbox[data-character="atlas"]{--box:32px;gap:13px;font-weight:600}
.anuime-checkbox:has(:disabled){opacity:.5;cursor:not-allowed}
.anuime-checkbox__input{position:absolute;width:var(--box);height:var(--box);margin:0;opacity:0;cursor:inherit}
.anuime-checkbox__box{position:relative;display:grid;width:var(--box);height:var(--box);flex:none;place-items:center;border-radius:5px;background:var(--part-well)}
.anuime-checkbox__input:focus-visible+.anuime-checkbox__box{outline:2px solid var(--ring);outline-offset:3px}
.anuime-checkbox__dash{position:absolute;width:12px;height:4px;background:var(--primary-foreground);opacity:0}
.anuime-checkbox__input:indeterminate+.anuime-checkbox__box .anuime-checkbox__dash{opacity:1}
.anuime-checkbox__box[data-character="kira"]{overflow:hidden;box-shadow:inset 0 0 0 1.5px var(--input)}
.anuime-checkbox__box[data-character="kira"]::after{content:"";position:absolute;top:-2px;left:50%;width:5px;height:0;margin-left:-2.5px;background:var(--primary-foreground);transform:skewX(-17deg);transition:height .2s cubic-bezier(.2,.8,.2,1)}
.anuime-checkbox__input:is(:checked,:indeterminate)+.anuime-checkbox__box[data-character="kira"]{background:var(--primary);box-shadow:none}
.anuime-checkbox__input:checked:not(:indeterminate)+.anuime-checkbox__box[data-character="kira"]::after{height:28px}
.anuime-checkbox__box[data-character="mochi"]{border-radius:50%;background:var(--card);box-shadow:inset 0 3px 7px color-mix(in oklab,var(--foreground) 14%,transparent),inset 0 0 0 1.5px var(--input)}
.anuime-checkbox__box[data-character="mochi"] svg{transform:scale(0) rotate(-.25turn);transition:transform .45s var(--part-ease)}
.anuime-checkbox__input:checked:not(:indeterminate)+.anuime-checkbox__box[data-character="mochi"]{background:none;box-shadow:none}
.anuime-checkbox__input:checked:not(:indeterminate)+.anuime-checkbox__box[data-character="mochi"] svg{transform:scale(.92)}
.anuime-checkbox__box[data-character="mochi"] .anuime-checkbox__dash{height:5px;border-radius:9px;background:var(--anuime-accent,var(--accent))}
.anuime-checkbox__box[data-character="atlas"]{border-radius:0;background:var(--muted);box-shadow:inset 0 0 0 1.5px var(--input)}
.anuime-checkbox__box[data-character="atlas"] svg{grid-area:1/1}
.anuime-checkbox__box[data-character="atlas"] svg[data-in="true"]{opacity:0;transform:none}
.anuime-checkbox__input:checked:not(:indeterminate)+.anuime-checkbox__box[data-character="atlas"] svg[data-in="true"]{opacity:1;transform:rotate(.5turn)}
.anuime-checkbox__box[data-character="atlas"] .anuime-checkbox__dash{background:var(--primary)}
.anuime-checkbox__about{display:block;margin-top:2px;color:var(--part-mute);font-size:14px;font-weight:400;line-height:1.4}
`;

/** A native checkbox. Kira slashes it, Mochi's pearl blooms in it, and Atlas seats a bolt. */
export function AnuimeCheckbox({
  character = anuimeCharacter("kira"),
  recipe,
  label,
  description,
  indeterminate = false,
  id,
  className = "",
  ...props
}: AnuimeCheckboxProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const inputRef = useRef<HTMLInputElement>(null);
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "checkbox");
  const system = resolved.structureSystem;

  useEffect(() => {
    if (inputRef.current) inputRef.current.indeterminate = indeterminate;
  });

  return (
    <>
      <AnuimeFormStyle name="checkbox" css={css} />
      <label
        htmlFor={inputId}
        {...anuimePart(resolved)}
        data-anuime-component="checkbox"
        className="anuime-part anuime-checkbox"
      >
        <input
          ref={inputRef}
          id={inputId}
          type="checkbox"
          aria-describedby={description ? `${inputId}-about` : undefined}
          className={`anuime-checkbox__input ${className}`}
          {...props}
        />
        <span aria-hidden="true" className="anuime-checkbox__box" data-character={system}>
          {system === "mochi" ? <AnuimeBloom open size={34} /> : null}
          {system === "atlas" ? (
            <>
              <AnuimeBolt seated={false} />
              <AnuimeBolt seated />
            </>
          ) : null}
          <span className="anuime-checkbox__dash" />
        </span>
        <span>
          {label}
          {description ? (
            <span id={`${inputId}-about`} className="anuime-checkbox__about">
              {description}
            </span>
          ) : null}
        </span>
      </label>
    </>
  );
}
