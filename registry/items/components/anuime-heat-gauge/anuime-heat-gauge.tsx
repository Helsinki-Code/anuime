"use client";

import type { HTMLAttributes, ReactNode } from "react";

import { AnuimeSpecialStyle, anuimeOwn } from "@/lib/anuime-special-parts";

export type AnuimeHeatGaugeProps = HTMLAttributes<HTMLDivElement> & {
  /** How many plates are lit. */
  value: number;
  max?: number;
  /** Plates past this one run hot. */
  warmAt?: number;
  /** What is being counted. */
  unit?: string;
  label?: string;
  /** Replaces Atlas's own line. */
  note?: ReactNode;
  actionLabel?: ReactNode;
  /** Leave it out and there is no button. */
  onAction?: () => void;
};

const css = `
.anuime-heat-gauge{display:grid;width:100%;max-width:520px;gap:14px;color:var(--foreground)}
.anuime-heat-gauge__head{display:flex;min-height:44px;align-items:center;justify-content:space-between;gap:14px}
.anuime-heat-gauge__value{font-family:var(--anuime-heading-font,inherit);font-size:40px;font-weight:700;line-height:1}
.anuime-heat-gauge__value>small{margin-left:9px;color:var(--part-mute);font-family:var(--font-sans,inherit);font-size:16px;font-weight:500}
.anuime-heat-gauge__plates{display:grid;height:92px;grid-auto-columns:1fr;grid-auto-flow:column;gap:3px}
.anuime-heat-gauge__plates>i{background:var(--part-well);box-shadow:inset 0 0 0 1px var(--border)}
.anuime-heat-gauge[data-character="atlas"] .anuime-heat-gauge__plates>i{transition:background-color .25s linear}
.anuime-heat-gauge__plates>i[data-plate="on"]{background:var(--part-mute)}
.anuime-heat-gauge__plates>i[data-plate="hot"]{background:var(--part-hot)}
.anuime-heat-gauge__plates>i:last-child{clip-path:polygon(0 0,calc(100% - 10px) 0,100% 10px,100% 100%,0 100%)}
.anuime-heat-gauge{--part-hot:oklch(.7 .19 45)}
.anuime-heat-gauge[data-state="locked"] .anuime-heat-gauge__value{color:var(--part-warn)}
`;

/** Atlas's usage meter. Eight plates, and the last few run hot. When all are lit it locks to cool. */
export function AnuimeHeatGauge({
  value,
  max = 8,
  warmAt = 5,
  unit = "builds",
  label = "Heat",
  note,
  actionLabel = "Vent it",
  onAction,
  className = "",
  ...props
}: AnuimeHeatGaugeProps) {
  const lit = Math.max(0, Math.min(max, value));
  const state = lit >= max ? "locked" : lit > warmAt ? "hot" : "cool";
  const line = {
    locked: "Locked. Let it cool.",
    hot: "Running hot. Pace yourself.",
    cool: "Cool. Carry on.",
  }[state];
  return (
    <>
      <AnuimeSpecialStyle name="heat-gauge" css={css} />
      <div
        {...props}
        {...anuimeOwn("atlas")}
        data-anuime-component="heat-gauge"
        data-state={state}
        className={`anuime-part anuime-heat-gauge ${className}`}
      >
        <div className="anuime-heat-gauge__head">
          <span aria-hidden="true" className="anuime-heat-gauge__value">
            {lit}
            <small>
              of {max} {unit}
            </small>
          </span>
          {onAction ? (
            <button type="button" className="anuime-quiet" disabled={lit === 0} onClick={onAction}>
              {actionLabel}
            </button>
          ) : null}
        </div>
        <div
          role="meter"
          aria-label={label}
          aria-valuemin={0}
          aria-valuemax={max}
          aria-valuenow={lit}
          aria-valuetext={`${lit} of ${max} ${unit}`}
          className="anuime-heat-gauge__plates"
        >
          {Array.from({ length: max }, (_, plate) => (
            <i key={plate} data-plate={plate >= lit ? "off" : plate >= warmAt ? "hot" : "on"} />
          ))}
        </div>
        <span aria-live="polite" className="anuime-status">
          {note ?? line}
        </span>
      </div>
    </>
  );
}
