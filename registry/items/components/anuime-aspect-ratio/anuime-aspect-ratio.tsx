"use client";

import type { CSSProperties, HTMLAttributes, ReactNode } from "react";

import { AnuimeStyle, anuimePart } from "@/lib/anuime-parts";
import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";

export type AnuimeAspectRatioProps = HTMLAttributes<HTMLDivElement> & {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  /** Width divided by height. */
  ratio?: number;
  children?: ReactNode;
};

const css = `
.anuime-frame{position:relative;display:flex;width:100%}
.anuime-frame__view{display:flex;width:100%;min-height:0;overflow:hidden;border-radius:inherit;background:var(--part-well)}
.anuime-frame__view>:is(img,video,picture,iframe){width:100%;height:100%;object-fit:cover}
.anuime-frame__empty{margin:auto;color:var(--part-mute);font-size:15px}
.anuime-frame[data-character="kira"] .anuime-frame__view{border-radius:7px}
.anuime-frame[data-character="mochi"]{padding:10px}
.anuime-frame[data-character="mochi"] .anuime-frame__view{border-radius:20px}
.anuime-frame[data-character="atlas"]{padding:8px}
.anuime-frame[data-character="atlas"]::before{content:"";position:absolute;top:0;left:0;width:26px;height:26px;border:3px solid var(--part-ink);border-width:3px 0 0 3px;pointer-events:none}
.anuime-frame[data-character="atlas"]::after{content:"";position:absolute;right:0;bottom:0;width:26px;height:26px;border:3px solid var(--part-ink);border-width:0 3px 3px 0;pointer-events:none}
`;

/** Holds a picture, a video or anything else at one shape, whatever its width. */
export function AnuimeAspectRatio({
  character = anuimeCharacter("kira"),
  recipe,
  ratio = 16 / 9,
  children = <span className="anuime-frame__empty">Your picture goes here</span>,
  className = "",
  style,
  ...props
}: AnuimeAspectRatioProps) {
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "aspect-ratio");
  return (
    <>
      <AnuimeStyle name="aspect-ratio" css={css} />
      <div
        {...props}
        {...anuimePart(resolved)}
        data-anuime-component="aspect-ratio"
        className={`anuime-part anuime-panel anuime-frame ${className}`}
        style={{ aspectRatio: ratio, ...style } as CSSProperties}
      >
        <div className="anuime-frame__view">{children}</div>
      </div>
    </>
  );
}
