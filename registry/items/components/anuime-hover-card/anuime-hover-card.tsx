"use client";

import { useEffect, useId, useState, type HTMLAttributes, type ReactNode } from "react";

import { AnuimeButton } from "@/components/ui/anuime-button";
import { AnuimeStyle, anuimePart } from "@/lib/anuime-parts";
import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";

type AnuimeHoverCardOwnProps = {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  trigger?: ReactNode;
  children?: ReactNode;
  /** Added to the root element's classes. */
  className?: string;
};
export type AnuimeHoverCardProps = AnuimeHoverCardOwnProps &
  Omit<HTMLAttributes<HTMLElement>, keyof AnuimeHoverCardOwnProps>;

const css = `
.anuime-peek{position:relative;display:inline-block}
.anuime-peek__sheet{position:absolute;z-index:40;bottom:calc(100% + 12px);left:50%;width:17rem;max-width:calc(100vw - 32px);padding:18px 20px;border-radius:var(--part-r-sheet);background:var(--part-sheet);color:var(--foreground);box-shadow:var(--part-edge),var(--part-lift);font-size:15px;line-height:1.55;translate:-50% 0;transition:opacity var(--part-quick),transform var(--part-time) var(--part-settle)}
.anuime-peek__sheet[hidden]{display:none}
@starting-style{.anuime-peek__sheet:not([hidden]){opacity:0;transform:translateY(8px)}}
.anuime-peek__sheet::after{content:"";position:absolute;top:100%;left:0;width:100%;height:14px}
.anuime-peek__sheet::before{content:"";position:absolute}
.anuime-peek__sheet[data-character="kira"]{transition-duration:.24s}
.anuime-peek__sheet[data-character="kira"]::before{top:0;left:22px;width:26px;height:3px;background:var(--accent);transform:skewX(-17deg)}
.anuime-peek__sheet[data-character="mochi"]{bottom:calc(100% + 20px);padding:20px 24px}
.anuime-peek__sheet[data-character="mochi"]::before{bottom:-14px;left:50%;width:12px;height:12px;margin-left:-6px;border-radius:50%;background:var(--part-sheet);box-shadow:var(--part-edge)}
.anuime-peek__sheet[data-character="atlas"]{border-left:4px solid var(--part-live)}
`;

/** More about something, on hover or focus. Escape hides it, and you can move onto it. */
export function AnuimeHoverCard({
  character = anuimeCharacter("mochi"),
  recipe,
  trigger = "Focus or hover for details",
  children = "More information",
  className = "",
  ...props
}: AnuimeHoverCardProps) {
  const id = useId();
  const [visible, setVisible] = useState(false);
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "hover-card");

  useEffect(() => {
    if (!visible) return undefined;
    const hide = (event: KeyboardEvent) => {
      if (event.key === "Escape") setVisible(false);
    };
    document.addEventListener("keydown", hide);
    return () => document.removeEventListener("keydown", hide);
  }, [visible]);

  return (
    <>
      <AnuimeStyle name="hover-card" css={css} />
      <span
        {...props}
        {...anuimePart(resolved)}
        data-anuime-component="hover-card"
        className={`anuime-part anuime-peek ${className}`}
        onPointerEnter={() => setVisible(true)}
        onPointerLeave={() => setVisible(false)}
        onFocus={() => setVisible(true)}
        onBlur={() => setVisible(false)}
      >
        <AnuimeButton recipe={resolved} variant="secondary" aria-describedby={id}>
          {trigger}
        </AnuimeButton>
        <span
          id={id}
          role="tooltip"
          hidden={!visible}
          data-character={resolved.structureSystem}
          className="anuime-peek__sheet"
        >
          {children}
        </span>
      </span>
    </>
  );
}
