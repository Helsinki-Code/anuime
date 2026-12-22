"use client";

import type { CSSProperties } from "react";

import { useAnuimeValue } from "@/lib/anuime-form-parts";
import { moveFocus } from "@/lib/anuime-parts";
import { AnuimeSpecialStyle, anuimeOwn } from "@/lib/anuime-special-parts";

/** Left, top, width and height, each a percentage of the page. */
export type AnuimeAfterimageBox = [left: number, top: number, width: number, height: number];

export type AnuimeAfterimageVersion = {
  name: string;
  /** What changed, in a sentence. */
  note: string;
  /** Where each piece sat. Use the same names in every version. */
  parts: Record<string, AnuimeAfterimageBox>;
};

export type AnuimeAfterimageProps = {
  /** What the versions are of, for screen readers. */
  label: string;
  /** Oldest first. */
  versions: AnuimeAfterimageVersion[];
  /** Which version is showing. The newest, unless you say. */
  value?: number;
  defaultValue?: number;
  onValueChange?: (version: number) => void;
  className?: string;
};

const css = `
.anuime-afterimage{display:grid;width:100%;max-width:560px;gap:12px;color:var(--foreground)}
.anuime-afterimage__page{position:relative;overflow:hidden;aspect-ratio:1.75;border-radius:8px;background:var(--card);box-shadow:inset 0 0 0 1px var(--border)}
.anuime-afterimage__paths{position:absolute;z-index:2;inset:0;width:100%;height:100%;pointer-events:none}
.anuime-afterimage__paths>line{stroke:var(--accent);stroke-width:2;stroke-dasharray:5 5}
.anuime-afterimage__piece,.anuime-afterimage__ghost{position:absolute;top:var(--t);left:var(--l);width:var(--w);height:var(--h)}
.anuime-afterimage__piece{overflow:hidden;padding:6px 10px;background:var(--secondary);box-shadow:inset 0 0 0 1px var(--border);font-size:15px;font-weight:600;line-height:1.2}
.anuime-afterimage[data-character="kira"] .anuime-afterimage__piece{transition:top .3s var(--part-ease),left .3s var(--part-ease),width .3s var(--part-ease),height .3s var(--part-ease)}
.anuime-afterimage__piece[data-moved="true"]{box-shadow:0 0 0 2px var(--foreground)}
.anuime-afterimage__ghost{border:2px solid var(--accent);background:color-mix(in oklab,var(--accent) 16%,transparent)}
.anuime-afterimage__versions{display:grid;grid-auto-columns:1fr;grid-auto-flow:column}
.anuime-afterimage__version{min-height:46px;border:0;border-top:3px solid var(--border);padding:0 4px;background:none;color:var(--part-mute);font:inherit;font-size:15px;font-weight:600;cursor:pointer}
.anuime-afterimage__version[aria-checked="true"]{border-color:var(--accent);color:var(--foreground)}
`;

const place = ([left, top, width, height]: AnuimeAfterimageBox) =>
  ({
    "--l": `${left}%`,
    "--t": `${top}%`,
    "--w": `${width}%`,
    "--h": `${height}%`,
  }) as CSSProperties;

/** Kira's history. Violet stays where each piece used to be. */
export function AnuimeAfterimage({
  label,
  versions,
  value,
  defaultValue,
  onValueChange,
  className = "",
}: AnuimeAfterimageProps) {
  const [at, setAt] = useAnuimeValue(value, defaultValue ?? versions.length - 1, onValueChange);
  const now = versions[at];
  const was = versions[at - 1]?.parts;
  const parts = Object.entries(now?.parts ?? {});
  const moved = parts.flatMap(([name, box]) => {
    const old = was?.[name];
    return old && old.join() !== box.join() ? [{ name, box, old }] : [];
  });
  return (
    <>
      <AnuimeSpecialStyle name="afterimage" css={css} />
      <div
        {...anuimeOwn("kira")}
        data-anuime-component="afterimage"
        className={`anuime-part anuime-afterimage ${className}`}
      >
        <div aria-hidden="true" className="anuime-afterimage__page">
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="anuime-afterimage__paths"
          >
            {moved.map(({ name, box, old }) => (
              <line
                key={name}
                x1={old[0] + old[2] / 2}
                y1={old[1] + old[3] / 2}
                x2={box[0] + box[2] / 2}
                y2={box[1] + box[3] / 2}
                vectorEffect="non-scaling-stroke"
              />
            ))}
          </svg>
          {moved.map(({ name, old }) => (
            <span key={name} className="anuime-afterimage__ghost" style={place(old)} />
          ))}
          {parts.map(([name, box]) => (
            <span
              key={name}
              data-moved={moved.some((piece) => piece.name === name)}
              className="anuime-afterimage__piece"
              style={place(box)}
            >
              {name}
            </span>
          ))}
        </div>
        <div
          role="radiogroup"
          aria-label={label}
          className="anuime-afterimage__versions"
          onKeyDown={(event) => moveFocus(event)}
        >
          {versions.map((version, index) => (
            <button
              key={version.name}
              type="button"
              role="radio"
              aria-checked={at === index}
              tabIndex={at === index ? 0 : -1}
              className="anuime-afterimage__version"
              onClick={() => setAt(index)}
              onFocus={() => setAt(index)}
            >
              {version.name}
            </button>
          ))}
        </div>
        <p aria-live="polite" className="anuime-status">
          {now?.note}
          {moved.length > 0
            ? ` ${moved.length} ${moved.length > 1 ? "things" : "thing"} moved.`
            : ""}
        </p>
      </div>
    </>
  );
}
