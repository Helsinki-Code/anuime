"use client";

import type { HTMLAttributes, ReactNode } from "react";

import {
  AnuimeIcon,
  AnuimeSign,
  AnuimeStyle,
  anuimePart,
  anuimeToneWords,
  type AnuimeTone,
} from "@/lib/anuime-parts";
import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";

export type AnuimeAlertProps = Omit<HTMLAttributes<HTMLDivElement>, "title"> & {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  title?: ReactNode;
  description?: ReactNode;
  icon?: ReactNode;
  tone?: AnuimeTone;
  /** Adds a close button. */
  onDismiss?: () => void;
};

const css = `
.anuime-alert{--tone:var(--part-ink);display:flex;width:100%;max-width:36rem;align-items:center;gap:14px;color:var(--foreground);font-size:15px;line-height:1.45}
.anuime-alert[data-tone="success"]{--tone:var(--part-ok)}
.anuime-alert[data-tone="warning"]{--tone:var(--part-warn)}
.anuime-alert[data-tone="error"]{--tone:var(--part-bad)}
.anuime-alert__text{min-width:0;flex:1}
.anuime-alert__title{margin:0;font-weight:var(--part-weight)}
.anuime-alert__more{color:var(--part-mute)}
.anuime-alert__close{display:grid;width:44px;height:44px;flex:none;place-items:center;border:0;border-radius:var(--part-r);padding:0;background:none;color:var(--part-mute);cursor:pointer}
.anuime-alert__close:hover{background:var(--part-hover);color:var(--part-hover-ink)}
.anuime-alert[data-character="kira"]{border-radius:7px;padding:12px 16px;background:color-mix(in oklab,var(--tone) 12%,var(--card))}
.anuime-alert[data-character="kira"] .anuime-alert__title{color:var(--tone);font-weight:600}
.anuime-alert[data-character="kira"] .anuime-alert__more{color:var(--foreground)}
.anuime-alert[data-character="mochi"]{border-radius:30px;padding:12px 18px 12px 14px;background:var(--part-face);box-shadow:var(--part-soft)}
.anuime-alert[data-character="atlas"]{border-inline-start:6px solid var(--tone);padding:10px 16px 10px 14px;background:var(--part-face)}
.anuime-alert[data-character="atlas"][data-tone="error"]{background:color-mix(in oklab,var(--tone) 20%,var(--part-face))}
.anuime-alert:has(.anuime-alert__close){padding-block:4px;padding-inline-end:6px}
`;

/** A message that stays on the page. An error is read out at once, the others when there is a pause. */
export function AnuimeAlert({
  character = anuimeCharacter("kira"),
  recipe,
  title = "Notice",
  description,
  icon,
  tone = "info",
  onDismiss,
  className = "",
  ...props
}: AnuimeAlertProps) {
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "alert");
  return (
    <>
      <AnuimeStyle name="alert" css={css} />
      <div
        role={tone === "error" ? "alert" : "status"}
        {...anuimePart(resolved)}
        data-anuime-component="alert"
        data-tone={tone}
        className={`anuime-part anuime-alert ${className}`}
        {...props}
      >
        {icon ? (
          <span aria-hidden="true">{icon}</span>
        ) : (
          <AnuimeSign character={resolved.structureSystem} tone={tone} />
        )}
        <div className="anuime-alert__text">
          <span className="sr-only">{anuimeToneWords[tone]}: </span>
          <p className="anuime-alert__title">{title}</p>
          {description ? <div className="anuime-alert__more">{description}</div> : null}
        </div>
        {onDismiss ? (
          <button
            type="button"
            className="anuime-alert__close"
            aria-label="Dismiss"
            onClick={onDismiss}
          >
            <AnuimeIcon name="close" />
          </button>
        ) : null}
      </div>
    </>
  );
}
