"use client";

import type { HTMLAttributes, ReactNode } from "react";

import { AnuimeStyle, anuimePart } from "@/lib/anuime-parts";
import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";

export type AnuimeScrollAreaProps = HTMLAttributes<HTMLDivElement> & {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  children?: ReactNode;
  label?: string;
  maxHeight?: string;
};

const css = `
.anuime-scroll{width:100%;overflow:hidden}
.anuime-scroll__view{max-height:inherit;height:100%;padding:16px 20px;overflow:auto;border-radius:inherit;font-size:16px;overscroll-behavior:contain}
.anuime-part .anuime-scroll__view:focus-visible{outline:2px solid var(--ring);outline-offset:-3px}
.anuime-scroll__view::-webkit-scrollbar{width:14px;height:14px}
.anuime-scroll__view::-webkit-scrollbar-corner{background:none}
.anuime-scroll__view::-webkit-scrollbar-thumb{border:4px solid transparent;background:var(--input) padding-box}
.anuime-scroll__view::-webkit-scrollbar-thumb:hover{background-color:var(--part-ink)}
@supports not selector(::-webkit-scrollbar){.anuime-scroll__view{scrollbar-width:thin;scrollbar-color:var(--input) transparent}}
.anuime-scroll__line{margin:0;border-bottom:1px solid var(--part-line);padding:12px 0}
.anuime-scroll__line:last-child{border:0}
.anuime-scroll__view[data-character="kira"]::-webkit-scrollbar-thumb{border-width:5px;border-radius:7px}
.anuime-scroll__view[data-character="mochi"]{padding:22px 26px}
.anuime-scroll__view[data-character="mochi"]::-webkit-scrollbar{width:20px}
.anuime-scroll__view[data-character="mochi"]::-webkit-scrollbar-track{margin:20px 0}
.anuime-scroll__view[data-character="mochi"]::-webkit-scrollbar-thumb{border-radius:10px;background-color:var(--accent)}
.anuime-scroll__view[data-character="atlas"]::-webkit-scrollbar{width:16px}
.anuime-scroll__view[data-character="atlas"]::-webkit-scrollbar-track{background:var(--card)}
`;

/** Long content in a small space, with the character's own scrollbar. The arrow keys scroll it. */
export function AnuimeScrollArea({
  character = anuimeCharacter("atlas"),
  recipe,
  children = Array.from({ length: 8 }, (_, index) => (
    <p key={index} className="anuime-scroll__line">
      Log entry {index + 1}
    </p>
  )),
  label = "Scrollable content",
  maxHeight = "16rem",
  className = "",
  style,
  tabIndex = 0,
  ...props
}: AnuimeScrollAreaProps) {
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "scroll-area");
  return (
    <>
      <AnuimeStyle name="scroll-area" css={css} />
      <div
        {...props}
        {...anuimePart(resolved)}
        data-anuime-component="scroll-area"
        className={`anuime-part anuime-panel anuime-scroll ${className}`}
        style={{ maxHeight, ...style }}
      >
        <div
          role="region"
          aria-label={label}
          tabIndex={tabIndex}
          data-character={resolved.structureSystem}
          className="anuime-scroll__view"
        >
          {children}
        </div>
      </div>
    </>
  );
}
