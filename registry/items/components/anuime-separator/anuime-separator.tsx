"use client";

import type { HTMLAttributes } from "react";

import { AnuimeStyle, anuimePart } from "@/lib/anuime-parts";
import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";

export type AnuimeSeparatorProps = HTMLAttributes<HTMLDivElement> & {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  orientation?: "horizontal" | "vertical";
  decorative?: boolean;
};

const css = `
.anuime-rule{position:relative;display:flex;flex:none;align-items:center;justify-content:center;gap:10px;color:var(--input)}
.anuime-rule[data-way="horizontal"]{width:100%;height:16px}
.anuime-rule[data-way="vertical"]{width:16px;height:100%;min-height:28px;flex-direction:column}
.anuime-rule::before,.anuime-rule::after{content:"";flex:1;background:currentColor}
.anuime-rule[data-way="horizontal"]::before,.anuime-rule[data-way="horizontal"]::after{height:1px}
.anuime-rule[data-way="vertical"]::before,.anuime-rule[data-way="vertical"]::after{width:1px}
.anuime-rule__mark{flex:none}
.anuime-rule[data-character="kira"]{gap:5px}
.anuime-rule[data-character="kira"] .anuime-rule__mark{width:3px;height:16px;background:var(--accent);transform:skewX(-17deg)}
.anuime-rule[data-character="mochi"] .anuime-rule__mark{width:12px;height:12px;border-radius:50%;background:radial-gradient(circle at 38% 32%,white,var(--accent) 62%)}
.anuime-rule[data-character="atlas"]{gap:0}
.anuime-rule[data-character="atlas"][data-way="horizontal"]::before,.anuime-rule[data-character="atlas"][data-way="horizontal"]::after{height:3px}
.anuime-rule[data-character="atlas"][data-way="vertical"]::before,.anuime-rule[data-character="atlas"][data-way="vertical"]::after{width:3px}
.anuime-rule[data-character="atlas"] .anuime-rule__mark{width:16px;height:14px;background:currentColor;clip-path:polygon(25% 0,75% 0,100% 50%,75% 100%,25% 100%,0 50%)}
`;

/** A line between two things: Kira's is cut once, Mochi's carries a pearl, Atlas's is bolted. */
export function AnuimeSeparator({
  character = anuimeCharacter("kira"),
  recipe,
  orientation = "horizontal",
  decorative = true,
  className = "",
  ...props
}: AnuimeSeparatorProps) {
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "separator");
  return (
    <>
      <AnuimeStyle name="separator" css={css} />
      <div
        {...props}
        role={decorative ? "presentation" : "separator"}
        aria-orientation={decorative ? undefined : orientation}
        {...anuimePart(resolved)}
        data-way={orientation}
        data-anuime-component="separator"
        className={`anuime-part anuime-rule ${className}`}
      >
        <span aria-hidden="true" className="anuime-rule__mark" />
      </div>
    </>
  );
}
