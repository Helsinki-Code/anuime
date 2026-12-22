"use client";

import type { CSSProperties, ReactNode } from "react";

import {
  AnuimeCut,
  AnuimeSpecialStyle,
  anuimeOwn,
  useAnuimeSplit,
} from "@/lib/anuime-special-parts";

export type AnuimeStaticSliderProps = {
  /** What moving the line does, for screen readers. */
  label?: string;
  /** Shown to the left of the line. */
  before?: ReactNode;
  /** Shown to the right of it. */
  after?: ReactNode;
  beforeLabel?: ReactNode;
  afterLabel?: ReactNode;
  /** Where the line stands, from 12 to 88. */
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  className?: string;
};

const points = "0,66 10,74 22,60 34,64 46,44 57,52 70,34 82,40 100,18";

const css = `
.anuime-static-slider{position:relative;width:100%;max-width:640px;color:var(--foreground);cursor:ew-resize;touch-action:pan-y;user-select:none}
.anuime-static-slider__pane{position:relative;height:250px;overflow:hidden}
.anuime-static-slider__pane>svg{position:absolute;inset:0;width:100%;height:100%}
.anuime-static-slider__name{position:absolute;z-index:1;top:16px;font-size:15px;font-weight:500}
.anuime-static-slider__name[data-side="before"]{left:20px;color:var(--part-mute)}
.anuime-static-slider__name[data-side="after"]{right:20px}
.anuime-static-slider__lost{position:absolute;inset:0;background-color:var(--part-mute);opacity:.55;clip-path:polygon(0 66%,10% 74%,22% 60%,34% 64%,46% 44%,57% 52%,70% 34%,82% 40%,100% 18%,100% 100%,0 100%)}
.anuime-static-slider :is(.anuime-cut__half,.anuime-cut__seam){transition:none}
.anuime-static-slider__grip{position:absolute;top:50%;left:var(--at);display:grid;width:48px;height:48px;margin:-24px;place-items:center;border-radius:var(--part-round);background:var(--foreground);cursor:grab;box-shadow:0 3px 9px color-mix(in oklab,black 40%,transparent)}
.anuime-static-slider__grip>i{width:4px;height:20px;transform:rotate(17deg);background:var(--accent)}
`;

/** Kira's before and after. What was lost to static sits on one side of the line, whole on the other. */
export function AnuimeStaticSlider({
  label = "Move the cut",
  before = <span className="anuime-static anuime-static-slider__lost" />,
  after = (
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
      <polygon points={`${points} 100,100 0,100`} fill="var(--accent)" opacity=".2" />
      <polyline
        points={points}
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  ),
  beforeLabel = "Static",
  afterLabel = "Restored",
  value,
  defaultValue = 48,
  onValueChange,
  className = "",
}: AnuimeStaticSliderProps) {
  const { at, surface, handle } = useAnuimeSplit({
    value,
    defaultValue,
    min: 12,
    max: 88,
    step: 4,
    onValueChange,
  });
  return (
    <>
      <AnuimeSpecialStyle name="static-slider" css={css} />
      <div
        {...surface}
        {...anuimeOwn("kira")}
        data-anuime-component="static-slider"
        className={`anuime-part anuime-static-slider ${className}`}
        style={{ "--at": `${at}%` } as CSSProperties}
      >
        <AnuimeCut
          lit
          gap={9}
          at={`${at}%`}
          right={
            <div data-character="kira" className="anuime-lacquer anuime-static-slider__pane">
              {after}
              <span data-side="after" className="anuime-static-slider__name">
                {afterLabel}
              </span>
            </div>
          }
        >
          <div data-character="kira" className="anuime-lacquer anuime-static-slider__pane">
            {before}
            <span data-side="before" className="anuime-static-slider__name">
              {beforeLabel}
            </span>
          </div>
        </AnuimeCut>
        <div {...handle} aria-label={label} className="anuime-static-slider__grip">
          <i aria-hidden="true" />
        </div>
      </div>
    </>
  );
}
