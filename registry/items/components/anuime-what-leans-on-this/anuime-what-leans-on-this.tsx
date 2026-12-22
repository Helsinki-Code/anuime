"use client";

import { useState, type CSSProperties } from "react";

import { AnuimeButton } from "@/components/ui/anuime-button";
import { AnuimeSpecialStyle, anuimeNames, anuimeOwn } from "@/lib/anuime-special-parts";

export type AnuimeWhatLeansOnThisItem = {
  id: string;
  name: string;
  /** The ids of everything this one stands on. */
  needs?: string[];
};

export type AnuimeWhatLeansOnThisProps = {
  /** What the pieces are, for screen readers. */
  label: string;
  /** No piece may stand on itself, even by way of others. */
  items: AnuimeWhatLeansOnThisItem[];
  defaultSelected?: string;
  /** Only runs when nothing leans on it. Take it out of `items` here. */
  onRemove?: (id: string) => void;
  className?: string;
};

const css = `
.anuime-what-leans-on-this{width:100%;max-width:620px;color:var(--foreground)}
.anuime-what-leans-on-this__frame{position:relative;height:calc(var(--floors)*104px)}
.anuime-what-leans-on-this__struts{position:absolute;inset:0;width:100%;height:100%}
.anuime-what-leans-on-this__struts>line{stroke:var(--input);stroke-width:6;transition:stroke .2s linear}
.anuime-what-leans-on-this__struts>line[data-hot="true"]{stroke:oklch(.7 .19 45)}
.anuime-what-leans-on-this__piece{position:absolute;top:var(--y);left:var(--x);width:29%;min-height:62px;border:0;padding:6px;background:var(--part-face);box-shadow:inset 0 0 0 1.5px var(--input);color:inherit;font:inherit;font-size:16px;font-weight:600;line-height:1.15;translate:-50% -50%;cursor:pointer;transition:background .2s linear}
.anuime-what-leans-on-this__piece[aria-pressed="true"]{background:var(--primary);color:var(--primary-foreground)}
.anuime-what-leans-on-this[data-character="atlas"] .anuime-what-leans-on-this__piece[data-leans="true"]{background:oklch(.76 .16 52);color:oklch(.22 .05 45);animation:anuime-lean .16s linear 6}
.anuime-what-leans-on-this__foot{margin-top:12px}
@keyframes anuime-lean{25%{transform:translate(1.5px,-1px) rotate(.5deg)}75%{transform:translate(-1.5px,1px) rotate(-.5deg)}}
`;

/** Atlas's delete check. Press a piece, and everything that would fall with it trembles. */
export function AnuimeWhatLeansOnThis({
  label,
  items,
  defaultSelected,
  onRemove,
  className = "",
}: AnuimeWhatLeansOnThisProps) {
  const [picked, setPicked] = useState(defaultSelected);
  const [removed, setRemoved] = useState("");
  const byId = new Map(items.map((item) => [item.id, item]));
  const needs = (item: AnuimeWhatLeansOnThisItem) =>
    (item.needs ?? []).filter((id) => byId.has(id));

  // A piece sits one floor above the highest thing it stands on.
  const floors = new Map<string, number>();
  const floorOf = (id: string, below: string[] = []): number => {
    const known = floors.get(id);
    if (known !== undefined) return known;
    const item = byId.get(id);
    if (!item || below.includes(id)) return 0;
    const under = needs(item).map((need) => floorOf(need, [...below, id]) + 1);
    const floor = Math.max(0, ...under);
    floors.set(id, floor);
    return floor;
  };
  for (const item of items) floorOf(item.id);
  const top = Math.max(0, ...floors.values());
  const places = new Map<string, { x: number; y: number }>();
  for (let floor = 0; floor <= top; floor += 1) {
    const level = items.filter((item) => floors.get(item.id) === floor);
    level.forEach((item, index) =>
      places.set(item.id, {
        x: ((index + 0.5) / Math.max(level.length, floor === 0 ? 1 : 2)) * 100,
        y: ((top - floor + 0.5) / (top + 1)) * 100,
      }),
    );
  }

  const leaning = new Set<string>();
  const lean = (id: string) => {
    for (const item of items) {
      if (leaning.has(item.id) || !needs(item).includes(id)) continue;
      leaning.add(item.id);
      lean(item.id);
    }
  };
  const selected = picked === undefined ? undefined : byId.get(picked);
  if (selected) lean(selected.id);
  const names = items.filter((item) => leaning.has(item.id)).map((item) => item.name);

  return (
    <>
      <AnuimeSpecialStyle name="what-leans-on-this" css={css} />
      <div
        {...anuimeOwn("atlas")}
        role="group"
        aria-label={label}
        data-anuime-component="what-leans-on-this"
        className={`anuime-part anuime-what-leans-on-this ${className}`}
      >
        <div
          className="anuime-what-leans-on-this__frame"
          style={{ "--floors": top + 1 } as CSSProperties}
        >
          <svg
            aria-hidden="true"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="anuime-what-leans-on-this__struts"
          >
            {items.flatMap((item) =>
              needs(item).map((need) => {
                const from = places.get(item.id);
                const to = places.get(need);
                const hot = leaning.has(item.id) && (need === selected?.id || leaning.has(need));
                return from && to ? (
                  <line
                    key={`${item.id} ${need}`}
                    data-hot={hot}
                    x1={from.x}
                    y1={from.y}
                    x2={to.x}
                    y2={to.y}
                    vectorEffect="non-scaling-stroke"
                  />
                ) : null;
              }),
            )}
          </svg>
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              aria-pressed={selected?.id === item.id}
              data-leans={leaning.has(item.id)}
              className="anuime-what-leans-on-this__piece"
              style={
                {
                  "--x": `${places.get(item.id)?.x ?? 50}%`,
                  "--y": `${places.get(item.id)?.y ?? 50}%`,
                } as CSSProperties
              }
              onClick={() => setPicked(item.id)}
            >
              {item.name}
            </button>
          ))}
        </div>
        <div className="anuime-foot anuime-what-leans-on-this__foot">
          <span aria-live="polite" className="anuime-status">
            {!selected
              ? removed
                ? `${removed} is gone. Everything else held.`
                : "Press a piece to see what leans on it."
              : names.length > 0
                ? `${names.length} ${names.length > 1 ? "things fall" : "thing falls"} with ${selected.name}: ${anuimeNames(names)}.`
                : `Nothing leans on ${selected.name}. Safe to remove.`}
          </span>
          {selected && onRemove ? (
            <AnuimeButton
              character="atlas"
              variant="danger"
              disabled={names.length > 0}
              onClick={() => {
                setRemoved(selected.name);
                setPicked(undefined);
                onRemove(selected.id);
              }}
            >
              {names.length > 0 ? "Move those first" : "Remove it"}
            </AnuimeButton>
          ) : null}
        </div>
      </div>
    </>
  );
}
