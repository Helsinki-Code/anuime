"use client";

import type { CSSProperties, HTMLAttributes } from "react";

import { AnuimeFormStyle, AnuimeMoon, AnuimePearl } from "@/lib/anuime-form-parts";
import { AnuimeWait, anuimePart } from "@/lib/anuime-parts";
import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";

type AnuimeProgressOwnProps = {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  label: string;
  /** Leave it out while you do not know how far along it is. */
  value?: number;
  max?: number;
  /** A line, or Kira's dial, Mochi's moon and Atlas's gauge. */
  shape?: "line" | "ring";
  /** Added to the root element's classes. */
  className?: string;
};
export type AnuimeProgressProps = AnuimeProgressOwnProps &
  Omit<HTMLAttributes<HTMLDivElement>, keyof AnuimeProgressOwnProps>;

const css = `
.anuime-progress{--rest:color-mix(in oklab,var(--foreground) 18%,transparent);display:grid;width:100%;max-width:28rem;gap:10px;color:var(--foreground);font-size:15px}
.anuime-progress__top{display:flex;align-items:center;justify-content:space-between;gap:16px;font-weight:600}
.anuime-progress__count{display:inline-flex;align-items:center;gap:8px;color:var(--part-mute);font-weight:500}
.anuime-progress__line{position:relative;height:6px;overflow:hidden;background:var(--rest)}
.anuime-progress[data-character="kira"] .anuime-progress__line i{position:absolute;inset:0 -4px;background:var(--anuime-accent,var(--accent));transform:translateX(calc(var(--at) - 100% - 4px)) skewX(-17deg);transition:transform var(--part-time) var(--part-settle)}
.anuime-progress__pearls{display:flex;justify-content:space-between}
.anuime-progress__plates{display:grid;grid-template-columns:repeat(10,1fr);gap:3px}
.anuime-progress__plates i{height:14px;background:var(--rest);transition:background var(--part-quick)}
.anuime-progress__plates i[data-set="true"]{background:var(--primary)}
.anuime-progress[data-character="atlas"] .anuime-progress__plates i[data-set="last"]{background:var(--part-live)}
.anuime-progress[data-place="ring"]{width:max-content;max-width:100%;justify-items:center}
.anuime-progress__ring{position:relative;display:grid;width:148px;height:148px;place-items:center;font-size:28px;font-weight:600}
.anuime-progress__ring[data-character="kira"]::before{content:"";position:absolute;inset:0;background:conic-gradient(var(--anuime-accent,var(--accent)) var(--at),var(--rest) 0);clip-path:circle();mask:repeating-conic-gradient(black 0 7deg,transparent 7deg 9deg),radial-gradient(closest-side,transparent 82%,black 83%);mask-composite:intersect}
.anuime-progress__ring[data-character="mochi"] b{position:absolute;border-radius:99px;padding:2px 16px;background:var(--popover);font-size:26px;font-weight:700}
.anuime-progress__ring[data-character="atlas"]{width:176px;height:176px}
.anuime-progress__ring[data-character="atlas"] b{position:absolute;bottom:26px;font-family:var(--anuime-heading-font,inherit);font-size:30px;font-weight:700;line-height:1}
.anuime-progress__ring[data-character="atlas"] svg{position:absolute;inset:0;overflow:visible}
.anuime-progress__ring[data-character="atlas"] circle{fill:var(--part-well);stroke:var(--input);stroke-width:9}
.anuime-progress__ring[data-character="atlas"] line{stroke:var(--part-mute);stroke-width:2.5}
.anuime-progress__ring[data-character="atlas"] g{transform:rotate(calc(-135deg + var(--turn)*270deg));transform-origin:100px 100px;transition:transform .5s var(--part-settle)}
.anuime-progress__ring[data-character="atlas"] g path{fill:var(--part-ink)}
`;

const ten = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;
const ticks = Array.from({ length: 21 }, (_, index) => {
  const angle = ((-225 + index * 13.5) * Math.PI) / 180;
  const inner = index % 5 ? 76 : 70;
  const at = (length: number, way: number) => (100 + way * length).toFixed(1);
  return {
    x1: at(82, Math.cos(angle)),
    y1: at(82, Math.sin(angle)),
    x2: at(inner, Math.cos(angle)),
    y2: at(inner, Math.sin(angle)),
  };
});

/** How far along something is: Kira's cut, Mochi's pearls, or Atlas's plates. */
export function AnuimeProgress({
  character = anuimeCharacter("atlas"),
  recipe,
  label,
  value,
  max = 100,
  shape = "line",
  className = "",
  ...props
}: AnuimeProgressProps) {
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "progress");
  const system = resolved.structureSystem;
  const top = max > 0 ? max : 100;
  const percent = value === undefined ? undefined : Math.max(0, Math.min(100, (value / top) * 100));
  const count = percent === undefined ? null : `${Math.round(percent)}%`;
  const ring = shape === "ring" && percent !== undefined;
  return (
    <>
      <AnuimeFormStyle name="progress" css={css} />
      <div
        {...props}
        {...anuimePart(resolved)}
        data-anuime-component="progress"
        data-place={ring ? "ring" : "line"}
        className={`anuime-part anuime-progress ${className}`}
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={top}
        aria-valuenow={value}
        aria-busy={percent === undefined}
      >
        {ring ? (
          <>
            <Ring system={system} percent={percent} count={count} />
            <span>{label}</span>
          </>
        ) : (
          <>
            <div className="anuime-progress__top">
              <span>{label}</span>
              <span className="anuime-progress__count">
                {count ?? (
                  <>
                    <AnuimeWait character={system} size={18} />
                    Working
                  </>
                )}
              </span>
            </div>
            <Line system={system} percent={percent ?? 0} />
          </>
        )}
      </div>
    </>
  );
}

type Drawn = { system: AnuimeRecipeV2["structureSystem"]; percent: number };

function Line({ system, percent }: Drawn) {
  const set = Math.round(percent / 10);
  if (system === "kira") {
    return (
      <span aria-hidden="true" className="anuime-progress__line">
        <i style={{ "--at": `${percent}%` } as CSSProperties} />
      </span>
    );
  }
  if (system === "mochi") {
    return (
      <span aria-hidden="true" className="anuime-progress__pearls">
        {ten.map((pearl) => (
          <AnuimePearl
            key={pearl}
            size={pearl === set ? 24 : 20}
            tone={pearl % 2 ? "pink" : "lavender"}
            lit={pearl <= set}
          />
        ))}
      </span>
    );
  }
  return (
    <span aria-hidden="true" className="anuime-progress__plates">
      {ten.map((plate) => (
        <i key={plate} data-set={plate === set ? "last" : plate < set} />
      ))}
    </span>
  );
}

function Ring({ system, percent, count }: Drawn & { count: string | null }) {
  return (
    <span
      aria-hidden="true"
      data-character={system}
      className="anuime-progress__ring"
      style={{ "--at": `${percent}%`, "--turn": percent / 100 } as CSSProperties}
    >
      {system === "mochi" ? <AnuimeMoon phase={percent / 200} size={148} /> : null}
      {system === "atlas" ? (
        <svg viewBox="0 0 200 200">
          <circle cx="100" cy="100" r="92" />
          {ticks.map((tick) => (
            <line key={`${tick.x1}-${tick.y1}`} {...tick} />
          ))}
          <g>
            <path d="M97 112L100 34L103 112Z" />
          </g>
        </svg>
      ) : null}
      <b>{count}</b>
    </span>
  );
}
