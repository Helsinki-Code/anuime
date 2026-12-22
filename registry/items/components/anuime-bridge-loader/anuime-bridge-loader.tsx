"use client";

import type { HTMLAttributes } from "react";

import { AnuimeSpecialStyle, anuimeOwn } from "@/lib/anuime-special-parts";

export type AnuimeBridgeLoaderProps = HTMLAttributes<HTMLDivElement> & {
  /** How much is done, from 0 to 100. */
  value: number;
  /** What is being waited for. */
  label: string;
  doneLabel?: string;
  /** Rivet, Atlas's drone, rides the newest piece. */
  image?: string;
  /** Rivet once the bridge stands. */
  doneImage?: string;
};

type Member = readonly [x1: number, y1: number, x2: number, y2: number];

/** Eight bays, in the order you would really place them: deck, diagonal, post, then the top. */
const members: Member[] = Array.from({ length: 8 }).flatMap((_, bay): Member[] => {
  const left = 30 + bay * 60;
  const right = left + 60;
  const list: Member[] = [[left, 130, right, 130]];
  list.push(bay < 4 ? [left, 130, right, 62] : [left, 62, right, 130]);
  if (bay < 7) list.push([right, 130, right, 62]);
  if (bay > 0 && bay < 7) list.push([left, 62, right, 62]);
  return list;
});

const css = `
.anuime-bridge-loader{width:100%;max-width:560px;color:var(--foreground)}
.anuime-bridge-loader__amount{font-family:var(--anuime-heading-font,inherit);font-size:40px;font-weight:700;line-height:1}
.anuime-bridge-loader__drawing{display:block;width:100%;margin-top:8px;overflow:visible}
.anuime-bridge-loader__drawing line{stroke:var(--input);stroke-width:1.5;stroke-dasharray:5 6}
.anuime-bridge-loader__drawing line[data-in="true"]{stroke:var(--part-mute);stroke-width:7;stroke-dasharray:none}
.anuime-bridge-loader[data-character="atlas"] .anuime-bridge-loader__drawing line[data-new="true"]{stroke:var(--part-live)}
.anuime-bridge-loader__drawing circle{fill:var(--card);stroke:var(--part-mute);stroke-width:2.5}
.anuime-bridge-loader__pier{fill:var(--part-face);stroke:var(--input)}
`;

/** Atlas's progress. A bridge goes up one member at a time, and Rivet rides the newest one. */
export function AnuimeBridgeLoader({
  value,
  label,
  doneLabel = "It holds.",
  image = "https://anuime.com/characters/cast/rivet.webp",
  doneImage = "https://anuime.com/characters/cast/rivet-ok.webp",
  className = "",
  ...props
}: AnuimeBridgeLoaderProps) {
  const amount = Math.max(0, Math.min(100, Math.round(value)));
  const done = amount === 100;
  const placed = Math.round((amount / 100) * members.length);
  const ride = Math.min(30 + (amount / 100) * 480, 480) - 26;
  return (
    <>
      <AnuimeSpecialStyle name="bridge-loader" css={css} />
      <div
        {...props}
        {...anuimeOwn("atlas")}
        data-anuime-component="bridge-loader"
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={amount}
        aria-valuetext={done ? doneLabel : undefined}
        className={`anuime-part anuime-bridge-loader ${className}`}
      >
        <div aria-hidden="true" className="anuime-bridge-loader__amount">
          {done ? doneLabel : `${amount}%`}
        </div>
        <svg aria-hidden="true" viewBox="0 0 540 178" className="anuime-bridge-loader__drawing">
          <path className="anuime-bridge-loader__pier" d="M8 136H52V178H8ZM488 136H532V178H488Z" />
          {members.map(([x1, y1, x2, y2], index) => (
            <line
              key={`${x1}-${y1}-${x2}-${y2}`}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              data-in={index < placed}
              data-new={index === placed - 1 && !done}
            />
          ))}
          {members.slice(0, placed).map(([x1, y1, x2, y2]) => (
            <circle key={`${x1}-${y1}-${x2}-${y2}`} cx={x2} cy={y2} r="4.5" />
          ))}
          <image href={done ? doneImage : image} x={ride} y="0" width="52" height="52" />
        </svg>
      </div>
    </>
  );
}
