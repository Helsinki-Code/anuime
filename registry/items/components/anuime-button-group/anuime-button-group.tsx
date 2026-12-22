"use client";

import {
  createContext,
  useContext,
  useState,
  type ButtonHTMLAttributes,
  type CSSProperties,
  type HTMLAttributes,
  type ReactNode,
} from "react";

import { AnuimeIcon, AnuimeStyle, anuimePart, moveFocus } from "@/lib/anuime-parts";
import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";

type RecipeProps = { character?: AnuimeCharacter; recipe?: AnuimeRecipeV2 };

const css = `
.anuime-seg{position:relative;isolation:isolate;display:inline-grid;grid-auto-flow:column;grid-auto-columns:minmax(0,1fr);max-width:100%;padding:4px;border-radius:calc(var(--part-r) + 1px);background:var(--part-well)}
.anuime-seg[data-character="kira"]{border-radius:var(--part-r-sheet);box-shadow:inset 0 0 0 1px var(--part-line)}
.anuime-seg[data-character="mochi"]{padding:6px}
.anuime-seg__item{position:relative;min-height:calc(var(--part-h) - 2px);min-width:0;border:0;border-radius:var(--part-r);padding:4px 16px;background:none;color:var(--part-mute);font-size:var(--part-text);font-weight:var(--part-weight);white-space:nowrap;cursor:pointer;transition:color var(--part-quick)}
.anuime-seg__item:hover:not(:disabled),.anuime-seg__item[aria-checked="true"]{color:var(--foreground)}
.anuime-seg__item:disabled{opacity:.42;cursor:not-allowed}
.anuime-seg[data-character="mochi"] .anuime-seg__item[aria-checked="true"]{color:var(--accent-foreground)}
.anuime-seg[data-character="atlas"] .anuime-seg__item[aria-checked="true"]{color:var(--primary-foreground)}
.anuime-seg__slab{position:absolute;z-index:-1;inset-block:4px;left:4px;width:calc((100% - 8px) / var(--seg-count));transform:translateX(calc(var(--seg-index) * 100%));transition:transform var(--part-time) var(--part-settle);pointer-events:none}
.anuime-seg[data-character="kira"] .anuime-seg__slab::before{content:"";position:absolute;inset:0 7px;border-radius:4px;background:var(--popover);box-shadow:inset 0 0 0 1px var(--anuime-border-strong,var(--border)),inset 0 -2px 0 var(--accent);transform:skewX(-17deg)}
.anuime-seg[data-character="mochi"] .anuime-seg__slab{inset-block:6px;left:6px;width:calc((100% - 12px) / var(--seg-count));border-radius:var(--part-r);background:var(--part-pink);box-shadow:var(--part-puff);transition-duration:.45s}
.anuime-seg[data-motion="still"] .anuime-seg__slab{transition:none}
.anuime-seg[data-character="atlas"] .anuime-seg__slab{border-radius:var(--part-r);background:radial-gradient(circle at 8px 50%,color-mix(in oklab,var(--primary-foreground) 55%,transparent) 2px,transparent 2.6px),radial-gradient(circle at calc(100% - 8px) 50%,color-mix(in oklab,var(--primary-foreground) 55%,transparent) 2px,transparent 2.6px),var(--primary)}
.anuime-group{display:inline-flex;max-width:100%;border-radius:var(--part-r)}
.anuime-group:is([data-character="kira"],[data-character="atlas"])>.anuime-group__item{border-radius:0}
.anuime-group:is([data-character="kira"],[data-character="atlas"])>.anuime-group__item:first-child{border-start-start-radius:var(--part-r);border-end-start-radius:var(--part-r)}
.anuime-group:is([data-character="kira"],[data-character="atlas"])>.anuime-group__item:last-child{border-start-end-radius:var(--part-r);border-end-end-radius:var(--part-r)}
.anuime-group__item{display:inline-flex;min-height:var(--part-h);align-items:center;justify-content:center;gap:8px;border:0;padding:4px var(--part-x);background:var(--part-face);color:var(--foreground);font-size:var(--part-text);font-weight:var(--part-weight);white-space:nowrap;cursor:pointer;transition:background-color var(--part-quick)}
.anuime-group:is([data-character="kira"],[data-character="atlas"])>.anuime-group__item+.anuime-group__item{border-left:1px solid var(--anuime-border-strong,var(--border))}
.anuime-group__item:hover:not(:disabled){background:var(--anuime-subtle-hover,var(--secondary))}
.anuime-group__item:disabled{opacity:.42;cursor:not-allowed}
.anuime-group .anuime-group__item:focus-visible{position:relative;z-index:1}
.anuime-group[data-character="kira"]{box-shadow:0 0 0 1.5px var(--anuime-border-strong,var(--border))}
.anuime-group[data-character="mochi"]{gap:2px;padding:4px;background:var(--part-face);box-shadow:var(--part-soft)}
.anuime-group[data-character="mochi"]>.anuime-group__item{min-height:calc(var(--part-h) - 8px);border-radius:var(--part-r)}
.anuime-group__item[data-tone="primary"]{background:var(--primary);color:var(--primary-foreground)}
.anuime-group[data-character="mochi"] .anuime-group__item[data-tone="primary"]{background:var(--part-pink);color:var(--accent-foreground)}
.anuime-group__item[data-tone="primary"]+.anuime-group__item[data-tone="primary"]{min-width:44px;padding-inline:12px}
.anuime-group:is([data-character="kira"],[data-character="atlas"])>.anuime-group__item[data-tone="primary"]+.anuime-group__item{border-left-color:color-mix(in oklab,currentColor 30%,transparent)}
.anuime-group__item[data-tone="primary"]:hover:not(:disabled){background:var(--primary);filter:brightness(1.08)}
.anuime-group[data-character="mochi"] .anuime-group__item[data-tone="primary"]:hover:not(:disabled){background:var(--part-pink)}
`;

const GroupRecipe = createContext<AnuimeRecipeV2 | undefined>(undefined);

export type AnuimeSegment = { id: string; label: ReactNode; disabled?: boolean };

export type AnuimeSegmentedControlProps = RecipeProps &
  Omit<HTMLAttributes<HTMLDivElement>, "onChange" | "defaultValue"> & {
    /** Names the choice for screen readers. */
    label: string;
    segments: readonly AnuimeSegment[];
    value?: string;
    defaultValue?: string;
    onValueChange?: (id: string) => void;
    /** Adds the choice to a form under this name. */
    name?: string;
  };

/** Pick one of a few. A slab slides under the choice; arrow keys move it. */
export function AnuimeSegmentedControl({
  character = anuimeCharacter("kira"),
  recipe,
  label,
  segments,
  value,
  defaultValue,
  onValueChange,
  name,
  className = "",
  style,
  ...props
}: AnuimeSegmentedControlProps) {
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "button-group");
  const [inner, setInner] = useState(defaultValue ?? segments[0]?.id);
  const current = value ?? inner;
  const index = Math.max(
    0,
    segments.findIndex((segment) => segment.id === current),
  );
  const choose = (id: string) => {
    if (id === current) return;
    setInner(id);
    onValueChange?.(id);
  };
  const track = { "--seg-count": segments.length, "--seg-index": index, ...style } as CSSProperties;
  return (
    <>
      <AnuimeStyle name="button-group" css={css} />
      <div
        role="radiogroup"
        aria-label={label}
        {...anuimePart(resolved)}
        data-anuime-component="segmented-control"
        className={`anuime-part anuime-seg ${className}`}
        style={track}
        onKeyDown={(event) => moveFocus(event)}
        {...props}
      >
        <span aria-hidden="true" className="anuime-seg__slab" />
        {segments.map((segment, position) => (
          <button
            key={segment.id}
            type="button"
            role="radio"
            aria-checked={position === index}
            tabIndex={position === index ? 0 : -1}
            disabled={segment.disabled}
            className="anuime-seg__item"
            onClick={() => choose(segment.id)}
            onFocus={() => choose(segment.id)}
          >
            {segment.label}
          </button>
        ))}
        {name ? <input type="hidden" name={name} value={current} /> : null}
      </div>
    </>
  );
}

export function AnuimeButtonGroup({
  character = anuimeCharacter("kira"),
  recipe,
  className = "",
  ...props
}: HTMLAttributes<HTMLDivElement> & RecipeProps) {
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "button-group");
  return (
    <GroupRecipe value={resolved}>
      <AnuimeStyle name="button-group" css={css} />
      <div
        role="group"
        {...anuimePart(resolved)}
        data-anuime-component="button-group"
        className={`anuime-part anuime-group ${className}`}
        {...props}
      />
    </GroupRecipe>
  );
}

export function AnuimeButtonGroupItem({
  character = anuimeCharacter("kira"),
  recipe,
  className = "",
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & RecipeProps) {
  const group = useContext(GroupRecipe);
  const { recipe: resolved } = resolveAnuimeRecipe(recipe ?? group, character, "button-group");
  return (
    <button
      type={type}
      {...anuimePart(resolved)}
      className={`anuime-part anuime-group__item ${className}`}
      {...props}
    />
  );
}

export function AnuimeSplitButton({
  character = anuimeCharacter("kira"),
  recipe,
  children = "Action",
  menuLabel = "More options",
  disabled,
  onPrimary,
  onMenu,
}: RecipeProps & {
  children?: ReactNode;
  menuLabel?: string;
  disabled?: boolean;
  onPrimary?: () => void;
  onMenu?: () => void;
}) {
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "button-group");
  return (
    <>
      <AnuimeStyle name="button-group" css={css} />
      <div
        role="group"
        {...anuimePart(resolved)}
        data-anuime-component="split-button"
        className="anuime-part anuime-group"
      >
        <button
          type="button"
          data-tone="primary"
          disabled={disabled}
          className="anuime-group__item"
          onClick={onPrimary}
        >
          {children}
        </button>
        <button
          type="button"
          data-tone="primary"
          aria-label={menuLabel}
          disabled={disabled}
          className="anuime-group__item"
          onClick={onMenu}
        >
          <AnuimeIcon name="down" />
        </button>
      </div>
    </>
  );
}
