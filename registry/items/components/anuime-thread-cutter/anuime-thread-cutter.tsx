"use client";

import { useEffect, useRef, useState, type CSSProperties, type PointerEvent } from "react";

import { useAnuimeValue } from "@/lib/anuime-form-parts";
import { AnuimeSpecialStyle, anuimeOwn } from "@/lib/anuime-special-parts";

export type AnuimeThreadCutterItem = { id: string; name: string; note?: string };

export type AnuimeThreadCutterProps = {
  /** What the threads are, for screen readers. */
  label: string;
  items: AnuimeThreadCutterItem[];
  /** The ids of the threads that are cut. */
  cut?: string[];
  defaultCut?: string[];
  onCutChange?: (cut: string[]) => void;
  /** The line underneath, once something is cut. */
  summary?: (cut: string[]) => string;
  className?: string;
};

const css = `
.anuime-thread-cutter{width:100%;max-width:620px;color:var(--foreground)}
.anuime-thread-cutter__threads{position:relative;margin:0;padding:0;list-style:none;cursor:crosshair;touch-action:pan-y;user-select:none}
.anuime-thread-cutter__thread{position:relative;display:grid;height:70px;grid-template-columns:1fr 60px;align-items:start;gap:0 14px;padding-top:4px}
.anuime-thread-cutter__words{display:flex;min-width:0;flex-wrap:wrap;justify-content:space-between;gap:0 14px;font-size:16px;line-height:1.35;transition:opacity .2s ease-out}
.anuime-thread-cutter__words>b{font-weight:600}
.anuime-thread-cutter__words>span{color:var(--part-mute);font-size:15px}
.anuime-thread-cutter__zone{position:absolute;inset:0 0 0 46%;z-index:2;touch-action:none}
.anuime-thread-cutter__thread>button{position:relative;z-index:3;margin-top:-10px;padding:0 6px;text-align:right}
.anuime-thread-cutter__line{position:absolute;top:80%;height:2px;background:var(--input);transition:transform .3s var(--part-ease),opacity .2s ease-out}
.anuime-thread-cutter__line[data-side="left"]{left:0;width:var(--x);transform-origin:0 50%}
.anuime-thread-cutter__line[data-side="right"]{right:0;left:var(--x);transform-origin:100% 50%}
.anuime-thread-cutter__thread[data-cut="true"] .anuime-thread-cutter__words{opacity:.62}
.anuime-thread-cutter__thread[data-cut="true"] .anuime-thread-cutter__line{opacity:.5;transform:translateY(4px) scaleX(.62)}
.anuime-thread-cutter__trail{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none}
.anuime-thread-cutter__trail>polyline{fill:none;stroke:var(--accent);stroke-width:4;stroke-linecap:round;stroke-linejoin:round}
`;

type Point = [x: number, y: number];

/** Kira's clear-out. Swipe down across the threads, and every one you cross is cut. */
export function AnuimeThreadCutter({
  label,
  items,
  cut,
  defaultCut = [],
  onCutChange,
  summary = (gone) => `${gone.length} cut.`,
  className = "",
}: AnuimeThreadCutterProps) {
  const [gone, setGone] = useAnuimeValue(cut, defaultCut, onCutChange);
  const [at, setAt] = useState<Record<string, number>>({});
  const [trail, setTrail] = useState<Point[]>([]);
  const list = useRef<HTMLUListElement>(null);
  const last = useRef<Point | null>(null);
  const now = useRef(gone);
  const fade = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => {
    now.current = gone;
  }, [gone]);
  useEffect(() => () => clearTimeout(fade.current), []);

  const swipe = (event: PointerEvent<HTMLUListElement>) => {
    const box = event.currentTarget.getBoundingClientRect();
    const point: Point = [event.clientX - box.left, event.clientY - box.top];
    const from = last.current;
    last.current = point;
    setTrail((points) => [...points.slice(-14), point]);
    if (!from) return;
    const crossed: Record<string, number> = {};
    for (const row of event.currentTarget.querySelectorAll<HTMLElement>("[data-thread]")) {
      const id = row.dataset.thread ?? "";
      const line = row.offsetTop + row.offsetHeight * 0.8;
      if (now.current.includes(id) || (from[1] - line) * (point[1] - line) >= 0) continue;
      const x = from[0] + ((point[0] - from[0]) * (line - from[1])) / (point[1] - from[1]);
      crossed[id] = Math.max(8, Math.min(92, (x / box.width) * 100));
    }
    const ids = Object.keys(crossed);
    if (ids.length === 0) return;
    setAt((places) => ({ ...places, ...crossed }));
    now.current = [...now.current, ...ids];
    setGone(now.current);
  };
  const lift = () => {
    last.current = null;
    clearTimeout(fade.current);
    fade.current = setTimeout(() => setTrail([]), 160);
  };

  return (
    <>
      <AnuimeSpecialStyle name="thread-cutter" css={css} />
      <div
        {...anuimeOwn("kira")}
        data-anuime-component="thread-cutter"
        className={`anuime-part anuime-thread-cutter ${className}`}
      >
        <ul
          ref={list}
          aria-label={label}
          className="anuime-thread-cutter__threads"
          onPointerDown={(event) => {
            if ((event.target as HTMLElement).closest("button")) return;
            event.currentTarget.setPointerCapture(event.pointerId);
            last.current = null;
            swipe(event);
          }}
          onPointerMove={(event) => {
            if (event.currentTarget.hasPointerCapture(event.pointerId)) swipe(event);
          }}
          onPointerUp={lift}
          onPointerCancel={lift}
        >
          {items.map((item) => {
            const isCut = gone.includes(item.id);
            return (
              <li
                key={item.id}
                data-thread={item.id}
                data-cut={isCut}
                className="anuime-thread-cutter__thread"
                style={{ "--x": `${isCut ? (at[item.id] ?? 50) : 50}%` } as CSSProperties}
              >
                <span className="anuime-thread-cutter__words">
                  <b>{item.name}</b>
                  {item.note ? <span>{item.note}</span> : null}
                </span>
                <button
                  type="button"
                  className="anuime-quiet"
                  aria-label={`${isCut ? "Tie again" : "Cut"}: ${item.name}`}
                  onClick={() =>
                    setGone(isCut ? gone.filter((id) => id !== item.id) : [...gone, item.id])
                  }
                >
                  {isCut ? "Tie" : "Cut"}
                </button>
                <span aria-hidden="true" data-side="left" className="anuime-thread-cutter__line" />
                <span aria-hidden="true" data-side="right" className="anuime-thread-cutter__line" />
              </li>
            );
          })}
          <li aria-hidden="true" className="anuime-thread-cutter__zone" />
          <li aria-hidden="true">
            <svg className="anuime-thread-cutter__trail">
              <polyline points={trail.map((point) => point.join()).join(" ")} />
            </svg>
          </li>
        </ul>
        <div className="anuime-foot">
          <span aria-live="polite" className="anuime-status">
            {gone.length > 0 ? summary(gone) : "Swipe down across the lines."}
          </span>
          {gone.length > 0 ? (
            <button type="button" className="anuime-quiet" onClick={() => setGone([])}>
              Tie them all
            </button>
          ) : null}
        </div>
      </div>
    </>
  );
}
