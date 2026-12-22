"use client";

import { AnuimeBolt } from "@/lib/anuime-form-parts";
import { AnuimeSpecialStyle, anuimeOwn } from "@/lib/anuime-special-parts";

export type AnuimeThreeBoltsProps = {
  /** Every place a copy is kept, in the order it gets there. */
  places?: string[];
  /** How many of them hold the newest version. */
  saved: number;
  /** Turn it off when there's no connection, so nobody waits for the rest. */
  online?: boolean;
  /** Replaces Atlas's own line. */
  note?: string;
  className?: string;
};

const css = `
.anuime-three-bolts{width:100%;max-width:520px;color:var(--foreground)}
.anuime-three-bolts__places{display:grid;grid-auto-columns:1fr;grid-auto-flow:column;gap:3px;margin:0 0 12px;padding:0;list-style:none}
.anuime-three-bolts__place{display:grid;align-content:start;justify-items:center;gap:10px;padding:18px 6px 14px;background:var(--part-face);color:var(--part-mute);font-size:15px;font-weight:600;line-height:1.2;text-align:center;transition:background .2s linear}
.anuime-three-bolts__place[data-held="true"]{background:color-mix(in oklab,var(--part-ok) 26%,var(--card));color:var(--foreground)}
`;

const numbers = ["", "once", "twice", "three times", "four times", "five times"];

/** Atlas's save status. One bolt turns home for each copy, so you know when it's safe to close. */
export function AnuimeThreeBolts({
  places = ["This device", "The cloud", "The second copy"],
  saved,
  online = true,
  note,
  className = "",
}: AnuimeThreeBoltsProps) {
  const say =
    note ??
    (saved >= places.length
      ? `Saved ${numbers[places.length] ?? `${places.length} times`}. Close it whenever you like.`
      : saved === 0
        ? "Loose. Give it a second."
        : online
          ? "Tightening."
          : "Saved here. The rest waits for the connection.");
  return (
    <>
      <AnuimeSpecialStyle name="three-bolts" css={css} />
      <div
        {...anuimeOwn("atlas")}
        data-anuime-component="three-bolts"
        className={`anuime-part anuime-three-bolts ${className}`}
      >
        <ul className="anuime-three-bolts__places">
          {places.map((place, index) => (
            <li key={place} data-held={index < saved} className="anuime-three-bolts__place">
              <AnuimeBolt seated={index < saved} size={42} />
              <span>
                {place}
                <span className="anuime-unseen">
                  {index < saved ? ", saved" : ", not saved yet"}
                </span>
              </span>
            </li>
          ))}
        </ul>
        <p role="status" className="anuime-status">
          {say}
        </p>
      </div>
    </>
  );
}
