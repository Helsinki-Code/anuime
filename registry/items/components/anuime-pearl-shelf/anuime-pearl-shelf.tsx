"use client";

import type { CSSProperties } from "react";

import { AnuimePearl } from "@/lib/anuime-form-parts";
import { AnuimeSpecialStyle, anuimeOwn, useAnuimeOrder } from "@/lib/anuime-special-parts";

export type AnuimePearlShelfProps = {
  /** What is on the shelf, for screen readers. */
  label: string;
  /** Up to six names. Each must be different. */
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  className?: string;
};

const tones = ["cream", "lavender", "pink"] as const;

/** A pearl keeps its colour wherever it sits, so the colour comes from its name. */
const toneFor = (name: string) =>
  tones[Array.from(name).reduce((sum, letter) => sum + letter.charCodeAt(0), 0) % tones.length];

const css = `
.anuime-pearl-shelf{position:relative;display:grid;width:100%;max-width:860px;grid-template-columns:repeat(var(--places),minmax(0,1fr));margin:0;padding:52px 0 0;color:var(--foreground);list-style:none}
.anuime-pearl-shelf::after{content:"";position:absolute;top:134px;right:0;left:0;height:18px;border-radius:9px;background:color-mix(in oklab,var(--accent) 52%,var(--card));box-shadow:inset 0 2px 0 color-mix(in oklab,white 50%,transparent),0 10px 18px color-mix(in oklab,black 14%,transparent)}
.anuime-pearl-shelf__place{position:relative;display:grid;grid-template-rows:84px auto;justify-items:center}
.anuime-pearl-shelf__place[data-held="true"]{z-index:3}
.anuime-pearl-shelf[data-character="mochi"] .anuime-pearl-shelf__pearl{z-index:1;align-self:end;border:0;border-radius:50%;padding:0;background:none;line-height:0;cursor:grab;touch-action:none;transition:transform .4s var(--part-ease)}
.anuime-pearl-shelf[data-character="mochi"] .anuime-pearl-shelf__pearl:hover{transform:translateY(-8px)}
.anuime-pearl-shelf[data-character="mochi"] .anuime-pearl-shelf__place[data-held="true"] .anuime-pearl-shelf__pearl{transform:translate(var(--x),var(--y)) scale(1.1);cursor:grabbing;transition:none}
.anuime-pearl-shelf__name{margin-top:32px;padding-inline:4px;font-weight:700;line-height:1.25;overflow-wrap:anywhere;text-align:center}
.anuime-pearl-shelf__pearl .anuime-mark-pearl{width:min(66px,14vw);height:min(66px,14vw)}
@media (max-width:480px){.anuime-pearl-shelf__name{font-size:14px}}
`;

/** Mochi's order. Pick a pearl up, carry it along the shelf, and the others shuffle to make room. */
export function AnuimePearlShelf({
  label,
  value,
  defaultValue = [],
  onValueChange,
  className = "",
}: AnuimePearlShelfProps) {
  const { items, held, handle } = useAnuimeOrder({
    value,
    defaultValue,
    onValueChange,
    axis: "x",
  });
  return (
    <>
      <AnuimeSpecialStyle name="pearl-shelf" css={css} />
      <ol
        {...anuimeOwn("mochi")}
        aria-label={label}
        data-anuime-component="pearl-shelf"
        className={`anuime-part anuime-pearl-shelf ${className}`}
        style={{ "--places": Math.max(1, items.length) } as CSSProperties}
      >
        {items.map((name, index) => {
          const lifted = held?.name === name;
          return (
            <li
              key={name}
              data-held={lifted || undefined}
              className="anuime-pearl-shelf__place"
              style={
                lifted
                  ? ({ "--x": `${held.x}px`, "--y": `${held.y}px` } as CSSProperties)
                  : undefined
              }
            >
              <button
                {...handle(name)}
                type="button"
                aria-label={`Move ${name}, place ${index + 1} of ${items.length}. Use the arrow keys.`}
                className="anuime-pearl-shelf__pearl"
              >
                <AnuimePearl size={66} tone={toneFor(name)} />
              </button>
              <span className="anuime-pearl-shelf__name">{name}</span>
            </li>
          );
        })}
      </ol>
    </>
  );
}
