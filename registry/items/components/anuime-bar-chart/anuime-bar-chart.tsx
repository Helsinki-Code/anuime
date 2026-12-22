"use client";

import { useState, type CSSProperties, type HTMLAttributes } from "react";

import { AnuimeFormStyle, AnuimePearl } from "@/lib/anuime-form-parts";
import { anuimePart, moveFocus } from "@/lib/anuime-parts";
import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";

export type AnuimeBar = { label: string; value: number };
type AnuimeBarChartOwnProps = {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  /** What the chart shows, for people who cannot see it. */
  label: string;
  bars: readonly AnuimeBar[];
  /** What is being counted, such as "orders". */
  unit?: string;
  /** The top of the chart. Without it, the tallest bar. */
  max?: number;
  /** A dashed line to stay under. Bars over it change colour. */
  limit?: number;
  /** Added to the root element's classes. */
  className?: string;
};
export type AnuimeBarChartProps = AnuimeBarChartOwnProps &
  Omit<HTMLAttributes<HTMLDivElement>, keyof AnuimeBarChartOwnProps>;

const css = `
.anuime-bars{width:100%;max-width:34rem;color:var(--foreground)}
.anuime-bars__now{margin:0 0 14px;color:var(--part-mute);font-size:16px}
.anuime-bars__now b{margin-inline-end:6px;color:var(--foreground);font-size:32px;font-weight:600;line-height:1.1}
.anuime-bars[data-character="mochi"] .anuime-bars__now b{font-size:36px;font-weight:700}
.anuime-bars[data-character="atlas"] .anuime-bars__now b{font-family:var(--anuime-heading-font,inherit);font-size:36px;font-weight:700}
.anuime-bars__plot{position:relative;display:grid;grid-auto-columns:minmax(0,1fr);grid-auto-flow:column;gap:4px}
.anuime-bars__bar{display:grid;gap:8px;justify-items:center;border:0;padding:0;background:none;color:var(--part-mute);font-size:14px;cursor:pointer}
.anuime-bars__bar[aria-pressed="true"]{color:var(--foreground);font-weight:600}
.anuime-bars__column{display:flex;width:100%;height:184px;flex-direction:column-reverse;align-items:center;gap:3px}
.anuime-bars__solid{width:min(28px,62%);height:var(--tall);background:var(--input);clip-path:polygon(0 8px,100% 0,100% 100%,0 100%);transition:background var(--part-quick)}
.anuime-bars__bar[aria-pressed="true"] .anuime-bars__solid{background:var(--anuime-accent,var(--accent))}
.anuime-bars__solid[data-over="true"],.anuime-bars__bar[aria-pressed="true"] .anuime-bars__solid[data-over="true"]{background:var(--part-warn)}
.anuime-bars__block{width:calc(100% - 4px);height:15.7px;flex:none;background:var(--input);transition:background var(--part-quick)}
.anuime-bars__bar[aria-pressed="true"] .anuime-bars__block{background:var(--primary)}
.anuime-bars__block[data-over="true"],.anuime-bars__bar[aria-pressed="true"] .anuime-bars__block[data-over="true"]{background:var(--part-warn)}
.anuime-bars__limit{position:absolute;z-index:1;top:calc(184px - var(--line));right:0;left:0;border-top:2px dashed var(--part-warn);pointer-events:none}
.anuime-bars__limit span{position:absolute;right:0;bottom:4px;padding:0 6px;background:var(--background);color:var(--part-warn);font-size:13px;font-weight:600}
`;

/** Bars you can point at or walk with the arrow keys, and the number for the one you are on. */
export function AnuimeBarChart({
  character = anuimeCharacter("atlas"),
  recipe,
  label,
  bars,
  unit = "",
  max,
  limit,
  className = "",
  ...props
}: AnuimeBarChartProps) {
  const tallest = Math.max(...bars.map((bar) => bar.value), limit ?? 0, 1);
  const top = max && max > 0 ? max : tallest;
  const [chosen, setChosen] = useState(() =>
    bars.reduce((best, bar, index) => (bar.value > (bars[best]?.value ?? 0) ? index : best), 0),
  );
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "bar-chart");
  const system = resolved.structureSystem;
  const now = bars[chosen];
  const share = (value: number) => Math.max(0, Math.min(1, value / top));
  return (
    <>
      <AnuimeFormStyle name="bar-chart" css={css} />
      <div
        {...props}
        {...anuimePart(resolved)}
        data-anuime-component="bar-chart"
        role="group"
        aria-label={label}
        className={`anuime-part anuime-bars ${className}`}
      >
        <p aria-hidden="true" className="anuime-bars__now">
          {now ? (
            <>
              <b>{now.value}</b>
              {unit ? `${unit}, ${now.label}` : now.label}
            </>
          ) : (
            "Nothing to show yet"
          )}
        </p>
        <div
          className="anuime-bars__plot"
          onKeyDown={(event) => moveFocus(event)}
          role="presentation"
        >
          {limit === undefined ? null : (
            <span
              className="anuime-bars__limit"
              style={{ "--line": `${share(limit) * 184}px` } as CSSProperties}
            >
              <span>Limit {limit}</span>
            </span>
          )}
          {bars.map((bar, index) => (
            <button
              key={bar.label}
              type="button"
              aria-pressed={index === chosen}
              aria-label={`${bar.label}, ${bar.value} ${unit}`.trim()}
              tabIndex={index === chosen ? 0 : -1}
              className="anuime-bars__bar"
              onPointerEnter={() => setChosen(index)}
              onFocus={() => setChosen(index)}
              onClick={() => setChosen(index)}
            >
              <span className="anuime-bars__column">
                <Column
                  system={system}
                  share={share(bar.value)}
                  chosen={index === chosen}
                  limit={limit === undefined ? undefined : share(limit)}
                />
              </span>
              <span>{bar.label}</span>
            </button>
          ))}
        </div>
      </div>
    </>
  );
}

const steps = { mochi: 8, atlas: 10 } as const;

function Column({
  system,
  share,
  chosen,
  limit,
}: {
  system: AnuimeRecipeV2["structureSystem"];
  share: number;
  chosen: boolean;
  limit?: number;
}) {
  if (system === "kira") {
    return (
      <span
        data-over={limit !== undefined && share > limit}
        className="anuime-bars__solid"
        style={{ "--tall": `${share * 100}%` } as CSSProperties}
      />
    );
  }
  const whole = steps[system];
  // A small amount still shows one mark, so nothing but nothing looks empty.
  const count = share > 0 ? Math.max(1, Math.round(share * whole)) : 0;
  const marks = Array.from({ length: count }, (_, index) => index + 1);
  return marks.map((mark) =>
    system === "mochi" ? (
      <AnuimePearl key={mark} size={20} tone={chosen ? "pink" : "lavender"} />
    ) : (
      <span
        key={mark}
        data-over={limit !== undefined && mark / whole > limit + 0.001}
        className="anuime-bars__block"
      />
    ),
  );
}
