"use client";

import type { ButtonHTMLAttributes, HTMLAttributes } from "react";

import { AnuimeStyle, anuimePart, moveFocus } from "@/lib/anuime-parts";
import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";

type RecipeProps = { character?: AnuimeCharacter; recipe?: AnuimeRecipeV2 };

const css = `
.anuime-tools{display:flex;width:fit-content;max-width:100%;min-height:52px;flex-wrap:wrap;align-items:center;gap:2px;padding:4px}
.anuime-tools[data-character="mochi"]{padding:6px 8px}
.anuime-tools[data-character="atlas"]{gap:3px;padding:3px}
.anuime-tool{display:inline-flex;min-width:44px;min-height:44px;align-items:center;justify-content:center;gap:10px;border:0;border-radius:var(--part-r-row);padding:0 14px;background:none;color:var(--foreground);font-family:inherit;font-size:var(--part-text);font-weight:var(--part-weight);cursor:pointer}
.anuime-tool:disabled{opacity:.42;cursor:not-allowed}
.anuime-tool:is(:hover,[aria-pressed="true"]):not(:disabled){background:var(--part-hover);color:var(--part-hover-ink)}
.anuime-part.anuime-tool:focus-visible{outline-offset:-3px}
.anuime-tool[data-character="kira"][aria-pressed="true"]{box-shadow:inset 0 -2px var(--accent)}
.anuime-tool[data-character="mochi"][aria-pressed="true"]{box-shadow:inset 0 0 0 2px var(--anuime-accent,var(--accent))}
.anuime-tool[data-character="mochi"]{transition:transform var(--part-time) var(--part-ease)}
.anuime-tool[data-character="mochi"]:active:not(:disabled){transform:scale(1.06,.9)}
.anuime-tool[data-character="atlas"]{background:var(--card)}
`;

/** Controls for one job, in one bar. The arrow keys move between them. */
export function AnuimeToolbar({
  character = anuimeCharacter("atlas"),
  recipe,
  label = "Toolbar",
  className = "",
  onKeyDown,
  ...props
}: HTMLAttributes<HTMLDivElement> & RecipeProps & { label?: string }) {
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "toolbar");
  return (
    <>
      <AnuimeStyle name="toolbar" css={css} />
      <div
        {...props}
        role="toolbar"
        aria-label={label}
        {...anuimePart(resolved)}
        data-anuime-component="toolbar"
        className={`anuime-part anuime-panel anuime-tools ${className}`}
        onKeyDown={(event) => {
          onKeyDown?.(event);
          // An arrow key inside a text box moves the caret, not the focus.
          if (!event.defaultPrevented && event.target instanceof HTMLButtonElement)
            moveFocus(event);
        }}
      />
    </>
  );
}

export function AnuimeToolbarButton({
  character = anuimeCharacter("atlas"),
  recipe,
  className = "",
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & RecipeProps) {
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "toolbar");
  return (
    <button
      {...props}
      type={type}
      {...anuimePart(resolved)}
      className={`anuime-part anuime-tool ${className}`}
    />
  );
}
