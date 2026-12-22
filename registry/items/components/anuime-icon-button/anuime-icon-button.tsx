"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";

import { AnuimeIcon, AnuimeStyle, anuimePart, type AnuimeIconName } from "@/lib/anuime-parts";
import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";

export type AnuimeIconButtonProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "aria-label" | "children"
> & {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  /** What the button does. Screen readers read it, and it shows as a tooltip. */
  label: string;
  icon?: AnuimeIconName;
  /** Use your own icon in place of a named one. */
  children?: ReactNode;
  /** Set this for a button that stays on or off. Leave it out for a plain action. */
  pressed?: boolean;
};

const css = `
.anuime-icon-button{position:relative;isolation:isolate;display:inline-grid;flex:none;width:max(44px,var(--part-h));height:max(44px,var(--part-h));place-items:center;border:0;padding:0;background:none;color:var(--part-mute);cursor:pointer}
.anuime-icon-button:hover:not(:disabled){color:var(--foreground)}
.anuime-icon-button:disabled{opacity:.42;cursor:not-allowed}
.anuime-icon-button[data-character="kira"]{border:1.5px solid transparent;border-radius:var(--part-round);background:var(--part-face) padding-box,var(--part-pipe) border-box;transition:color var(--part-quick),transform var(--part-quick)}
.anuime-icon-button[data-character="kira"]:active:not(:disabled){transform:translate(1px,2px)}
.anuime-icon-button[data-character="kira"][aria-pressed="true"]{background:linear-gradient(var(--card),var(--card)) padding-box,linear-gradient(var(--accent),var(--accent)) border-box;color:var(--part-ink)}
.anuime-icon-button[data-character="mochi"]{border-radius:var(--part-round);background:var(--part-face);box-shadow:var(--part-soft);transition:transform var(--part-time) var(--part-ease)}
.anuime-icon-button[data-character="mochi"]:hover:not(:disabled){transform:translateY(-4px) rotate(-8deg)}
.anuime-icon-button[data-character="mochi"][aria-pressed="true"]{background:var(--part-pink);box-shadow:var(--part-puff);color:var(--accent-foreground);transform:scale(1.12)}
.anuime-icon-button[data-character="atlas"]{width:58px;height:52px;transition:transform var(--part-quick)}
.anuime-icon-button[data-character="atlas"]::after{content:"";position:absolute;inset:1.75px 2px;z-index:-1;background:var(--part-face);clip-path:polygon(25% 0,75% 0,100% 50%,75% 100%,25% 100%,0 50%);transition:transform .45s var(--part-ease),background-color var(--part-quick)}
.anuime-icon-button[data-character="atlas"]::before{content:"";position:absolute;inset:0;z-index:-1;background:var(--input);clip-path:polygon(25% 0,75% 0,100% 50%,75% 100%,25% 100%,0 50%);transition:transform .45s var(--part-ease),background-color var(--part-quick)}
.anuime-icon-button[data-character="atlas"]:hover:not(:disabled)::after{background:var(--anuime-subtle-hover,var(--part-face))}
.anuime-icon-button[data-character="atlas"]:active:not(:disabled){transform:translateY(2px) scale(.985)}
.anuime-icon-button[data-character="atlas"][aria-pressed="true"]{color:var(--part-on-live)}
.anuime-icon-button[data-character="atlas"][aria-pressed="true"]::after,.anuime-icon-button[data-character="atlas"][aria-pressed="true"]:hover:not(:disabled)::after{background:var(--part-live);transform:rotate(60deg)}
.anuime-icon-button[data-character="atlas"][aria-pressed="true"]::before{background:var(--part-live);transform:rotate(60deg)}
`;

export function AnuimeIconButton({
  character = anuimeCharacter("kira"),
  recipe,
  label,
  icon = "more",
  children,
  pressed,
  className = "",
  type = "button",
  ...props
}: AnuimeIconButtonProps) {
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "icon-button");
  return (
    <>
      <AnuimeStyle name="icon-button" css={css} />
      <button
        type={type}
        title={label}
        aria-label={label}
        aria-pressed={pressed}
        {...anuimePart(resolved)}
        className={`anuime-part anuime-icon-button ${className}`}
        {...props}
      >
        {children ?? <AnuimeIcon name={icon} />}
      </button>
    </>
  );
}
