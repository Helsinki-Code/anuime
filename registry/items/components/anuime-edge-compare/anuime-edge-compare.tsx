"use client";

import { useId, useState } from "react";

import { AnuimeButton } from "@/components/ui/anuime-button";
import { AnuimeSpecialStyle, anuimeOwn } from "@/lib/anuime-special-parts";

export type AnuimeEdgeComparePlan = {
  name: string;
  price?: string;
  /** One answer for each row, in the same order. */
  values: string[];
};

export type AnuimeEdgeCompareProps = {
  /** What is being compared, for screen readers. */
  label: string;
  rows: string[];
  /** Two or more. The first two are shown to begin with. */
  plans: AnuimeEdgeComparePlan[];
  className?: string;
};

const css = `
.anuime-edge-compare{width:100%;max-width:640px;color:var(--foreground);font-size:16px}
.anuime-edge-compare__head,.anuime-edge-compare__cells{display:grid;grid-template-columns:1.2fr 1fr 1fr;gap:12px}
.anuime-edge-compare__pick{width:100%;min-height:46px;border:1.5px solid var(--input);border-radius:5px;padding:8px 10px;background:var(--card);color:inherit;font:inherit;font-weight:700;cursor:pointer}
.anuime-edge-compare__price{display:block;padding:6px 0 8px;color:var(--part-mute);font-size:15px}
.anuime-edge-compare__row{display:grid;grid-template-rows:1fr;transition:grid-template-rows .24s ease-out .1s}
.anuime-edge-compare__cells{min-height:0;overflow:hidden;transition:transform .24s ease-out,opacity .2s ease-out}
.anuime-edge-compare__cells>*{border-top:1px solid var(--border);padding:11px 0;line-height:1.35}
.anuime-edge-compare__name{color:var(--part-mute)}
.anuime-edge-compare__value{font-weight:600}
.anuime-edge-compare__row[data-cut="true"]{grid-template-rows:0fr;visibility:hidden;transition:grid-template-rows .24s ease-out .1s,visibility 0s .34s}
.anuime-edge-compare__row[data-cut="true"] .anuime-edge-compare__cells{opacity:0;transform:translate(-14px,46px)}
.anuime-edge-compare__row[data-differs="true"] .anuime-edge-compare__value{color:var(--part-ink)}
`;

/** Kira's plans. One press, and every row that says the same thing twice falls away. */
export function AnuimeEdgeCompare({ label, rows, plans, className = "" }: AnuimeEdgeCompareProps) {
  const id = useId();
  const [picked, setPicked] = useState<[number, number]>([0, 1]);
  const [cut, setCut] = useState(false);
  const [left, right] = [plans[picked[0]], plans[picked[1]]];
  const same = rows.map((_, row) => left?.values[row] === right?.values[row]);
  const alike = same.filter(Boolean).length;
  return (
    <>
      <AnuimeSpecialStyle name="edge-compare" css={css} />
      <div
        {...anuimeOwn("kira")}
        data-anuime-component="edge-compare"
        className={`anuime-part anuime-edge-compare ${className}`}
      >
        <div role="table" aria-label={label}>
          <div role="row" className="anuime-edge-compare__head">
            <span role="columnheader">
              <span className="anuime-unseen">What you get</span>
            </span>
            {([0, 1] as const).map((side) => (
              <span key={side} role="columnheader">
                <select
                  id={`${id}-${side}`}
                  aria-label={side === 0 ? "First plan" : "Second plan"}
                  value={picked[side]}
                  className="anuime-edge-compare__pick"
                  onChange={(event) => {
                    const next = Number(event.target.value);
                    setPicked(side === 0 ? [next, picked[1]] : [picked[0], next]);
                  }}
                >
                  {plans.map((plan, index) =>
                    index === picked[side === 0 ? 1 : 0] ? null : (
                      <option key={plan.name} value={index}>
                        {plan.name}
                      </option>
                    ),
                  )}
                </select>
                <span className="anuime-edge-compare__price">{plans[picked[side]]?.price}</span>
              </span>
            ))}
          </div>
          {rows.map((row, index) => (
            <div
              key={row}
              data-cut={(cut && same[index]) || undefined}
              data-differs={(cut && !same[index]) || undefined}
              className="anuime-edge-compare__row"
            >
              <div role="row" className="anuime-edge-compare__cells">
                <span role="rowheader" className="anuime-edge-compare__name">
                  {row}
                </span>
                <span role="cell" className="anuime-edge-compare__value">
                  {left?.values[index]}
                </span>
                <span role="cell" className="anuime-edge-compare__value">
                  {right?.values[index]}
                </span>
              </div>
            </div>
          ))}
        </div>
        <div className="anuime-foot">
          <span aria-live="polite" className="anuime-status">
            {cut
              ? rows.length === alike
                ? "No differences at all."
                : `${rows.length - alike} differences. Decide on those.`
              : `${alike} of ${rows.length} rows are identical.`}
          </span>
          <AnuimeButton character="kira" aria-pressed={cut} onClick={() => setCut(!cut)}>
            {cut ? "Show everything" : "Cut what's the same"}
          </AnuimeButton>
        </div>
      </div>
    </>
  );
}
