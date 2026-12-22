"use client";

import { useId, useState, type CSSProperties, type InputHTMLAttributes } from "react";

import { AnuimeFormField, AnuimeFormStyle } from "@/lib/anuime-form-parts";
import { anuimePart } from "@/lib/anuime-parts";
import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";

export type AnuimeSliderProps = Omit<InputHTMLAttributes<HTMLInputElement>, "type"> & {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  label?: string;
  /** What to show for the current value, such as "68%". Shows the number by default. */
  output?: string;
};

const css = `
.anuime-slider{position:relative;display:block;height:46px}
.anuime-slider[data-character="atlas"]{height:58px}
.anuime-slider__output{font-weight:var(--part-weight);font-variant-numeric:tabular-nums}
.anuime-slider__track{position:absolute;top:20px;right:0;left:0;height:6px;border-radius:6px;background:linear-gradient(to right,var(--rest) var(--from),var(--fill) var(--from) var(--to),var(--rest) var(--to))}
.anuime-slider__track[data-character="kira"]{--fill:var(--ring);--rest:color-mix(in oklab,var(--foreground) 22%,transparent)}
.anuime-slider__track[data-character="mochi"]{--fill:var(--anuime-accent,var(--accent));--rest:color-mix(in oklab,var(--foreground) 24%,transparent);top:18px;height:10px;border-radius:5px;mask:radial-gradient(circle,black 0 4.2px,transparent 4.8px) 0 0/16px 10px}
.anuime-slider__track[data-character="atlas"]{--fill:var(--ring);--rest:var(--border);top:18px;height:8px;border-radius:0}
.anuime-slider__rule{position:absolute;right:11px;bottom:0;left:11px;height:12px;background:var(--part-mute);mask:linear-gradient(to right,black 0 1.5px,transparent 1.5px) 0 0/calc((100% - 1.5px)/10) 100%}
.anuime-slider__input{position:absolute;inset:0 0 auto;width:100%;height:44px;margin:0;appearance:none;background:none;cursor:pointer}
.anuime-slider__input:disabled{opacity:.5;cursor:not-allowed}
.anuime-slider__input[data-pair="true"]{pointer-events:none}
.anuime-slider__input::-webkit-slider-runnable-track{height:44px;background:none}
.anuime-slider__input::-moz-range-track{height:44px;background:none}
.anuime-slider__input::-webkit-slider-thumb{width:var(--thumb-w);height:var(--thumb-h);margin-top:calc((44px - var(--thumb-h))/2);appearance:none;border:0;border-radius:var(--thumb-r);background:var(--thumb);box-shadow:0 2px 6px color-mix(in oklab,black 34%,transparent);pointer-events:auto}
.anuime-slider__input::-moz-range-thumb{width:var(--thumb-w);height:var(--thumb-h);border:0;border-radius:var(--thumb-r);background:var(--thumb);box-shadow:0 2px 6px color-mix(in oklab,black 34%,transparent);pointer-events:auto}
.anuime-slider__input[data-character="kira"]{--thumb-w:12px;--thumb-h:32px;--thumb-r:3px;--thumb:linear-gradient(to right,var(--anuime-secondary-accent,var(--input)),white,var(--input))}
.anuime-slider__input[data-character="kira"]::-webkit-slider-thumb{transform:skewX(-17deg)}
.anuime-slider__input[data-character="kira"]::-moz-range-thumb{transform:skewX(-17deg)}
.anuime-slider__input[data-character="mochi"]{--thumb-w:36px;--thumb-h:36px;--thumb-r:50%;--thumb:radial-gradient(circle at 33% 27%,white 0 9%,transparent 24%),radial-gradient(circle at 38% 32%,white,var(--accent) 52%,color-mix(in oklab,var(--accent) 66%,var(--anuime-accent,var(--accent))))}
.anuime-slider__input[data-character="atlas"]{--thumb-w:22px;--thumb-h:42px;--thumb-r:0;--thumb:linear-gradient(var(--card),var(--card)) 50% 30%/2px 18px no-repeat,var(--anuime-border-strong,var(--input))}
.anuime-slider__input[data-character="atlas"]::-webkit-slider-thumb{clip-path:polygon(0 0,100% 0,100% 74%,50% 100%,0 74%)}
.anuime-slider__input[data-character="atlas"]::-moz-range-thumb{clip-path:polygon(0 0,100% 0,100% 74%,50% 100%,0 74%)}
.anuime-slider__pair{display:grid;max-width:24rem;gap:8px;margin:0;border:0;padding:0;font-size:16px}
.anuime-slider__legend{display:flex;width:100%;justify-content:space-between;gap:12px;padding:0;font-size:15px;font-weight:var(--part-weight)}
`;

const thumbWidth = { kira: 12, mochi: 36, atlas: 22 } as const;

/** Where a thumb's middle sits on the track, so the filled part meets it exactly. */
function place(value: number, min: number, max: number, system: keyof typeof thumbWidth) {
  const share = max > min ? (value - min) / (max - min) : 0;
  const thumb = thumbWidth[system];
  return `calc(${thumb / 2}px + (100% - ${thumb}px) * ${share.toFixed(4)})`;
}

export function AnuimeSlider({
  character = anuimeCharacter("kira"),
  recipe,
  label = "Value",
  output,
  min = 0,
  max = 100,
  value,
  defaultValue = 68,
  id,
  className = "",
  onChange,
  ...props
}: AnuimeSliderProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const [kept, setKept] = useState(Number(defaultValue));
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "slider");
  const system = resolved.structureSystem;
  const current = value === undefined ? kept : Number(value);
  return (
    <AnuimeFormField
      recipe={resolved}
      name="slider"
      css={css}
      label={label}
      htmlFor={inputId}
      noteId={`${inputId}-note`}
      aside={
        <output htmlFor={inputId} className="anuime-slider__output">
          {output ?? current}
        </output>
      }
    >
      <span
        className="anuime-slider"
        data-character={system}
        style={
          {
            "--from": "0%",
            "--to": place(current, Number(min), Number(max), system),
          } as CSSProperties
        }
      >
        <span aria-hidden="true" className="anuime-slider__track" data-character={system} />
        {system === "atlas" ? <span aria-hidden="true" className="anuime-slider__rule" /> : null}
        <input
          id={inputId}
          type="range"
          min={min}
          max={max}
          value={current}
          data-character={system}
          className={`anuime-slider__input ${className}`}
          onChange={(event) => {
            setKept(Number(event.target.value));
            onChange?.(event);
          }}
          {...props}
        />
      </span>
    </AnuimeFormField>
  );
}

/** Two thumbs on one track. Neither can pass the other. */
export function AnuimeRangeSlider({
  character = anuimeCharacter("atlas"),
  recipe,
  label = "Range",
  min = 0,
  max = 100,
  lower = 25,
  upper = 75,
  unit = "",
  onValueChange,
}: {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  label?: string;
  min?: number;
  max?: number;
  /** Where the lower thumb starts. */
  lower?: number;
  /** Where the upper thumb starts. */
  upper?: number;
  /** Follows both numbers, such as "mm". */
  unit?: string;
  onValueChange?: (lower: number, upper: number) => void;
}) {
  const [[low, high], setRange] = useState([lower, upper]);
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "slider");
  const system = resolved.structureSystem;
  const set = (nextLow: number, nextHigh: number) => {
    setRange([nextLow, nextHigh]);
    onValueChange?.(nextLow, nextHigh);
  };
  const shared = {
    type: "range",
    min,
    max,
    "data-pair": true,
    "data-character": system,
    className: "anuime-slider__input",
  } as const;
  return (
    <>
      <AnuimeFormStyle name="slider" css={css} />
      <fieldset
        {...anuimePart(resolved)}
        data-anuime-component="range-slider"
        className="anuime-part anuime-slider__pair"
      >
        <legend className="anuime-slider__legend">
          <span>{label}</span>
          <span>
            {low} to {high} {unit}
          </span>
        </legend>
        <span
          className="anuime-slider"
          data-character={system}
          style={
            {
              "--from": place(low, min, max, system),
              "--to": place(high, min, max, system),
            } as CSSProperties
          }
        >
          <span aria-hidden="true" className="anuime-slider__track" data-character={system} />
          {system === "atlas" ? <span aria-hidden="true" className="anuime-slider__rule" /> : null}
          <input
            {...shared}
            aria-label={`${label} minimum`}
            value={low}
            // At the far end both thumbs meet, and only the lower one can still move.
            style={{ zIndex: low >= max ? 2 : 1 }}
            onChange={(event) => set(Math.min(Number(event.target.value), high), high)}
          />
          <input
            {...shared}
            aria-label={`${label} maximum`}
            value={high}
            style={{ zIndex: 1 }}
            onChange={(event) => set(low, Math.max(Number(event.target.value), low))}
          />
        </span>
      </fieldset>
    </>
  );
}
