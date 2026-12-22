"use client";

import type { HTMLAttributes, ReactNode } from "react";

import { AnuimeStyle, anuimePart } from "@/lib/anuime-parts";
import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";

export type AnuimeCardProps = HTMLAttributes<HTMLElement> & {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  eyebrow?: string;
  title: string;
  description?: string;
  action?: ReactNode;
};

const css = `
.anuime-card{position:relative;width:100%;max-width:28rem;padding:24px;overflow:hidden}
.anuime-card__eyebrow{display:flex;align-items:center;gap:10px;margin:0 0 10px;color:var(--part-ink);font-size:14px;font-weight:var(--part-weight)}
.anuime-card__eyebrow::before{content:"";flex:none}
.anuime-card__title{margin:0;font-family:var(--anuime-heading-font,inherit);font-size:22px;font-weight:650;line-height:1.25;text-wrap:balance}
.anuime-card__text{margin:10px 0 0;color:var(--part-mute);font-size:16px;line-height:1.6;text-wrap:pretty}
.anuime-card__action{margin-top:22px}
.anuime-card[data-character="kira"] .anuime-card__eyebrow::before{width:3px;height:16px;background:var(--accent);transform:skewX(-17deg)}
.anuime-card[data-character="mochi"]{padding:28px 30px}
.anuime-card[data-character="mochi"] .anuime-card__eyebrow::before{width:14px;height:14px;border-radius:50%;background:radial-gradient(circle at 38% 32%,white,var(--accent) 62%)}
.anuime-card[data-character="mochi"] .anuime-card__title{font-weight:700}
.anuime-card[data-character="atlas"]{--part-notch:14px;--bolt:color-mix(in oklab,var(--foreground) 34%,transparent);padding:26px 28px;background:radial-gradient(circle at 12px 12px,var(--bolt) 2px,transparent 2.6px),radial-gradient(circle at 12px calc(100% - 12px),var(--bolt) 2px,transparent 2.6px),radial-gradient(circle at calc(100% - 12px) calc(100% - 12px),var(--bolt) 2px,transparent 2.6px),var(--part-face);clip-path:var(--part-clip)}
.anuime-card[data-character="atlas"] .anuime-card__eyebrow::before{width:12px;height:4px;background:var(--part-live)}
.anuime-card[data-character="atlas"] .anuime-card__title{font-size:26px;font-weight:700;line-height:1.15}
`;

export function AnuimeCard({
  character = anuimeCharacter("kira"),
  recipe,
  eyebrow,
  title,
  description,
  action,
  className = "",
  ...props
}: AnuimeCardProps) {
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "card");
  return (
    <>
      <AnuimeStyle name="card" css={css} />
      <article
        {...props}
        {...anuimePart(resolved)}
        data-anuime-component="card"
        className={`anuime-part anuime-panel anuime-card ${className}`}
      >
        {eyebrow ? <p className="anuime-card__eyebrow">{eyebrow}</p> : null}
        <h3 className="anuime-card__title">{title}</h3>
        {description ? <p className="anuime-card__text">{description}</p> : null}
        {action ? <div className="anuime-card__action">{action}</div> : null}
      </article>
    </>
  );
}
