"use client";

import type { HTMLAttributes, ReactNode } from "react";

import { AnuimeSpecialStyle, anuimeOwn } from "@/lib/anuime-special-parts";

export type AnuimeCutsMeterProps = HTMLAttributes<HTMLDivElement> & {
  used: number;
  /** Locks here. */
  limit?: number;
  /** The last comfortable one. Past it, the meter warns. */
  steadyUntil?: number;
  label?: string;
  /** When it starts again, such as "Resets in 4h". */
  resets?: ReactNode;
  restLabel?: ReactNode;
  /** Leave it out and there is no button. */
  onRest?: () => void;
};

const css = `
.anuime-cuts-meter{width:100%;max-width:440px;padding:24px 26px 16px;color:var(--foreground)}
.anuime-cuts-meter__row{display:flex;min-height:44px;align-items:center;justify-content:space-between;gap:12px;color:var(--part-mute);font-size:15px}
.anuime-cuts-meter__row:first-child{min-height:0}
.anuime-cuts-meter__used{font-size:54px;font-weight:550;letter-spacing:-.03em;line-height:1.25}
.anuime-cuts-meter__used>small{margin-left:8px;color:var(--part-mute);font-size:22px;font-weight:450;letter-spacing:0}
.anuime-cuts-meter__ticks{display:flex;justify-content:space-between;padding:6px 10px 14px}
.anuime-cuts-meter[data-character="kira"] .anuime-cuts-meter__ticks>i{width:4px;height:48px;border-radius:3px;transform:skewX(-17deg);background:var(--border);transition:background-color .2s ease-out}
.anuime-cuts-meter[data-character="kira"] .anuime-cuts-meter__ticks>i[data-on="true"]{width:4px;height:48px;background:var(--accent)}
.anuime-cuts-meter[data-state="locked"] .anuime-cuts-meter__used{color:var(--part-bad)}
@media (max-width:480px){.anuime-cuts-meter[data-character="kira"] .anuime-cuts-meter__ticks>i{width:3px}}
`;

/** Kira's usage meter. She is steady until twelve cuts, her hand shakes after that, and twenty locks it. */
export function AnuimeCutsMeter({
  used,
  limit = 20,
  steadyUntil = 12,
  label = "Cuts used",
  resets,
  restLabel = "Rest",
  onRest,
  className = "",
  ...props
}: AnuimeCutsMeterProps) {
  const left = Math.max(0, limit - used);
  const state = left === 0 ? "locked" : used > steadyUntil ? "shaking" : "steady";
  const note = {
    locked: "Locked. Rest.",
    shaking: `Hand is shaking. ${left} left.`,
    steady: `Steady until ${steadyUntil}. Locks at ${limit}.`,
  }[state];
  return (
    <>
      <AnuimeSpecialStyle name="cuts-meter" css={css} />
      <div
        {...props}
        {...anuimeOwn("kira")}
        data-anuime-component="cuts-meter"
        data-state={state}
        className={`anuime-part anuime-lacquer anuime-cuts-meter ${className}`}
      >
        <div className="anuime-cuts-meter__row">
          <span>{label}</span>
          {resets ? <span>{resets}</span> : null}
        </div>
        <div
          role="meter"
          aria-label={label}
          aria-valuemin={0}
          aria-valuemax={limit}
          aria-valuenow={Math.min(used, limit)}
          aria-valuetext={`${used} of ${limit}`}
        >
          <div aria-hidden="true" className="anuime-cuts-meter__used">
            {used}
            <small>of {limit}</small>
          </div>
          <div aria-hidden="true" className="anuime-cuts-meter__ticks">
            {Array.from({ length: limit }, (_, tick) => (
              <i key={tick} data-on={tick < used} />
            ))}
          </div>
        </div>
        <div className="anuime-cuts-meter__row">
          <span aria-live="polite">{note}</span>
          {onRest ? (
            <button type="button" className="anuime-quiet" onClick={onRest}>
              {restLabel}
            </button>
          ) : null}
        </div>
      </div>
    </>
  );
}
