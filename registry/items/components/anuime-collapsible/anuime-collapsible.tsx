"use client";

import type { DetailsHTMLAttributes, ReactNode } from "react";

import { AnuimeStyle, anuimePart } from "@/lib/anuime-parts";
import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";

export type AnuimeCollapsibleProps = Omit<DetailsHTMLAttributes<HTMLDetailsElement>, "title"> & {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  title?: ReactNode;
  children?: ReactNode;
};

const css = `
.anuime-fold{width:100%;max-width:36rem;overflow:hidden;font-size:16px;interpolate-size:allow-keywords}
.anuime-fold::details-content{height:0;overflow:clip;transition:height var(--part-time) var(--part-settle),content-visibility var(--part-time) allow-discrete}
.anuime-fold[open]::details-content{height:auto}
.anuime-fold__title{display:flex;min-height:56px;align-items:center;gap:14px;padding:8px 20px;font-weight:var(--part-weight);line-height:1.35;list-style:none;cursor:pointer}
.anuime-fold__title::-webkit-details-marker{display:none}
.anuime-part .anuime-fold__title:focus-visible{outline:2px solid var(--ring);outline-offset:-4px;border-radius:inherit}
.anuime-fold__mark{flex:none}
.anuime-fold__body{padding:0 20px 20px;color:var(--part-mute);line-height:1.6}
.anuime-fold__title[data-character="kira"] .anuime-fold__mark{width:14px;height:2px;background:var(--accent);transition:transform .24s var(--part-ease)}
.anuime-fold[data-character="kira"][open]>summary .anuime-fold__mark{transform:skewY(-17deg) scaleX(1.3)}
.anuime-fold__title[data-character="mochi"]{min-height:62px;padding-inline:26px}
.anuime-fold__title[data-character="mochi"] .anuime-fold__mark{width:16px;height:16px;border-radius:50%;background:radial-gradient(circle at 38% 32%,white,var(--accent) 62%);transition:transform var(--part-time) var(--part-ease)}
.anuime-fold[data-character="mochi"][open]>summary .anuime-fold__mark{transform:scale(1.4)}
.anuime-fold[data-character="mochi"] .anuime-fold__body{padding:0 26px 24px 56px}
.anuime-fold__title[data-character="atlas"] .anuime-fold__mark{width:0;height:0;border:7px solid transparent;border-left-color:var(--part-ink);transform-origin:4px 7px;transition:transform .32s var(--part-ease)}
.anuime-fold[data-character="atlas"][open]>summary .anuime-fold__mark{transform:rotate(90deg)}
`;

/** One heading that shows or hides what is under it. For a set of them, use the accordion. */
export function AnuimeCollapsible({
  character = anuimeCharacter("kira"),
  recipe,
  title = "Details",
  children = "Content",
  className = "",
  ...props
}: AnuimeCollapsibleProps) {
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "collapsible");
  return (
    <>
      <AnuimeStyle name="collapsible" css={css} />
      <details
        {...props}
        {...anuimePart(resolved)}
        data-anuime-component="collapsible"
        className={`anuime-part anuime-panel anuime-fold ${className}`}
      >
        <summary data-character={resolved.structureSystem} className="anuime-fold__title">
          <span aria-hidden="true" className="anuime-fold__mark" />
          {title}
        </summary>
        <div className="anuime-fold__body">{children}</div>
      </details>
    </>
  );
}
