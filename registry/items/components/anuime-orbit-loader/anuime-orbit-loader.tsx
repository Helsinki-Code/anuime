"use client";

import type { CSSProperties, HTMLAttributes } from "react";

import { AnuimeBloom, AnuimePearl } from "@/lib/anuime-form-parts";
import { AnuimeSpecialStyle, anuimeOwn } from "@/lib/anuime-special-parts";

export type AnuimeOrbitLoaderProps = HTMLAttributes<HTMLDivElement> & {
  /** How much is done, from 0 to 100. */
  value: number;
  /** What is being waited for. */
  label: string;
};

const count = 14;
const lean = -0.227;

const css = `
.anuime-orbit-loader{position:relative;display:grid;width:min(330px,100%);aspect-ratio:300/180;place-items:center;color:var(--foreground)}
.anuime-orbit-loader__path{position:absolute;inset:0;width:100%;height:100%;fill:none;stroke:var(--input);stroke-width:1.5}
.anuime-orbit-loader__pearl{position:absolute;top:var(--y);left:var(--x);translate:-50% -50%;line-height:0}
.anuime-orbit-loader__pearl[data-near="true"]{z-index:3}
.anuime-orbit-loader__amount{position:relative;z-index:2;font-size:clamp(44px,15vw,62px);font-weight:900;letter-spacing:-.03em;line-height:1}
`;

/** Mochi's progress. Pearls light one by one and ride round the number, then the middle blooms. */
export function AnuimeOrbitLoader({
  value,
  label,
  className = "",
  ...props
}: AnuimeOrbitLoaderProps) {
  const amount = Math.max(0, Math.min(100, Math.round(value)));
  const lit = Math.round((amount / 100) * count);
  return (
    <>
      <AnuimeSpecialStyle name="orbit-loader" css={css} />
      <div
        {...props}
        {...anuimeOwn("mochi")}
        data-anuime-component="orbit-loader"
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={amount}
        className={`anuime-part anuime-orbit-loader ${className}`}
      >
        <svg aria-hidden="true" viewBox="0 0 300 180" className="anuime-orbit-loader__path">
          <ellipse cx="150" cy="90" rx="134" ry="48" transform="rotate(-13 150 90)" />
        </svg>
        {Array.from({ length: count }, (_, pearl) => {
          const turn = (pearl / count) * 2 * Math.PI + (amount / 100) * 2 * Math.PI;
          const x = Math.cos(turn) * 134;
          const y = Math.sin(turn) * 48;
          const near = (Math.sin(turn) + 1) / 2;
          const left = 150 + x * Math.cos(lean) - y * Math.sin(lean);
          const top = 90 + x * Math.sin(lean) + y * Math.cos(lean);
          return (
            <span
              key={pearl}
              aria-hidden="true"
              data-near={near > 0.5}
              className="anuime-orbit-loader__pearl"
              style={
                {
                  "--x": `${((left / 300) * 100).toFixed(2)}%`,
                  "--y": `${((top / 180) * 100).toFixed(2)}%`,
                } as CSSProperties
              }
            >
              <AnuimePearl
                size={Math.round(13 + near * 15)}
                tone={pearl % 3 === 1 ? "lavender" : "pink"}
                lit={pearl < lit}
              />
            </span>
          );
        })}
        <span aria-hidden="true" className="anuime-orbit-loader__amount">
          {amount === 100 ? <AnuimeBloom open size={92} /> : `${amount}%`}
        </span>
      </div>
    </>
  );
}
