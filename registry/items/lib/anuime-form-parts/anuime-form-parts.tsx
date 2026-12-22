"use client";

import { useCallback, useState, type CSSProperties, type ReactNode } from "react";

import { AnuimeIcon, AnuimeStyle, anuimePart } from "@/lib/anuime-parts";
import type { AnuimeRecipeV2 } from "@/lib/anuime-recipe";

const css = `
.anuime-field{display:grid;width:100%;max-width:24rem;gap:8px;border:0;margin:0;padding:0;color:var(--foreground);font-size:16px}
.anuime-field[data-wide="true"]{max-width:38rem}
.anuime-field__head{display:flex;align-items:baseline;justify-content:space-between;gap:12px}
.anuime-field__label{padding:0;color:var(--foreground);font-size:15px;font-weight:var(--part-weight);line-height:1.4}
.anuime-field[data-character="kira"] .anuime-field__label{color:var(--part-mute);font-weight:450}
.anuime-field[data-character="mochi"] :is(.anuime-field__label,.anuime-field__note){padding-left:6px}
.anuime-field__note{display:flex;align-items:center;gap:8px;color:var(--part-mute);font-size:14px;line-height:1.45}
.anuime-field__note[data-error="true"]{color:var(--part-bad)}
.anuime-field__note .anuime-part-icon{width:17px;height:17px}
.anuime-box{position:relative;display:flex;width:100%;min-height:calc(var(--part-h) + 6px);align-items:center;color:var(--foreground)}
.anuime-box:has(:disabled){opacity:.5}
.anuime-box__input{width:100%;min-width:0;min-height:inherit;border:0;border-radius:inherit;padding:0 16px;background:none;color:inherit;font:inherit;font-size:16px;outline:0}
.anuime-box__input::placeholder{color:var(--part-mute);opacity:1}
.anuime-box__input:disabled{cursor:not-allowed}
.anuime-part .anuime-box__input:focus-visible{outline:0}
.anuime-box>.anuime-part-icon:first-child{flex:none;margin-left:14px;color:var(--part-mute)}
.anuime-box[data-character="kira"]{border:1.5px solid transparent;border-radius:8px;background:linear-gradient(var(--card),var(--card)) padding-box,linear-gradient(170deg,var(--input),var(--input)) border-box}
.anuime-box[data-character="kira"]:is(:focus-within,[data-open="true"]){background:linear-gradient(var(--card),var(--card)) padding-box,linear-gradient(var(--ring),var(--ring)) border-box;box-shadow:0 0 0 1px var(--ring)}
.anuime-box[data-character="kira"][data-error="true"]{background:linear-gradient(var(--card),var(--card)) padding-box,linear-gradient(var(--part-bad),var(--part-bad)) border-box}
.anuime-box[data-character="kira"][data-error="true"]::after{content:"";position:absolute;inset:-3px auto -3px 80%;width:6px;background:var(--card);transform:skewX(-17deg);pointer-events:none}
.anuime-box[data-character="kira"][data-error="true"]:focus-within{box-shadow:0 0 0 1px var(--part-bad)}
.anuime-box[data-character="mochi"]{border-radius:28px;background:var(--card);box-shadow:inset 0 3px 8px color-mix(in oklab,var(--foreground) 12%,transparent),inset 0 0 0 1.5px var(--input);transition:box-shadow .25s ease-out}
.anuime-box[data-character="mochi"] .anuime-box__input{padding-inline:20px}
.anuime-box[data-character="mochi"]:is(:focus-within,[data-open="true"]){box-shadow:inset 0 0 0 2.5px var(--ring),0 0 0 6px color-mix(in oklab,var(--accent) 34%,transparent)}
.anuime-box[data-character="mochi"][data-error="true"]{box-shadow:inset 0 0 0 2.5px var(--part-bad)}
.anuime-box[data-character="mochi"][data-error="true"]:focus-within{box-shadow:inset 0 0 0 2.5px var(--part-bad),0 0 0 6px color-mix(in oklab,var(--part-bad) 26%,transparent)}
.anuime-box[data-character="mochi"]>.anuime-part-icon:first-child{margin-left:18px}
.anuime-box[data-character="atlas"]{border-radius:var(--part-r);background:var(--muted);box-shadow:inset 0 -3px var(--input);transition:box-shadow .2s linear}
.anuime-box[data-character="atlas"]:is(:focus-within,[data-open="true"]){box-shadow:inset 0 -3px var(--ring),0 0 0 2px var(--ring)}
.anuime-box[data-character="atlas"][data-error="true"]{box-shadow:inset 0 -3px var(--part-bad)}
.anuime-box[data-character="atlas"][data-error="true"]:focus-within{box-shadow:inset 0 -3px var(--part-bad),0 0 0 2px var(--part-bad)}
.anuime-box>.anuime-part-icon:first-child+.anuime-box__input{padding-left:12px}
.anuime-list{position:absolute;z-index:40;top:calc(100% + 8px);right:0;left:0;max-height:min(320px,50vh);margin:0;padding:6px;overflow:auto;border-radius:var(--part-r-sheet);background:var(--part-sheet);color:var(--foreground);box-shadow:var(--part-edge),var(--part-lift);list-style:none}
.anuime-list[data-character="mochi"]{padding:8px}
.anuime-list[data-character="atlas"]{display:grid;gap:2px;padding:3px}
.anuime-list__row{display:flex;min-height:44px;align-items:center;gap:12px;border-radius:var(--part-r-row);padding:4px 14px;font-size:15px;cursor:pointer}
.anuime-list__row[data-character="atlas"]{background:var(--card);font-weight:600}
.anuime-list__row[aria-selected="true"]{background:var(--part-hover);color:var(--part-hover-ink)}
.anuime-list__none{padding:12px 14px;color:var(--part-mute);font-size:15px}
.anuime-mark{flex:none;overflow:visible;fill:none;stroke:currentColor}
.anuime-mark-eye[data-mark="kira"]{stroke-width:3.2;stroke-linecap:round}
.anuime-mark-eye[data-mark="kira"] circle{fill:var(--part-ink);stroke:none}
.anuime-mark-pearl[data-mark="mochi"]{display:inline-block;flex:none;width:var(--size);height:var(--size);border-radius:50%;background:radial-gradient(circle at 33% 27%,white 0 9%,transparent 24%),radial-gradient(circle at 38% 32%,white,var(--shine) 48%,var(--deep));box-shadow:0 1px 3px color-mix(in oklab,var(--foreground) 26%,transparent);transition:background .3s ease-out}
.anuime-mark-pearl[data-mark="mochi"][data-tone="pink"]{--shine:var(--accent);--deep:color-mix(in oklab,var(--accent) 66%,var(--anuime-secondary-accent,var(--accent)))}
.anuime-mark-pearl[data-mark="mochi"][data-tone="lavender"]{--shine:var(--anuime-secondary-accent,var(--secondary));--deep:color-mix(in oklab,var(--shine) 78%,black)}
.anuime-mark-pearl[data-mark="mochi"][data-tone="cream"]{--shine:color-mix(in oklab,var(--accent) 26%,white);--deep:color-mix(in oklab,var(--accent) 62%,white)}
.anuime-mark-pearl[data-mark="mochi"][data-lit="false"]{background:color-mix(in oklab,var(--foreground) 18%,transparent);box-shadow:none}
.anuime-mark-bloom[data-mark="mochi"]{stroke:var(--anuime-accent,var(--accent));stroke-width:1.4;stroke-linejoin:round}
.anuime-mark-bloom[data-mark="mochi"] path{fill:color-mix(in oklab,var(--accent) 46%,white)}
.anuime-mark-bloom[data-mark="mochi"] path:nth-of-type(n+3){fill:color-mix(in oklab,var(--accent) 24%,white)}
.anuime-mark-bloom[data-mark="mochi"] circle{fill:var(--accent)}
.anuime-mark-moon[data-mark="mochi"]{stroke:none}
.anuime-mark-moon[data-mark="mochi"] circle{fill:color-mix(in oklab,var(--foreground) 16%,transparent);stroke:var(--input);stroke-width:1.5}
.anuime-mark-moon[data-mark="mochi"] path{fill:color-mix(in oklab,var(--accent) 80%,white);stroke:var(--anuime-accent,var(--accent));stroke-width:1.2}
.anuime-mark-bolt[data-mark="atlas"]{stroke:var(--input);stroke-width:2;transition:transform .45s var(--part-settle)}
.anuime-mark-bolt[data-mark="atlas"][data-in="true"]{fill:var(--primary);stroke:var(--primary-foreground);transform:rotate(.5turn)}
`;

/** The shared field styles plus the component's own, each written once per page. */
export function AnuimeFormStyle({ name, css: own }: { name: string; css?: string }) {
  return (
    <>
      <AnuimeStyle name="form-parts" css={css} />
      {own ? <AnuimeStyle name={name} css={own} /> : null}
    </>
  );
}

export type AnuimeFormFieldProps = {
  recipe: AnuimeRecipeV2;
  /** The component's name, used for its styles and its `data-anuime-component`. */
  name: string;
  css?: string;
  label: ReactNode;
  /** The control the label belongs to. */
  htmlFor: string;
  /** Sits at the end of the label's line, such as a current value. */
  aside?: ReactNode;
  hint?: ReactNode;
  error?: ReactNode;
  noteId: string;
  /** Read the note out when it changes. */
  live?: boolean;
  wide?: boolean;
  children: ReactNode;
};

/** A label, a control and the note under it. */
export function AnuimeFormField({
  recipe,
  name,
  css: own,
  label,
  htmlFor,
  aside,
  hint,
  error,
  noteId,
  live,
  wide,
  children,
}: AnuimeFormFieldProps) {
  return (
    <>
      <AnuimeFormStyle name={name} css={own} />
      <div
        {...anuimePart(recipe)}
        data-anuime-component={name}
        data-wide={wide || undefined}
        className="anuime-part anuime-field"
      >
        <div className="anuime-field__head">
          <label className="anuime-field__label" htmlFor={htmlFor}>
            {label}
          </label>
          {aside}
        </div>
        {children}
        <AnuimeNote id={noteId} hint={hint} error={error} live={live} />
      </div>
    </>
  );
}

/** The line under a control: a hint, or what went wrong. */
export function AnuimeNote({
  id,
  hint,
  error,
  live,
}: {
  id: string;
  hint?: ReactNode;
  error?: ReactNode;
  live?: boolean;
}) {
  if (!hint && !error && !live) return null;
  return (
    <span
      id={id}
      className="anuime-field__note"
      data-error={Boolean(error) || undefined}
      aria-live={live || error ? "polite" : undefined}
    >
      {error ? <AnuimeIcon name="alert" /> : null}
      {error || hint}
    </span>
  );
}

/** The well a text control sits in. */
export function AnuimeBox({
  recipe,
  error,
  open,
  className = "",
  children,
}: {
  recipe: AnuimeRecipeV2;
  error?: boolean;
  open?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span
      data-character={recipe.structureSystem}
      data-error={error || undefined}
      data-open={open || undefined}
      className={`anuime-box ${className}`}
    >
      {children}
    </span>
  );
}

/** Kira's eye, open or closed. */
export function AnuimeEye({ open, size = 20 }: { open: boolean; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 40 40"
      width={size}
      height={size}
      data-mark="kira"
      className="anuime-mark anuime-mark-eye"
    >
      {open ? (
        <>
          <path d="M4 20Q20 6 36 20Q20 34 4 20Z" />
          <circle cx="20" cy="20" r="5" />
        </>
      ) : (
        <path d="M4 18Q20 30 36 18" />
      )}
    </svg>
  );
}

/** One of Mochi's pearls. An unlit pearl is an empty place. */
export function AnuimePearl({
  size = 20,
  tone = "pink",
  lit = true,
}: {
  size?: number;
  tone?: "pink" | "lavender" | "cream";
  lit?: boolean;
}) {
  return (
    <span
      aria-hidden="true"
      data-tone={tone}
      data-lit={lit}
      data-mark="mochi"
      className="anuime-mark-pearl"
      style={{ "--size": `${size}px` } as CSSProperties}
    />
  );
}

const petal = "M24 41C13 33 12 18 24 6C36 18 35 33 24 41Z";

/** Mochi's bloom. Closed, it is a whole pearl. */
export function AnuimeBloom({ open, size = 34 }: { open: boolean; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 48 48"
      width={size}
      height={size}
      data-mark="mochi"
      className="anuime-mark anuime-mark-bloom"
    >
      {open ? (
        <>
          {[-66, 66, -34, 34, 0].map((turn) => (
            <path
              key={turn}
              d={petal}
              transform={`rotate(${turn} 24 41) translate(24 41) scale(.94) translate(-24 -41)`}
            />
          ))}
          <circle cx="24" cy="33" r="5.5" />
        </>
      ) : (
        <circle cx="24" cy="25" r="15" />
      )}
    </svg>
  );
}

/** Mochi's moon. `phase` runs from 0 (new) through .5 (full) and back to 1. */
export function AnuimeMoon({ phase = 0.5, size = 32 }: { phase?: number; size?: number }) {
  const radius = 18;
  const lean = Math.cos(2 * Math.PI * phase);
  const inner = (Math.abs(lean) * radius).toFixed(2);
  const waxing = phase <= 0.5;
  const back = waxing === lean > 0 ? 0 : 1;
  return (
    <svg
      aria-hidden="true"
      viewBox="-20 -20 40 40"
      width={size}
      height={size}
      data-mark="mochi"
      className="anuime-mark anuime-mark-moon"
    >
      <circle r={radius} />
      <path
        d={`M0 ${-radius}A${radius} ${radius} 0 0 ${waxing ? 1 : 0} 0 ${radius}A${inner} ${radius} 0 0 ${back} 0 ${-radius}Z`}
      />
    </svg>
  );
}

/** Atlas's bolt. Seated, it has turned half way round and shows its slot. */
export function AnuimeBolt({ seated, size = 24 }: { seated: boolean; size?: number }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="-12 -12 24 24"
      width={size}
      height={size}
      data-in={seated}
      data-mark="atlas"
      className="anuime-mark anuime-mark-bolt"
    >
      <path d="M-10 0L-5 -8.7H5L10 0L5 8.7H-5Z" />
      {seated ? <path d="M-4 0H4M0 -4V4" /> : null}
    </svg>
  );
}

/** A value the parent may own. Without `value`, the component keeps it. */
export function useAnuimeValue<Value>(
  value: Value | undefined,
  defaultValue: Value,
  onChange?: (value: Value) => void,
): [Value, (next: Value) => void] {
  const [kept, setKept] = useState(defaultValue);
  const set = useCallback(
    (next: Value) => {
      setKept(next);
      onChange?.(next);
    },
    [onChange],
  );
  return [value === undefined ? kept : value, set];
}

/** Put a value in an input as if it had been typed, so its own change events still run. */
export function typeInto(input: HTMLInputElement, value: string) {
  Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set?.call(input, value);
  input.dispatchEvent(new Event("input", { bubbles: true }));
}
