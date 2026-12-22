"use client";

import type { HTMLAttributes, ReactNode } from "react";

import { AnuimeStyle, anuimePart } from "@/lib/anuime-parts";
import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";

export type AnuimeBadgeProps = HTMLAttributes<HTMLSpanElement> & {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  children?: ReactNode;
  tone?: "neutral" | "accent" | "success" | "warning" | "danger";
};

const css = `
.anuime-badge{--tone:var(--part-mute);position:relative;isolation:isolate;display:inline-flex;min-height:26px;align-items:center;gap:8px;color:var(--tone);font-size:14px;line-height:1.2;white-space:nowrap}
.anuime-badge[data-tone="accent"]{--tone:var(--part-ink)}
.anuime-badge[data-tone="success"]{--tone:var(--part-ok)}
.anuime-badge[data-tone="warning"]{--tone:var(--part-warn)}
.anuime-badge[data-tone="danger"]{--tone:var(--part-bad)}
.anuime-badge[data-character="kira"]{padding:3px 14px;font-weight:550}
.anuime-badge[data-character="kira"]::before{content:"";position:absolute;z-index:-1;inset:0 3px;border-radius:3px;background:color-mix(in oklab,var(--tone) 15%,var(--card));transform:skewX(-17deg)}
.anuime-badge[data-character="kira"][data-tone="accent"]{color:var(--primary-foreground)}
.anuime-badge[data-character="kira"][data-tone="accent"]::before{background:var(--primary)}
.anuime-badge[data-character="mochi"]{min-height:32px;border-radius:99px;padding:2px 15px 2px 11px;background:var(--part-face);box-shadow:inset 0 0 0 1px var(--border);color:var(--foreground);font-weight:700}
.anuime-badge[data-character="mochi"]::before{content:"";width:11px;height:11px;flex:none;border-radius:50%;background:var(--tone)}
.anuime-badge[data-character="mochi"][data-tone="accent"]::before{background:var(--accent)}
.anuime-badge[data-character="atlas"]{--part-notch:6px;padding:4px 12px;background:var(--part-face);color:var(--foreground);font-weight:600;clip-path:polygon(0 0,calc(100% - 6px) 0,100% 6px,100% 100%,6px 100%,0 calc(100% - 6px))}
.anuime-badge[data-character="atlas"][data-tone="accent"]{background:var(--primary);color:var(--primary-foreground)}
.anuime-badge[data-character="atlas"]:is([data-tone="success"],[data-tone="warning"],[data-tone="danger"]){background:var(--tone);color:var(--card)}
.anuime-badge__dot[data-character="kira"]{width:4px;height:12px;background:currentColor;transform:skewX(-17deg)}
.anuime-badge__dot[data-character="atlas"]{width:11px;height:10px;clip-path:polygon(25% 0,75% 0,100% 50%,75% 100%,25% 100%,0 50%);background:currentColor}
.anuime-count{position:relative;display:inline-flex}
.anuime-count__number{position:absolute;z-index:1;top:-6px;right:-8px;display:grid;min-width:24px;height:24px;place-items:center;border-radius:var(--part-r);padding:0 6px;font-size:13px;font-weight:700;line-height:1;pointer-events:none}
.anuime-count__number[data-character="kira"]{border-radius:8px;background:var(--primary);color:var(--primary-foreground)}
.anuime-count__number[data-character="mochi"]{border-radius:99px;background:var(--part-pink);color:var(--accent-foreground)}
.anuime-count__number[data-character="atlas"]{background:var(--part-warn);color:var(--card)}
`;

/** A short label: Kira's leaning plate, Mochi's puff with a dot, or Atlas's clipped plate. */
export function AnuimeBadge({
  character = anuimeCharacter("kira"),
  recipe,
  children = "Badge",
  tone = "neutral",
  className = "",
  ...props
}: AnuimeBadgeProps) {
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "badge");
  return (
    <>
      <AnuimeStyle name="badge" css={css} />
      <span
        {...anuimePart(resolved)}
        data-anuime-component="badge"
        data-tone={tone}
        className={`anuime-part anuime-badge ${className}`}
        {...props}
      >
        {children}
      </span>
    </>
  );
}

/** A badge that reports a state, with the character's mark in front. */
export function AnuimeStatusIndicator({
  character = anuimeCharacter("kira"),
  recipe,
  label = "Status",
  tone = "success",
  ...props
}: Omit<AnuimeBadgeProps, "children"> & { label?: string }) {
  const system = resolveAnuimeRecipe(recipe, character, "badge").recipe.structureSystem;
  return (
    <AnuimeBadge character={character} recipe={recipe} tone={tone} {...props}>
      {system === "mochi" ? null : (
        <span aria-hidden="true" data-character={system} className="anuime-badge__dot" />
      )}
      {label}
    </AnuimeBadge>
  );
}

/** A number on the corner of a control. Say the number in the control's own name too. */
export function AnuimeCount({
  character = anuimeCharacter("kira"),
  recipe,
  count,
  max = 99,
  children,
}: {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  count: number;
  /** Larger numbers show as this one and a plus sign. */
  max?: number;
  children: ReactNode;
}) {
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "badge");
  return (
    <>
      <AnuimeStyle name="badge" css={css} />
      <span {...anuimePart(resolved)} className="anuime-part anuime-count">
        {children}
        {count > 0 ? (
          <span
            aria-hidden="true"
            data-character={resolved.structureSystem}
            className="anuime-count__number"
          >
            {count > max ? `${max}+` : count}
          </span>
        ) : null}
      </span>
    </>
  );
}
