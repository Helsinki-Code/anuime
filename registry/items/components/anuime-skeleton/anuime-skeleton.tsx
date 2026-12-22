"use client";

import type { HTMLAttributes } from "react";

import { AnuimeStyle, anuimePart } from "@/lib/anuime-parts";
import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";

type AnuimeSkeletonOwnProps = {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  label?: string;
  lines?: number;
  /** Holds a round place at the start, for a face or a picture. */
  avatar?: boolean;
  /** Added to the root element's classes. */
  className?: string;
};
export type AnuimeSkeletonProps = AnuimeSkeletonOwnProps &
  Omit<HTMLAttributes<HTMLElement>, keyof AnuimeSkeletonOwnProps>;

const noise =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='1.1' numOctaves='2'/%3E%3CfeColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 -2.6 1.75'/%3E%3C/filter%3E%3Crect width='180' height='180' filter='url(%23n)'/%3E%3C/svg%3E";

const css = `
.anuime-skeleton{display:flex;width:100%;max-width:28rem;align-items:center;gap:18px}
.anuime-skeleton__lines{display:grid;flex:1;gap:10px}
.anuime-skeleton__bar{position:relative;height:13px;overflow:hidden}
.anuime-skeleton__bar:first-child{width:58%}
.anuime-skeleton__bar:last-child:not(:first-child){width:80%}
.anuime-skeleton__face{position:relative;width:62px;height:62px;flex:none;overflow:hidden}
.anuime-skeleton :is([data-static="kira"],[data-static="mochi"]){background:var(--muted-foreground);mask:url("${noise}") 0 0/180px;opacity:.6}
.anuime-skeleton [data-static="kira"]{border-radius:3px}
.anuime-skeleton__face[data-static="kira"]{border-radius:var(--part-round)}
.anuime-skeleton [data-static="mochi"]{border-radius:9px;background:var(--anuime-accent,var(--accent));mask-size:210px}
.anuime-skeleton__face[data-static="mochi"]{border-radius:50%}
.anuime-skeleton[data-motion="kira"] [data-static="kira"]{animation:anuime-part-wait-static .5s steps(3) infinite}
.anuime-skeleton[data-motion="mochi"] [data-static="mochi"]{animation:anuime-part-wait-static 2.6s steps(12) infinite}
.anuime-skeleton [data-static="atlas"]{border:1.5px dashed var(--input)}
.anuime-skeleton__bar[data-static="atlas"]::after{content:"";position:absolute;inset:0;background:color-mix(in oklab,var(--part-ink) 45%,transparent);transform:scaleX(.35);transform-origin:0 0}
.anuime-skeleton[data-motion="atlas"] .anuime-skeleton__bar[data-static="atlas"]::after{animation:anuime-part-wait-draw 1.8s cubic-bezier(.4,0,.2,1) infinite}
@keyframes anuime-part-wait-static{to{mask-position:97px 61px}}
@keyframes anuime-part-wait-draw{from{transform:scaleX(0)}60%,to{transform:none}85%,to{opacity:0}}
`;

/** Holds the place of something still loading: Kira's and Mochi's static, or Atlas's drawing. */
export function AnuimeSkeleton({
  character = anuimeCharacter("kira"),
  recipe,
  label = "Loading content",
  lines = 3,
  avatar = false,
  className = "",
  ...props
}: AnuimeSkeletonProps) {
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "skeleton");
  const system = resolved.structureSystem;
  return (
    <>
      <AnuimeStyle name="skeleton" css={css} />
      <div
        {...props}
        {...anuimePart(resolved)}
        role="status"
        data-anuime-component="skeleton"
        className={`anuime-part anuime-skeleton ${className}`}
      >
        {avatar ? <span data-static={system} className="anuime-skeleton__face" /> : null}
        <span aria-hidden="true" className="anuime-skeleton__lines">
          {Array.from({ length: lines }, (_, index) => (
            <span key={`line-${index}`} data-static={system} className="anuime-skeleton__bar" />
          ))}
        </span>
        <span className="sr-only">{label}</span>
      </div>
    </>
  );
}
