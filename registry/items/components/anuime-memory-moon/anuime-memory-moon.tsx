"use client";

import type { CSSProperties, HTMLAttributes, ReactNode } from "react";

import { AnuimePearl } from "@/lib/anuime-form-parts";
import { AnuimeSpecialStyle, anuimeOwn } from "@/lib/anuime-special-parts";

export type AnuimeMemoryMoonProps = HTMLAttributes<HTMLDivElement> & {
  /** How many are left. */
  left: number;
  total?: number;
  /** What is being counted, for screen readers. */
  label?: string;
  /** Below this many, the line underneath starts to worry. */
  low?: number;
  /** Replaces Mochi's own line. */
  note?: ReactNode;
  actionLabel?: ReactNode;
  /** Leave it out and there is no button. */
  onAction?: () => void;
};

const css = `
.anuime-memory-moon{display:grid;width:100%;max-width:300px;justify-items:center;gap:8px;color:var(--foreground);text-align:center}
.anuime-memory-moon__sky{position:relative;width:min(240px,100%);aspect-ratio:240/200;margin-bottom:10px}
.anuime-memory-moon__sky>svg{position:absolute;inset:0;width:100%;height:100%;fill:color-mix(in oklab,var(--accent) 70%,white);stroke:var(--anuime-accent,var(--accent));stroke-width:1.4}
.anuime-memory-moon__pearl{position:absolute;top:var(--y);left:var(--x);translate:-50% -50%;line-height:0}
.anuime-memory-moon__left{position:absolute;top:52%;left:58%;translate:-50% -50%;font-size:50px;font-weight:900;line-height:1}
.anuime-memory-moon__left>small{display:block;margin-top:4px;color:var(--part-mute);font-size:15px;font-weight:500}
`;

/** Mochi's allowance. Twelve small memories sit along the moon, and each wish spends one. */
export function AnuimeMemoryMoon({
  left,
  total = 12,
  label = "Small memories kept",
  low = 5,
  note,
  actionLabel = "Write them in the book",
  onAction,
  className = "",
  ...props
}: AnuimeMemoryMoonProps) {
  const kept = Math.max(0, Math.min(total, left));
  const line =
    note ??
    (kept === 0
      ? "Um. I need my book."
      : kept < low
        ? "Getting a bit floaty."
        : "Plenty! Wish away.");
  return (
    <>
      <AnuimeSpecialStyle name="memory-moon" css={css} />
      <div
        {...props}
        {...anuimeOwn("mochi")}
        data-anuime-component="memory-moon"
        className={`anuime-part anuime-memory-moon ${className}`}
      >
        <div
          role="meter"
          aria-label={label}
          aria-valuemin={0}
          aria-valuemax={total}
          aria-valuenow={kept}
          aria-valuetext={`${kept} of ${total}`}
          className="anuime-memory-moon__sky"
        >
          <svg aria-hidden="true" viewBox="0 0 240 200">
            <path d="M168 24A88 88 0 1 0 214 132A72 72 0 1 1 168 24Z" />
          </svg>
          {Array.from({ length: total }, (_, pearl) => {
            const turn = (-68 - (pearl * 268) / Math.max(1, total - 1)) * (Math.PI / 180);
            return (
              <span
                key={pearl}
                aria-hidden="true"
                className="anuime-memory-moon__pearl"
                style={
                  {
                    "--x": `${(((130 + Math.cos(turn) * 104) / 240) * 100).toFixed(2)}%`,
                    "--y": `${(((104 + Math.sin(turn) * 104) / 200) * 100).toFixed(2)}%`,
                  } as CSSProperties
                }
              >
                <AnuimePearl
                  size={total > 14 ? 16 : 22}
                  tone={pearl % 2 ? "lavender" : "pink"}
                  lit={pearl < kept}
                />
              </span>
            );
          })}
          <span aria-hidden="true" className="anuime-memory-moon__left">
            {kept}
            <small>of {total}</small>
          </span>
        </div>
        <span aria-live="polite" className="anuime-status">
          {line}
        </span>
        {onAction ? (
          <button type="button" className="anuime-quiet" onClick={onAction}>
            {actionLabel}
          </button>
        ) : null}
      </div>
    </>
  );
}
