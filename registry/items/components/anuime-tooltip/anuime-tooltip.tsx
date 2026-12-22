"use client";

import { useEffect, useId, useRef, useState, type HTMLAttributes, type ReactNode } from "react";

import { AnuimeStyle, anuimePart } from "@/lib/anuime-parts";
import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";

type AnuimeTooltipOwnProps = {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  label: string;
  children: ReactNode;
  /** Added to the root element's classes. */
  className?: string;
};
export type AnuimeTooltipProps = AnuimeTooltipOwnProps &
  Omit<HTMLAttributes<HTMLElement>, keyof AnuimeTooltipOwnProps>;

const css = `
.anuime-tip{position:relative;display:inline-flex}
.anuime-tip__label{position:absolute;z-index:50;bottom:calc(100% + 12px);left:50%;width:max-content;max-width:16rem;font-size:15px;line-height:1.35;text-align:center;translate:-50% 0;transition:opacity var(--part-quick),transform var(--part-time) var(--part-ease)}
.anuime-tip__label[hidden]{display:none}
@starting-style{.anuime-tip__label:not([hidden]){opacity:0;transform:translateY(8px)}}
.anuime-tip__label::after{content:"";position:absolute;top:100%;left:0;width:100%;height:16px}
.anuime-tip__label[data-character="kira"]{border-radius:5px;padding:8px 16px;background:var(--foreground);color:var(--background)}
.anuime-tip__label[data-character="mochi"]{bottom:calc(100% + 18px);border-radius:28px;padding:12px 20px;background:var(--foreground);color:var(--background);font-weight:700}
.anuime-tip__label[data-character="mochi"]::before{content:"";position:absolute;bottom:-13px;left:50%;width:12px;height:12px;margin-left:-6px;border-radius:50%;background:var(--foreground)}
.anuime-tip__label[data-character="atlas"]{bottom:calc(100% + 24px);left:calc(50% + 26px);padding:6px 13px;background:var(--part-live);color:var(--part-on-live);font-weight:600;text-align:start;translate:none}
.anuime-tip__label[data-character="atlas"]::before{content:"";position:absolute;top:50%;left:-26px;width:26px;height:calc(50% + 20px);border:2px solid var(--part-ink);border-width:2px 0 0 2px}
`;

/** A short hint on hover or focus. Escape hides it, and you can move onto it without losing it. */
export function AnuimeTooltip({
  character = anuimeCharacter("kira"),
  recipe,
  label,
  children,
  className = "",
  ...props
}: AnuimeTooltipProps) {
  const id = useId();
  const rootRef = useRef<HTMLSpanElement>(null);
  const [visible, setVisible] = useState(false);
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "tooltip");

  // The hint describes the control inside, not the wrapper around it.
  useEffect(() => {
    const control = rootRef.current?.querySelector("button,a,input,select,textarea,[tabindex]");
    control?.setAttribute("aria-describedby", id);
    return () => control?.removeAttribute("aria-describedby");
  }, [id]);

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
      <AnuimeStyle name="tooltip" css={css} />
      <span
        {...props}
        {...anuimePart(resolved)}
        ref={rootRef}
        data-anuime-component="tooltip"
        className={`anuime-part anuime-tip ${className}`}
        onPointerEnter={() => setVisible(true)}
        onPointerLeave={() => setVisible(false)}
        onFocus={() => setVisible(true)}
        onBlur={() => setVisible(false)}
      >
        {children}
        <span
          id={id}
          role="tooltip"
          hidden={!visible}
          data-character={resolved.structureSystem}
          className="anuime-tip__label"
        >
          {label}
        </span>
      </span>
    </>
  );
}
