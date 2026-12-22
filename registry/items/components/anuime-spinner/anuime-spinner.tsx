"use client";

import type { CSSProperties, HTMLAttributes } from "react";

import { AnuimeStyle, AnuimeWait, anuimePart } from "@/lib/anuime-parts";
import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";

export type AnuimeSpinnerProps = HTMLAttributes<HTMLSpanElement> & {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  label?: string;
  size?: "sm" | "md" | "lg";
};

const orbit = [
  [0.4, 0, 0.85],
  [0.29, 0.2, 1.05],
  [0, 0.28, 1.2],
  [-0.29, 0.2, 1.05],
  [-0.4, 0, 0.85],
  [-0.29, -0.2, 0.62],
  [0, -0.28, 0.5],
  [0.29, -0.2, 0.62],
  [0.4, 0, 0.85],
]
  .map(
    ([x, y, scale], index) =>
      `${index * 12.5}%{transform:translate(calc(var(--halo)*${x}),calc(var(--halo)*${y})) scale(${scale})}`,
  )
  .join("");

const css = `
.anuime-spinner{display:inline-flex;align-items:center;color:var(--part-ink)}
.anuime-spinner__halo{position:relative;display:block;width:var(--halo);height:var(--halo)}
.anuime-spinner[data-character="mochi"] i{position:absolute;top:50%;left:50%;width:calc(var(--halo)*.2);height:calc(var(--halo)*.2);margin:calc(var(--halo)*-.1);border-radius:50%;background:radial-gradient(circle at 35% 30%,white,var(--accent) 66%);transform:rotate(calc(var(--n)*72deg)) translate(calc(var(--halo)*.38))}
.anuime-spinner[data-character="mochi"] i:nth-child(even){border-radius:50%;background:radial-gradient(circle at 35% 30%,white,var(--anuime-secondary-accent,var(--accent)) 66%)}
.anuime-spinner[data-motion="mochi"] .anuime-spinner[data-character="mochi"] i{animation:anuime-part-wait-orbit 2.6s cubic-bezier(.45,.35,.55,.65) calc(var(--n)*-.52s) infinite}
@keyframes anuime-part-wait-orbit{${orbit}}
`;

const sizes = { sm: 20, md: 44, lg: 72 } as const;

/** Something is on its way. Kira's ring turns, Mochi's pearls circle, and Atlas's ratchet clicks round. */
export function AnuimeSpinner({
  character = anuimeCharacter("kira"),
  recipe,
  label = "Loading",
  size = "md",
  className = "",
  ...props
}: AnuimeSpinnerProps) {
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "spinner");
  const system = resolved.structureSystem;
  return (
    <>
      <AnuimeStyle name="spinner" css={css} />
      <span
        role="status"
        {...anuimePart(resolved)}
        data-anuime-component="spinner"
        className={`anuime-part anuime-spinner ${className}`}
        {...props}
      >
        {system === "mochi" ? (
          <span
            aria-hidden="true"
            className="anuime-spinner__halo"
            style={{ "--halo": `${sizes[size] * 1.4}px` } as CSSProperties}
          >
            {[0, 1, 2, 3, 4].map((pearl) => (
              <i key={pearl} style={{ "--n": pearl } as CSSProperties} />
            ))}
          </span>
        ) : (
          <AnuimeWait character={system} size={sizes[size]} />
        )}
        <span className="sr-only">{label}</span>
      </span>
    </>
  );
}
