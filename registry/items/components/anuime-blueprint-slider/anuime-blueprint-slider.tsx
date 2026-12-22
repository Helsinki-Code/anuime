"use client";

import type { CSSProperties, ReactNode } from "react";

import { AnuimeBolt } from "@/lib/anuime-form-parts";
import { AnuimeSpecialStyle, anuimeOwn, useAnuimeSplit } from "@/lib/anuime-special-parts";

export type AnuimeBlueprintSliderProps = {
  /** What moving the line does, for screen readers. */
  label?: string;
  /** The drawing. Any picture or element that fills its box. */
  drawing?: ReactNode;
  /** The finished thing, at the same size. */
  built?: ReactNode;
  /** How many panels it goes up in. */
  panels?: number;
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  className?: string;
};

const css = `
.anuime-blueprint-slider{width:100%;max-width:640px;color:var(--foreground)}
.anuime-blueprint-slider__sheet{position:relative;aspect-ratio:16/9;overflow:hidden;background:var(--part-well);cursor:ew-resize;touch-action:pan-y;user-select:none}
.anuime-blueprint-slider__layer{position:absolute;inset:0}
.anuime-blueprint-slider__layer>:is(img,svg){display:block;width:100%;height:100%;object-fit:cover}
.anuime-blueprint-slider[data-character="atlas"] .anuime-blueprint-slider__layer[data-side="built"]{clip-path:inset(0 calc(100% - var(--built)) 0 0);transition:clip-path .34s var(--part-settle)}
.anuime-blueprint-slider__ground{background:var(--card)}
.anuime-blueprint-slider__jaw{position:absolute;top:0;bottom:0;left:var(--at);display:grid;width:44px;margin-left:-22px;place-items:center}
.anuime-blueprint-slider__jaw::before{content:"";position:absolute;top:0;bottom:0;left:20px;width:3px}
.anuime-blueprint-slider[data-character="atlas"] .anuime-blueprint-slider__jaw::before{background:var(--part-live)}
.anuime-blueprint-slider__jaw>span{position:relative;rotate:calc(var(--turn)*1deg);line-height:0}
.anuime-part .anuime-blueprint-slider__jaw:focus-visible{outline-offset:-3px}
.anuime-blueprint-slider__say{display:block;margin-top:12px;text-align:center}
.anuime-blueprint-slider__line{fill:none;stroke:var(--part-ink);stroke-width:2;stroke-dasharray:7 5}
.anuime-blueprint-slider__case{fill:var(--primary);stroke:var(--foreground);stroke-width:2}
.anuime-blueprint-slider__part{fill:var(--card);stroke:var(--foreground);stroke-width:2}
.anuime-blueprint-slider[data-character="atlas"] .anuime-blueprint-slider__lamp{fill:var(--part-live)}
`;

/** The sample: a table radio, drawn once as lines and once as the finished thing. */
function Radio({ built }: { built: boolean }) {
  const line = "anuime-blueprint-slider__line";
  const part = built ? "anuime-blueprint-slider__part" : line;
  return (
    <svg aria-hidden="true" viewBox="0 0 640 360">
      <path d="M470 92 548 22" className={built ? part : line} />
      <path
        d="M110 92H516L530 106V282H110Z"
        className={built ? "anuime-blueprint-slider__case" : line}
      />
      <path d="M140 122H330V252H140Z" className={part} />
      {[148, 174, 200, 226].map((y) => (
        <path key={y} d={`M160 ${y}H310`} className={part} />
      ))}
      <path d="M356 122H500V158H356Z" className={built ? "anuime-blueprint-slider__lamp" : line} />
      <circle cx="392" cy="214" r="34" className={part} />
      <circle cx="472" cy="214" r="22" className={part} />
      <path
        d="M392 214V186M472 214 484 200M150 282V302H190V282M450 282V302H490V282"
        className={part}
      />
      {built ? null : <path d="M110 326H530M110 318V334M530 318V334" className={line} />}
    </svg>
  );
}

/** Atlas's before and after. Drag the line and the drawing is built, one whole panel at a time. */
export function AnuimeBlueprintSlider({
  label = "Build more of it",
  drawing = <Radio built={false} />,
  built = <Radio built />,
  panels = 14,
  value,
  defaultValue = 52,
  onValueChange,
  className = "",
}: AnuimeBlueprintSliderProps) {
  const { at, surface, handle } = useAnuimeSplit({
    value,
    defaultValue,
    step: 100 / panels,
    onValueChange,
  });
  const placed = Math.round((at / 100) * panels);
  const say =
    placed === panels
      ? "System locked."
      : placed === 0
        ? "Just a drawing."
        : `${placed} of ${panels} panels in.`;
  return (
    <>
      <AnuimeSpecialStyle name="blueprint-slider" css={css} />
      <div
        {...anuimeOwn("atlas")}
        data-anuime-component="blueprint-slider"
        className={`anuime-part anuime-blueprint-slider ${className}`}
      >
        <div
          {...surface}
          className="anuime-blueprint-slider__sheet"
          style={
            {
              "--at": `${at}%`,
              "--built": `${(placed / panels) * 100}%`,
              "--turn": Math.round(at * 7),
            } as CSSProperties
          }
        >
          <div className="anuime-blueprint-slider__layer">{drawing}</div>
          <div data-side="built" className="anuime-blueprint-slider__layer">
            <div className="anuime-blueprint-slider__layer anuime-blueprint-slider__ground">
              {built}
            </div>
          </div>
          <div
            {...handle}
            aria-label={label}
            aria-valuetext={say}
            className="anuime-blueprint-slider__jaw"
          >
            <span aria-hidden="true">
              <AnuimeBolt seated size={34} />
            </span>
          </div>
        </div>
        <span aria-hidden="true" className="anuime-status anuime-blueprint-slider__say">
          {say}
        </span>
      </div>
    </>
  );
}
