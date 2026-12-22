"use client";

import { useState, type CSSProperties, type ReactNode } from "react";

import { AnuimeButton } from "@/components/ui/anuime-button";
import { AnuimeSpecialStyle, anuimeOwn } from "@/lib/anuime-special-parts";

export type AnuimeCutawayPricePart = { name: string; amount: number };

export type AnuimeCutawayPriceProps = {
  /** From the bottom up. They have to add up to the price, because the price is their sum. */
  parts: AnuimeCutawayPricePart[];
  note?: ReactNode;
  format?: (amount: number) => string;
  defaultOpen?: boolean;
  className?: string;
};

const css = `
.anuime-cutaway-price{display:grid;min-width:0;width:100%;max-width:600px;grid-template-columns:repeat(auto-fit,minmax(min(100%,230px),1fr));align-items:center;gap:22px;color:var(--foreground)}
.anuime-cutaway-price__block{display:block;width:100%;max-width:260px;margin:auto;overflow:visible}
.anuime-cutaway-price__part{transform:translateY(var(--y));transition:transform .5s var(--part-settle),opacity .2s linear}
.anuime-cutaway-price__part[data-dim="true"]{opacity:.35}
.anuime-cutaway-price__part>path{stroke:var(--card);stroke-width:1.5;stroke-linejoin:round}
.anuime-cutaway-price__part>path:nth-child(1){fill:color-mix(in oklab,var(--tone) 76%,black)}
.anuime-cutaway-price__part>path:nth-child(2){fill:var(--tone)}
.anuime-cutaway-price__part>path:nth-child(3){fill:color-mix(in oklab,var(--tone) 78%,white)}
.anuime-cutaway-price__words{display:grid;justify-items:start;gap:10px}
.anuime-cutaway-price__total{font-size:54px;font-weight:700;letter-spacing:-.02em;line-height:1}
.anuime-cutaway-price__words>p{margin:0;color:var(--part-mute)}
.anuime-cutaway-price__list{width:100%;margin:0;padding:0;list-style:none}
.anuime-cutaway-price__item{display:flex;align-items:center;gap:10px;padding:6px 8px;font-size:16px;font-weight:600;line-height:1.25}
.anuime-cutaway-price__item[data-hot="true"]{background:var(--part-face)}
.anuime-cutaway-price__item>span{width:13px;height:13px;flex:none;background:var(--tone)}
.anuime-cutaway-price__item>b{margin-left:auto}
`;

const tones = [
  "color-mix(in oklab,var(--foreground) 48%,var(--card))",
  "color-mix(in oklab,var(--primary) 52%,var(--foreground))",
  "var(--primary)",
  "color-mix(in oklab,var(--foreground) 70%,var(--card))",
  "oklch(.68 .17 45)",
  "var(--anuime-secondary-accent,var(--accent))",
];
const tall = 166;
const dollars = (amount: number) =>
  amount.toLocaleString("en", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

/** Atlas's price. Cut the total open, and every layer inside it is there to see. */
export function AnuimeCutawayPrice({
  parts,
  note,
  format = dollars,
  defaultOpen = false,
  className = "",
}: AnuimeCutawayPriceProps) {
  const [open, setOpen] = useState(defaultOpen);
  const [hot, setHot] = useState<string | null>(null);
  const total = parts.reduce((sum, part) => sum + part.amount, 0);
  let floor = 40 + tall + parts.length * 17;
  const layers = parts.map((part, index) => {
    const height = total > 0 ? (part.amount / total) * tall : 0;
    floor -= height;
    const top = floor;
    if (open) floor -= 17;
    return { ...part, height, top, tone: tones[index % tones.length] };
  });
  const point = (name: string) => ({
    onPointerEnter: () => setHot(name),
    onPointerLeave: () => setHot(null),
  });
  return (
    <>
      <AnuimeSpecialStyle name="cutaway-price" css={css} />
      <div
        {...anuimeOwn("atlas")}
        data-anuime-component="cutaway-price"
        className={`anuime-part anuime-cutaway-price ${className}`}
      >
        <svg
          aria-hidden="true"
          viewBox={`0 0 240 ${40 + tall + parts.length * 17 + 44}`}
          className="anuime-cutaway-price__block"
        >
          {layers.map(({ name, height, top, tone }) => (
            <g
              key={name}
              data-dim={hot !== null && hot !== name}
              className="anuime-cutaway-price__part"
              style={{ "--y": `${top}px`, "--tone": tone } as CSSProperties}
              {...point(name)}
            >
              <path d={`M10 0L120 40V${40 + height}L10 ${height}Z`} />
              <path d={`M230 0L120 40V${40 + height}L230 ${height}Z`} />
              <path d="M10 0L120 -40L230 0L120 40Z" />
            </g>
          ))}
        </svg>
        <div className="anuime-cutaway-price__words">
          <span className="anuime-cutaway-price__total">{format(total)}</span>
          {note ? <p>{note}</p> : null}
          {open ? (
            <ul className="anuime-cutaway-price__list">
              {[...layers].toReversed().map(({ name, amount, tone }) => (
                <li
                  key={name}
                  data-hot={hot === name}
                  className="anuime-cutaway-price__item"
                  style={{ "--tone": tone } as CSSProperties}
                  {...point(name)}
                >
                  <span aria-hidden="true" />
                  {name}
                  <b>{format(amount)}</b>
                </li>
              ))}
            </ul>
          ) : null}
          <AnuimeButton character="atlas" aria-expanded={open} onClick={() => setOpen(!open)}>
            {open ? "Close it up" : "Cut it open"}
          </AnuimeButton>
        </div>
      </div>
    </>
  );
}
