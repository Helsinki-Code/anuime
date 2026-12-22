"use client";

import { useId, type KeyboardEvent } from "react";

import { AnuimeFormStyle, AnuimePearl, useAnuimeValue } from "@/lib/anuime-form-parts";
import { AnuimeIcon, anuimePart } from "@/lib/anuime-parts";
import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";

export type AnuimeNumberStepperProps = {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  label: string;
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
  /** Follows the number when it is read out, such as "seats". */
  unit?: string;
  /** Sends the number with a form. */
  name?: string;
  disabled?: boolean;
  className?: string;
};

const css = `
.anuime-count{display:inline-grid;justify-items:start;gap:8px;color:var(--foreground)}
.anuime-count__label{font-size:15px;font-weight:var(--part-weight)}
.anuime-count__row{display:inline-flex;align-items:center}
.anuime-count[data-disabled="true"]{opacity:.5}
.anuime-count__button{display:grid;width:54px;height:54px;place-items:center;border:0;border-radius:7px;padding:0;background:none;color:inherit;cursor:pointer;touch-action:manipulation}
.anuime-count__button:disabled{opacity:.4;cursor:not-allowed}
.anuime-count__value{display:grid;min-width:54px;height:54px;place-items:center;border-radius:5px;padding:0 4px;font-size:24px;font-weight:600}
.anuime-count__value:focus-visible{outline:2px solid var(--ring);outline-offset:-3px}
.anuime-count__row[data-character="kira"]{border:1.5px solid transparent;border-radius:8px;background:var(--part-face) padding-box,var(--part-pipe) border-box}
.anuime-count__button[data-character="kira"]:hover:not(:disabled){color:var(--part-ink)}
.anuime-count__pearls{display:flex;gap:7px;padding-left:6px}
.anuime-count__row[data-character="mochi"]{gap:6px;border-radius:99px;padding:6px;background:var(--part-face);box-shadow:var(--part-soft)}
.anuime-count__button[data-character="mochi"]{width:50px;height:50px;border-radius:50%;background:var(--part-hover);transition:transform var(--part-time) var(--part-ease)}
.anuime-count__button[data-character="mochi"]:active:not(:disabled){transform:scale(.88)}
.anuime-count__value[data-character="mochi"]{border-radius:20px;font-size:26px;font-weight:700}
.anuime-count__row[data-character="atlas"]{gap:3px}
.anuime-count__button[data-character="atlas"]{height:60px;border-radius:0;background:var(--part-face)}
.anuime-count__button[data-character="atlas"]:hover:not(:disabled){background:var(--part-hover);color:var(--part-hover-ink)}
.anuime-count__value[data-character="atlas"]{display:flex;min-width:0;height:60px;gap:3px;border-radius:0;padding:0;font-family:var(--anuime-heading-font,inherit);font-size:36px;font-weight:700}
.anuime-count__digit{position:relative;display:block;width:40px;height:60px;overflow:hidden;background:var(--muted);line-height:60px;text-align:center}
.anuime-count__digit::after{content:"";position:absolute;inset:0;background:linear-gradient(color-mix(in oklab,black 30%,transparent),transparent 28% 72%,color-mix(in oklab,black 30%,transparent))}
.anuime-count__reel{display:block;white-space:pre;transition:transform .4s var(--part-settle)}
`;

/** Atlas's counter: each digit is a reel that rolls to its number. */
function Reels({ value, digits }: { value: number; digits: number }) {
  return (
    <>
      {value < 0 ? "-" : null}
      {String(Math.abs(value))
        .padStart(digits, "0")
        .split("")
        .map((digit, index, all) => (
          // Count places from the right, so a new leading digit does not re-roll the others.
          <span key={all.length - index} className="anuime-count__digit">
            <span
              className="anuime-count__reel"
              style={{ transform: `translateY(${Number(digit) * -10}%)` }}
            >
              {"0\n1\n2\n3\n4\n5\n6\n7\n8\n9"}
            </span>
          </span>
        ))}
    </>
  );
}

/** A number with a button on each side. Arrow keys, Page Up and Down, Home and End change it too. */
export function AnuimeNumberStepper({
  character = anuimeCharacter("kira"),
  recipe,
  label,
  value,
  defaultValue = 0,
  onValueChange,
  min = 0,
  max = 99,
  step = 1,
  unit,
  name,
  disabled,
  className = "",
}: AnuimeNumberStepperProps) {
  const labelId = useId();
  const [current, set] = useAnuimeValue(value, defaultValue, onValueChange);
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "number-stepper");
  const system = resolved.structureSystem;
  const move = (next: number) => {
    // Steps such as 0.1 would otherwise drift to 0.30000000000000004.
    const tidy = Number(Math.min(max, Math.max(min, next)).toFixed(6));
    if (!disabled && tidy !== current) set(tidy);
  };
  const keys = (event: KeyboardEvent) => {
    const moves: Record<string, number> = {
      ArrowUp: current + step,
      ArrowRight: current + step,
      ArrowDown: current - step,
      ArrowLeft: current - step,
      PageUp: current + step * 10,
      PageDown: current - step * 10,
      Home: min,
      End: max,
    };
    const next = moves[event.key];
    if (next === undefined) return;
    event.preventDefault();
    move(next);
  };
  const button = (icon: "minus" | "plus", word: string, next: number, stopped: boolean) => (
    <button
      type="button"
      // The number itself takes the arrow keys, so these stay out of the Tab order.
      tabIndex={-1}
      aria-label={`${word}: ${label}`}
      disabled={disabled || stopped}
      data-character={system}
      className="anuime-count__button"
      onClick={() => move(next)}
    >
      <AnuimeIcon name={icon} />
    </button>
  );
  const places = max - min;
  return (
    <>
      <AnuimeFormStyle name="number-stepper" css={css} />
      <div
        role="group"
        aria-labelledby={labelId}
        {...anuimePart(resolved)}
        data-anuime-component="number-stepper"
        data-disabled={disabled || undefined}
        className={`anuime-part anuime-count ${className}`}
      >
        <span id={labelId} className="anuime-count__label">
          {label}
        </span>
        {system === "mochi" && min === 0 && step === 1 && places <= 10 ? (
          <span className="anuime-count__pearls" aria-hidden="true">
            {Array.from({ length: places }, (_, index) => (
              <AnuimePearl
                key={index}
                size={24}
                tone={(["pink", "lavender", "cream"] as const)[index % 3]}
                lit={index < current}
              />
            ))}
          </span>
        ) : null}
        <span className="anuime-count__row" data-character={system}>
          {button("minus", "Less", current - step, current <= min)}
          <span
            role="spinbutton"
            tabIndex={disabled ? -1 : 0}
            aria-labelledby={labelId}
            aria-valuenow={current}
            aria-valuemin={min}
            aria-valuemax={max}
            aria-valuetext={unit ? `${current} ${unit}` : undefined}
            aria-disabled={disabled || undefined}
            data-character={system}
            className="anuime-count__value"
            onKeyDown={keys}
          >
            {system === "atlas" && Number.isInteger(current) ? (
              <Reels value={current} digits={String(max).length} />
            ) : (
              current
            )}
          </span>
          {button("plus", "More", current + step, current >= max)}
        </span>
        {name ? <input type="hidden" name={name} value={current} disabled={disabled} /> : null}
      </div>
    </>
  );
}
