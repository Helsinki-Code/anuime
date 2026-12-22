"use client";

import type { CSSProperties, HTMLAttributes } from "react";

import { AnuimeSpecialStyle, anuimeOwn } from "@/lib/anuime-special-parts";

export type AnuimeCutLoaderProps = HTMLAttributes<HTMLDivElement> & {
  /** How much is done, from 0 to 100. */
  value: number;
  /** What is being waited for. */
  label: string;
  /** The word shown at 100. */
  doneLabel?: string;
};

const css = `
.anuime-cut-loader{--k:.3057;position:relative;width:max-content;max-width:100%;color:var(--foreground);font-size:clamp(72px,11vw,124px);font-weight:600;letter-spacing:-.04em;line-height:1}
.anuime-cut-loader__number{--at:calc(var(--done) + .24em);position:relative;height:1em}
.anuime-cut-loader__number>span{display:block}
.anuime-cut-loader__lost{color:transparent;background-color:var(--part-mute);background-clip:text;-webkit-background-clip:text;clip-path:polygon(calc(var(--at) + .6em*var(--k)) -.1em,130% -.1em,130% 110%,calc(var(--at) - .6em*var(--k)) 110%)}
.anuime-cut-loader__found{position:absolute;inset:0;clip-path:polygon(-9px -9px,calc(var(--at) + .6em*var(--k)) -.1em,calc(var(--at) - .6em*var(--k)) 110%,-9px 110%)}
.anuime-cut-loader__end{font-size:.74em;line-height:1.35}
.anuime-cut-loader__rail{height:10px;margin-top:22px;overflow:hidden;border-radius:5px;background:var(--part-well);box-shadow:inset 0 0 0 1px var(--input)}
.anuime-cut-loader__rail>i{display:block;width:var(--done);height:100%;background:var(--part-mute)}
.anuime-cut-loader[data-character="kira"] .anuime-cut-loader__blade{position:absolute;top:-22px;bottom:-14px;left:var(--done);width:2px;margin-left:-1px;background:var(--accent);transform:skewX(-17deg);transform-origin:50% calc(100% - 19px)}
`;

/** Kira's progress. The number comes out of the static as her blade crosses it. */
export function AnuimeCutLoader({
  value,
  label,
  doneLabel = "Clean.",
  className = "",
  style,
  ...props
}: AnuimeCutLoaderProps) {
  const amount = Math.max(0, Math.min(100, Math.round(value)));
  const done = amount === 100;
  const digits = `${String(amount).padStart(2, "0")}%`;
  return (
    <>
      <AnuimeSpecialStyle name="cut-loader" css={css} />
      <div
        {...props}
        {...anuimeOwn("kira")}
        data-anuime-component="cut-loader"
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={amount}
        aria-valuetext={done ? doneLabel : undefined}
        className={`anuime-part anuime-cut-loader ${className}`}
        style={{ ...style, "--done": `${amount}%` } as CSSProperties}
      >
        <div aria-hidden="true" className="anuime-cut-loader__number">
          {done ? (
            <span className="anuime-cut-loader__end">{doneLabel}</span>
          ) : (
            <>
              <span className="anuime-static anuime-cut-loader__lost">{digits}</span>
              <span className="anuime-cut-loader__found">{digits}</span>
            </>
          )}
        </div>
        <div aria-hidden="true" className="anuime-cut-loader__rail">
          <i />
        </div>
        {done ? null : <i aria-hidden="true" className="anuime-cut-loader__blade" />}
      </div>
    </>
  );
}
