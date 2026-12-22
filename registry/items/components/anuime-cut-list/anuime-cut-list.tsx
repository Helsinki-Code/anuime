"use client";

import type { CSSProperties, ReactNode } from "react";

import {
  AnuimeCut,
  AnuimeSpecialStyle,
  anuimeOwn,
  useAnuimeOrder,
} from "@/lib/anuime-special-parts";

export type AnuimeCutListProps = {
  /** What is being ranked, for screen readers. */
  label: string;
  /** Each name must be different. */
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (value: string[]) => void;
  /** Draw one row differently, such as with a mark beside its name. */
  renderItem?: (name: string, place: number) => ReactNode;
  className?: string;
};

const css = `
.anuime-cut-list{display:grid;width:100%;max-width:520px;gap:8px;margin:0;padding:0;color:var(--foreground);list-style:none}
.anuime-cut-list__row{position:relative;transform:translateY(var(--y,0))}
.anuime-cut-list__row[data-held="true"]{z-index:3}
.anuime-cut-list__face{display:flex;height:62px;align-items:center;gap:20px;overflow:hidden;padding:0 60px 0 20px;font-size:18px;font-weight:500}
.anuime-cut-list__place{width:1em;color:var(--part-mute)}
.anuime-cut-list__row:not([data-held="true"]) .anuime-cut__seam{opacity:0}
.anuime-cut-list__grip{position:absolute;top:7px;right:7px;display:grid;width:48px;height:48px;place-items:center;border:0;border-radius:7px;background:none;color:var(--part-mute);cursor:grab;touch-action:none}
.anuime-cut-list__grip:hover{color:var(--foreground)}
.anuime-cut-list__row[data-held="true"] .anuime-cut-list__grip{cursor:grabbing}
`;

/** Kira's ranking. Lift a row and the cut opens under your hand. It closes when you put it down. */
export function AnuimeCutList({
  label,
  value,
  defaultValue = [],
  onValueChange,
  renderItem,
  className = "",
}: AnuimeCutListProps) {
  const { items, held, handle } = useAnuimeOrder({ value, defaultValue, onValueChange });
  return (
    <>
      <AnuimeSpecialStyle name="cut-list" css={css} />
      <ol
        {...anuimeOwn("kira")}
        aria-label={label}
        data-anuime-component="cut-list"
        className={`anuime-part anuime-cut-list ${className}`}
      >
        {items.map((name, index) => {
          const lifted = held?.name === name;
          return (
            <li
              key={name}
              data-held={lifted || undefined}
              className="anuime-cut-list__row"
              style={lifted ? ({ "--y": `${held.y}px` } as CSSProperties) : undefined}
            >
              <AnuimeCut at="74%" lit={lifted} gap={lifted ? 10 : 0}>
                <div data-character="kira" className="anuime-lacquer anuime-cut-list__face">
                  <span className="anuime-cut-list__place">{index + 1}</span>
                  {renderItem ? renderItem(name, index) : name}
                </div>
              </AnuimeCut>
              <button
                {...handle(name)}
                type="button"
                aria-label={`Move ${name}, place ${index + 1} of ${items.length}. Use the arrow keys.`}
                className="anuime-cut-list__grip"
              >
                <svg
                  aria-hidden="true"
                  viewBox="0 0 14 22"
                  width="14"
                  height="22"
                  fill="currentColor"
                >
                  {[3, 11, 19].flatMap((y) =>
                    [3, 11].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="2" />),
                  )}
                </svg>
              </button>
            </li>
          );
        })}
      </ol>
    </>
  );
}
