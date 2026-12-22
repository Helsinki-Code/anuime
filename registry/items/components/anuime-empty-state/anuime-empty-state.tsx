"use client";

import type { HTMLAttributes, ReactNode } from "react";

import { AnuimeEye, AnuimeFormStyle } from "@/lib/anuime-form-parts";
import { anuimePart } from "@/lib/anuime-parts";
import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";

export type AnuimeEmptyStateProps = Omit<HTMLAttributes<HTMLDivElement>, "title"> & {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  icon?: ReactNode;
  title?: ReactNode;
  description?: ReactNode;
  action?: ReactNode;
};

const css = `
.anuime-empty{display:grid;justify-items:center;gap:6px;margin-inline:auto;padding:16px;color:var(--foreground);text-align:center}
.anuime-empty__art{display:grid;place-items:center;margin-bottom:12px}
.anuime-empty__title{margin:0;font-size:20px;font-weight:var(--part-weight);line-height:1.25}
.anuime-empty__more{max-width:22rem;color:var(--part-mute);font-size:16px;line-height:1.5}
.anuime-empty__action{margin-top:14px}
.anuime-empty__art[data-character="kira"]{width:68px;height:68px;border:1.5px solid transparent;border-radius:var(--part-round);background:var(--part-face) padding-box,var(--part-pipe) border-box;color:var(--part-ink)}
.anuime-empty__art[data-character="mochi"] path{fill:var(--card);stroke:var(--input);stroke-width:2}
.anuime-empty__art[data-character="atlas"] rect{fill:none;stroke:var(--input);stroke-width:2;stroke-dasharray:5 5}
.anuime-empty__art[data-character="atlas"] path{stroke:var(--foreground);stroke-width:3}
.anuime-empty__title[data-character="atlas"]{font-family:var(--anuime-heading-font,inherit);font-size:27px;font-weight:700}
`;

const blocks = [
  [14, 60],
  [80, 60],
  [146, 60],
  [47, 18],
  [113, 18],
] as const;

const art = {
  kira: <AnuimeEye open={false} size={34} />,
  mochi: (
    <svg viewBox="0 0 160 70" width="160" height="70">
      <path d="M4 6C10 50 44 66 80 66C116 66 150 50 156 6C130 14 30 14 4 6Z" />
    </svg>
  ),
  atlas: (
    <svg viewBox="0 0 220 104" width="200" height="95">
      {blocks.map(([x, y]) => (
        <rect key={`${x}-${y}`} x={x} y={y} width="60" height="40" />
      ))}
      <path d="M0 101H220" />
    </svg>
  ),
} as const;

/** Nothing here yet: Kira's closed eye, Mochi's empty bowl, or a wall Atlas has only drawn. */
export function AnuimeEmptyState({
  character = anuimeCharacter("mochi"),
  recipe,
  icon,
  title = "Nothing here yet",
  description = "There is nothing to show yet.",
  action,
  className = "",
  ...props
}: AnuimeEmptyStateProps) {
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "empty-state");
  const system = resolved.structureSystem;
  return (
    <>
      <AnuimeFormStyle name="empty-state" css={css} />
      <div
        {...anuimePart(resolved)}
        data-anuime-component="empty-state"
        className={`anuime-part anuime-empty ${className}`}
        {...props}
      >
        <div
          aria-hidden="true"
          data-character={icon ? undefined : system}
          className="anuime-empty__art"
        >
          {icon ?? art[system]}
        </div>
        <h3 data-character={system} className="anuime-empty__title">
          {title}
        </h3>
        <div className="anuime-empty__more">{description}</div>
        {action ? <div className="anuime-empty__action">{action}</div> : null}
      </div>
    </>
  );
}
