"use client";

import type { CSSProperties } from "react";

import { useAnuimeValue } from "@/lib/anuime-form-parts";
import { AnuimeSpecialStyle, anuimeOwn, useAnuimeOrder } from "@/lib/anuime-special-parts";

export type AnuimeLoadStackItem = {
  /** Each name must be different. */
  name: string;
  /** How much it weighs. Heavier beams belong lower down. */
  weight: number;
};

export type AnuimeLoadStackProps = {
  /** What is being stacked, for screen readers. */
  label: string;
  items: AnuimeLoadStackItem[];
  /** Names from the top down. Leave it out and the stack keeps its own order. */
  order?: string[];
  onOrderChange?: (order: string[]) => void;
  /** Written after each weight. */
  unit?: string;
  className?: string;
};

const css = `
.anuime-load-stack{width:100%;max-width:520px;color:var(--foreground)}
.anuime-load-stack__beams{display:grid;width:82%;justify-items:center;gap:4px;margin:20px auto 0;padding:0;list-style:none;transform:rotate(var(--tilt));transform-origin:100% 100%}
.anuime-load-stack[data-character="atlas"] .anuime-load-stack__beams{transition:transform .5s var(--part-settle)}
.anuime-load-stack__beam{position:relative;width:var(--wide);transform:translateY(var(--y,0))}
.anuime-load-stack__beam[data-held="true"]{z-index:2}
.anuime-load-stack__grip{display:flex;width:100%;min-height:48px;align-items:center;justify-content:space-between;gap:10px;border:0;padding:6px 14px;background:var(--part-face);box-shadow:inset 0 0 0 1.5px var(--input);color:inherit;font:inherit;font-size:16px;font-weight:600;cursor:grab;touch-action:none}
.anuime-load-stack__grip>small{color:var(--part-mute);font-size:15px;white-space:nowrap}
.anuime-load-stack__beam[data-over="true"] .anuime-load-stack__grip{box-shadow:inset 0 0 0 1.5px var(--input),inset 0 -5px oklch(.7 .19 45)}
.anuime-load-stack[data-holds="true"] .anuime-load-stack__grip{background:var(--primary);color:var(--primary-foreground)}
.anuime-load-stack[data-holds="true"] small{color:inherit}
.anuime-load-stack__beam[data-held="true"] .anuime-load-stack__grip{box-shadow:0 0 0 3px var(--ring);cursor:grabbing}
.anuime-load-stack__ground{height:8px;margin-top:4px;background:repeating-linear-gradient(to right,var(--input) 0 14px,transparent 14px 20px)}
.anuime-load-stack__say{display:block;margin-top:12px;text-align:center}
`;

/** How far out of order the stack is: every heavy beam over a light one counts by the difference. */
function strain(weights: number[]) {
  let total = 0;
  weights.forEach((above, index) => {
    for (const below of weights.slice(index + 1)) if (above > below) total += above - below;
  });
  return total;
}

/** Atlas's order. Heavy things go at the bottom, and the stack leans until they do. */
export function AnuimeLoadStack({
  label,
  items,
  order,
  onOrderChange,
  unit = "t",
  className = "",
}: AnuimeLoadStackProps) {
  const [names, setNames] = useAnuimeValue(
    order,
    items.map((item) => item.name),
    onOrderChange,
  );
  const {
    items: placed,
    held,
    handle,
  } = useAnuimeOrder({ value: names, defaultValue: names, onValueChange: setNames });
  const weights = placed.map((name) => items.find((item) => item.name === name)?.weight ?? 0);
  const heaviest = Math.max(1, ...weights);
  const bad = strain(weights);
  const say =
    bad === 0
      ? "It holds. System locked."
      : bad < 4
        ? "One beam is carrying more than it should."
        : bad < 14
          ? "That's not ideal."
          : "Everyone step back, please.";
  return (
    <>
      <AnuimeSpecialStyle name="load-stack" css={css} />
      <div
        {...anuimeOwn("atlas")}
        data-anuime-component="load-stack"
        data-holds={bad === 0}
        className={`anuime-part anuime-load-stack ${className}`}
      >
        <ol
          aria-label={label}
          className="anuime-load-stack__beams"
          style={{ "--tilt": held ? "0deg" : `${Math.min(6, bad * 0.7)}deg` } as CSSProperties}
        >
          {placed.map((name, index) => {
            const lifted = held?.name === name;
            const over = index < placed.length - 1 && weights[index] > weights[index + 1];
            return (
              <li
                key={name}
                data-held={lifted || undefined}
                data-over={over || undefined}
                className="anuime-load-stack__beam"
                style={
                  {
                    "--wide": `${40 + (weights[index] / heaviest) * 60}%`,
                    ...(lifted ? { "--y": `${held.y}px` } : {}),
                  } as CSSProperties
                }
              >
                <button
                  {...handle(name)}
                  type="button"
                  aria-label={`${name}, ${weights[index]} ${unit}, level ${index + 1} from the top. Use the arrow keys to move.`}
                  className="anuime-load-stack__grip"
                >
                  {name}
                  <small>
                    {weights[index]} {unit}
                  </small>
                </button>
              </li>
            );
          })}
        </ol>
        <div aria-hidden="true" className="anuime-load-stack__ground" />
        <span aria-live="polite" className="anuime-status anuime-load-stack__say">
          {say}
        </span>
      </div>
    </>
  );
}
