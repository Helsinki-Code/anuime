"use client";

import type { ButtonHTMLAttributes, ReactNode } from "react";

import { AnuimeBolt, AnuimeFormStyle, AnuimePearl, useAnuimeValue } from "@/lib/anuime-form-parts";
import { anuimePart } from "@/lib/anuime-parts";
import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";

type RecipeProps = { character?: AnuimeCharacter; recipe?: AnuimeRecipeV2 };
export type AnuimeToggleProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onChange"> &
  RecipeProps & {
    pressed?: boolean;
    defaultPressed?: boolean;
    onPressedChange?: (pressed: boolean) => void;
  };

const css = `
.anuime-toggle{position:relative;display:inline-flex;min-height:max(44px,var(--part-h));align-items:center;justify-content:center;gap:10px;border:0;border-radius:var(--part-r);padding:4px var(--part-x);background:none;color:var(--part-mute);font-family:inherit;font-size:var(--part-text);font-weight:var(--part-weight);cursor:pointer}
.anuime-toggle:is(:hover,[aria-pressed="true"]):not(:disabled){color:var(--foreground)}
.anuime-toggle:disabled{opacity:.42;cursor:not-allowed}
.anuime-toggle[data-character="kira"]{border:1.5px solid transparent;background:linear-gradient(var(--card),var(--card)) padding-box,linear-gradient(170deg,var(--input),var(--input)) border-box}
.anuime-toggle[data-character="kira"] .anuime-toggle__cut{width:3px;height:16px;background:var(--input);transform:skewX(-17deg)}
.anuime-toggle[data-character="kira"][aria-pressed="true"]{background:linear-gradient(var(--card),var(--card)) padding-box,linear-gradient(var(--accent),var(--accent)) border-box;box-shadow:inset 0 0 0 99px color-mix(in oklab,var(--accent) 16%,transparent)}
.anuime-toggle[data-character="kira"][aria-pressed="true"] .anuime-toggle__cut{width:3px;height:16px;background:var(--accent)}
.anuime-toggle[data-character="mochi"]{background:var(--part-face);box-shadow:var(--part-soft);transition:transform var(--part-time) var(--part-ease)}
.anuime-toggle[data-character="mochi"]:active:not(:disabled){transform:scale(1.05,.9)}
.anuime-toggle[data-character="mochi"][aria-pressed="true"]{background:var(--part-hover);box-shadow:inset 0 0 0 2.5px var(--anuime-accent,var(--accent));font-weight:700}
.anuime-toggle[data-character="atlas"]{background:color-mix(in oklab,var(--part-face) 55%,var(--background));box-shadow:inset 0 -3px var(--input);transition:box-shadow .2s linear}
.anuime-toggle[data-character="atlas"][aria-pressed="true"]{background:var(--part-face);box-shadow:inset 0 -3px var(--part-live)}
.anuime-toggles{display:inline-flex;flex-wrap:wrap;gap:8px}
.anuime-toggles[data-character="atlas"]{gap:3px}
`;

/** A button that stays down until you press it again. */
export function AnuimeToggle({
  character = anuimeCharacter("kira"),
  recipe,
  pressed,
  defaultPressed = false,
  onPressedChange,
  children = "Toggle",
  className = "",
  onClick,
  ...props
}: AnuimeToggleProps) {
  const [active, setActive] = useAnuimeValue(pressed, defaultPressed, onPressedChange);
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "toggle");
  const system = resolved.structureSystem;
  return (
    <>
      <AnuimeFormStyle name="toggle" css={css} />
      <button
        type="button"
        {...props}
        aria-pressed={active}
        {...anuimePart(resolved)}
        data-anuime-component="toggle"
        className={`anuime-part anuime-toggle ${className}`}
        onClick={(event) => {
          onClick?.(event);
          if (!event.defaultPrevented) setActive(!active);
        }}
      >
        {system === "kira" ? <span aria-hidden="true" className="anuime-toggle__cut" /> : null}
        {system === "mochi" ? <AnuimePearl size={16} lit={active} /> : null}
        {system === "atlas" ? <AnuimeBolt size={18} seated={active} /> : null}
        {children}
      </button>
    </>
  );
}

/** Toggles where one is always on. */
export function AnuimeToggleGroup({
  character = anuimeCharacter("kira"),
  recipe,
  label = "View",
  options = [
    { value: "grid", label: "Grid" },
    { value: "list", label: "List" },
  ],
  value,
  onValueChange,
}: RecipeProps & {
  label?: string;
  options?: { value: string; label: ReactNode }[];
  value?: string;
  onValueChange?: (value: string) => void;
}) {
  const [selected, setSelected] = useAnuimeValue(value, options[0]?.value ?? "", onValueChange);
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "toggle");
  return (
    <div
      role="group"
      aria-label={label}
      {...anuimePart(resolved)}
      className="anuime-part anuime-toggles"
    >
      {options.map((option) => (
        <AnuimeToggle
          key={option.value}
          recipe={resolved}
          pressed={selected === option.value}
          onPressedChange={() => setSelected(option.value)}
        >
          {option.label}
        </AnuimeToggle>
      ))}
    </div>
  );
}
