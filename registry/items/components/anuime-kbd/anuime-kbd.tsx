"use client";

import type { HTMLAttributes, ReactNode } from "react";

import { AnuimeStyle, anuimePart } from "@/lib/anuime-parts";
import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";

export type AnuimeKbdProps = HTMLAttributes<HTMLElement> & {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  children?: ReactNode;
};

const css = `
.anuime-key{display:inline-flex;min-width:28px;min-height:28px;align-items:center;justify-content:center;padding:0 8px;color:var(--foreground);font-family:inherit;font-size:14px;font-weight:var(--part-weight);line-height:1;white-space:nowrap}
.anuime-key[data-character="kira"]{border:1.5px solid transparent;border-bottom-width:3px;border-radius:5px;background:var(--part-face) padding-box,var(--part-pipe) border-box}
.anuime-key[data-character="mochi"]{min-height:30px;border-radius:15px;padding:0 12px 2px;background:var(--part-face);box-shadow:var(--part-edge),0 3px 0 var(--anuime-secondary-accent,var(--input))}
.anuime-key[data-character="atlas"]{min-height:30px;padding-bottom:3px;background:var(--part-face);box-shadow:inset 0 -3px var(--input)}
.anuime-keys{display:inline-flex;align-items:center;gap:6px}
`;

export function AnuimeKbd({
  character = anuimeCharacter("kira"),
  recipe,
  children = "⌘ K",
  className = "",
  ...props
}: AnuimeKbdProps) {
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "kbd");
  return (
    <>
      <AnuimeStyle name="kbd" css={css} />
      <kbd
        {...props}
        {...anuimePart(resolved)}
        data-anuime-component="kbd"
        className={`anuime-part anuime-key ${className}`}
      >
        {children}
      </kbd>
    </>
  );
}

/** Keys to press together, read out as one shortcut. */
export function AnuimeShortcutHint({
  keys = ["⌘", "K"],
  label = "Open command palette",
  ...props
}: Omit<AnuimeKbdProps, "children"> & { keys?: string[]; label?: string }) {
  return (
    <span role="group" className="anuime-keys" aria-label={`${label}: ${keys.join(" ")}`}>
      {keys.map((key) => (
        <AnuimeKbd key={key} aria-hidden="true" {...props}>
          {key}
        </AnuimeKbd>
      ))}
    </span>
  );
}
