"use client";

import type { CSSProperties, HTMLAttributes, ReactNode } from "react";

import { AnuimeIcon, AnuimeStyle, anuimePart, type AnuimeTone } from "@/lib/anuime-parts";
import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";

export type AnuimeMetricCardProps = HTMLAttributes<HTMLElement> & {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  label: ReactNode;
  value: ReactNode;
  delta?: ReactNode;
  /** Which way it moved. The arrow does not say if that is good: `tone` does. */
  direction?: "up" | "down" | "flat";
  tone?: AnuimeTone;
  /** The numbers behind it, oldest first, drawn along the bottom. */
  points?: readonly number[];
};

const css = `
.anuime-metric{position:relative;display:grid;width:100%;container-type:inline-size;align-content:start;overflow:hidden;color:var(--foreground)}
.anuime-metric__label{margin:0;color:var(--part-mute);font-size:15px}
.anuime-metric__value{font-size:clamp(26px,20cqi,44px);font-weight:600;line-height:1.2;overflow-wrap:anywhere}
.anuime-metric__delta{display:inline-flex;align-items:center;gap:4px;color:var(--part-mute);font-size:15px;font-weight:600}
.anuime-metric__delta svg{width:16px;height:16px}
.anuime-metric__delta[data-tone="success"]{color:var(--part-ok)}
.anuime-metric__delta[data-tone="warning"]{color:var(--part-warn)}
.anuime-metric__delta[data-tone="error"]{color:var(--part-bad)}
.anuime-metric__trend{display:block;height:64px;margin-top:14px}
.anuime-metric__trend path{fill:none;vector-effect:non-scaling-stroke}
.anuime-metric[data-character="kira"]{border:1.5px solid transparent;border-radius:8px;padding:22px 24px;background:var(--part-face) padding-box,var(--part-pipe) border-box}
.anuime-metric[data-character="kira"] .anuime-metric__trend{width:calc(100% + 48px);margin:14px -24px -22px}
.anuime-metric[data-character="kira"] .anuime-metric__trend path{stroke:var(--anuime-accent,var(--accent));stroke-width:2}
.anuime-metric[data-character="mochi"]{border-radius:30px;padding:22px 26px;background:var(--part-face);box-shadow:var(--part-soft)}
.anuime-metric[data-character="mochi"] .anuime-metric__label{font-weight:700}
.anuime-metric[data-character="mochi"] .anuime-metric__value{font-size:clamp(26px,20cqi,52px);font-weight:700}
.anuime-metric[data-character="mochi"] .anuime-metric__trend{width:100%;overflow:visible}
.anuime-metric[data-character="mochi"] .anuime-metric__trend path{stroke:var(--anuime-secondary-accent,var(--accent));stroke-width:2.5}
.anuime-metric[data-character="mochi"] .anuime-metric__trend circle{fill:var(--accent);stroke:var(--popover);stroke-width:2}
.anuime-metric[data-character="atlas"]{padding:20px 22px;background:var(--part-face)}
.anuime-metric[data-character="atlas"] .anuime-metric__value{font-family:var(--anuime-heading-font,inherit);font-size:clamp(28px,22cqi,58px);font-weight:700;line-height:1.05}
.anuime-metric[data-character="atlas"] .anuime-metric__trend{display:flex;height:76px;align-items:flex-end;gap:3px;border-top:2px dashed var(--part-line)}
.anuime-metric[data-character="atlas"] .anuime-metric__trend i{flex:1;height:var(--tall);background:var(--input)}
.anuime-metric[data-character="atlas"] .anuime-metric__trend i:last-child{background:var(--part-live)}
`;

const arrows = { up: "up", down: "down", flat: "minus" } as const;
const words = { up: "Up", down: "Down", flat: "No change" } as const;

/** The points as places on a 240 by 64 drawing, with room for the marks at the edges. */
function place(points: readonly number[], inset: number) {
  const low = Math.min(...points);
  const span = Math.max(...points) - low || 1;
  return points.map((point, index) => ({
    x: inset + (index / Math.max(points.length - 1, 1)) * (240 - inset * 2),
    y: 56 - ((point - low) / span) * 46,
  }));
}

/** One number that matters, how it moved, and the numbers behind it. */
export function AnuimeMetricCard({
  character = anuimeCharacter("atlas"),
  recipe,
  label,
  value,
  delta,
  direction = "flat",
  tone,
  points,
  className = "",
  ...props
}: AnuimeMetricCardProps) {
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character);
  const system = resolved.structureSystem;
  const drawn = points && points.length > 1 ? points : null;
  return (
    <>
      <AnuimeStyle name="metric-card" css={css} />
      <article
        {...anuimePart(resolved)}
        data-anuime-component="metric-card"
        data-direction={direction}
        className={`anuime-part anuime-metric ${className}`}
        {...props}
      >
        <p className="anuime-metric__label">{label}</p>
        <strong className="anuime-metric__value">{value}</strong>
        {delta ? (
          <span data-tone={tone} className="anuime-metric__delta">
            <AnuimeIcon name={arrows[direction]} />
            <span className="sr-only">{words[direction]}</span>
            {delta}
          </span>
        ) : null}
        {drawn ? <Trend system={system} points={drawn} /> : null}
      </article>
    </>
  );
}

function Trend({
  system,
  points,
}: {
  system: AnuimeRecipeV2["structureSystem"];
  points: readonly number[];
}) {
  if (system === "atlas") {
    const top = Math.max(...points, 1);
    return (
      <span aria-hidden="true" className="anuime-metric__trend">
        {points.map((point, index) => (
          <i
            // The numbers are a history, so a place in it is what tells two bars apart.
            key={`${index}-${point}`}
            style={{ "--tall": `${Math.max(3, (point / top) * 88)}%` } as CSSProperties}
          />
        ))}
      </span>
    );
  }
  const places = place(points, system === "mochi" ? 10 : 0);
  const line = places.map(({ x, y }, index) => {
    if (index === 0) return `M${x} ${y}`;
    if (system === "kira") return `L${x} ${y}`;
    const before = places[index - 1];
    const middle = (before.x + x) / 2;
    return `C${middle} ${before.y} ${middle} ${y} ${x} ${y}`;
  });
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 240 64"
      preserveAspectRatio={system === "kira" ? "none" : "xMidYMid meet"}
      className="anuime-metric__trend"
    >
      <path d={line.join("")} />
      {system === "mochi"
        ? places.map(({ x, y }, index) => (
            <circle key={x} cx={x} cy={y} r={index === places.length - 1 ? 9 : 5} />
          ))
        : null}
    </svg>
  );
}
