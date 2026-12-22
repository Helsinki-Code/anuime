"use client";

import { useState } from "react";

import { AnuimeSpecialStyle, anuimeOwn } from "@/lib/anuime-special-parts";

export type AnuimeBestOfSevenProps = {
  /** What is being decided, for screen readers. */
  label: string;
  /** Two or more names, each different. Eight of them makes seven duels. */
  items: string[];
  /** The order they fell in, with the winner first. */
  onDecide?: (ranking: string[]) => void;
  className?: string;
};

const css = `
.anuime-best-of-seven{width:100%;max-width:560px;color:var(--foreground)}
.anuime-best-of-seven__cuts{display:flex;justify-content:center;gap:14px;margin-bottom:20px}
.anuime-best-of-seven__cut{width:5px;height:26px;background:var(--input);transition:background .2s ease-out}
.anuime-best-of-seven[data-character="kira"] .anuime-best-of-seven__cut{transform:skewX(-17deg)}
.anuime-best-of-seven[data-character="kira"] .anuime-best-of-seven__cut[data-done="true"]{width:5px;background:var(--accent)}
.anuime-best-of-seven__duel{position:relative;height:220px}
.anuime-best-of-seven__side{position:absolute;inset:0;display:flex;flex-direction:column;border:0;padding:24px;color:inherit;font:inherit;cursor:pointer;transition:transform .24s ease-out}
.anuime-best-of-seven__side>b{max-width:8em;font-size:22px;font-weight:700;line-height:1.2}
.anuime-best-of-seven__side>small{font-size:15px}
.anuime-best-of-seven__side[data-side="left"]{align-items:flex-start;background:var(--primary);color:var(--primary-foreground);text-align:left;clip-path:polygon(0 0,calc(50% + 32px) 0,calc(50% - 36px) 100%,0 100%)}
.anuime-best-of-seven__side[data-side="right"]{align-items:flex-end;justify-content:flex-end;background:var(--secondary);text-align:right;clip-path:polygon(calc(50% + 38px) 0,100% 0,100% 100%,calc(50% - 30px) 100%)}
.anuime-best-of-seven__side[data-side="left"]:hover{transform:translateX(-5px)}
.anuime-best-of-seven__side[data-side="right"]:hover{transform:translateX(5px)}
.anuime-part .anuime-best-of-seven__side:focus-visible{outline:0}
.anuime-best-of-seven__side:focus-visible>b{text-decoration:underline;text-decoration-thickness:3px;text-underline-offset:6px}
.anuime-best-of-seven__won{display:grid;min-height:220px;align-content:center;gap:12px}
.anuime-best-of-seven__won>b{font-size:36px;font-weight:700;letter-spacing:-.03em;line-height:1.05}
.anuime-best-of-seven__won>ol{margin:0;padding-left:26px;color:var(--part-mute);font-size:16px;line-height:1.6;list-style:decimal}
`;

/** Kira's ranking. Two at a time, until one is left standing. */
export function AnuimeBestOfSeven({
  label,
  items,
  onDecide,
  className = "",
}: AnuimeBestOfSevenProps) {
  // The one still standing, then everyone who fell, latest first.
  const [ranking, setRanking] = useState<string[]>([]);
  const standing = ranking[0] ?? items[0];
  const round = Math.max(1, ranking.length);
  const duels = items.length - 1;
  const challenger = items[round];
  const over = round > duels || standing === undefined || challenger === undefined;
  const pick = (winner: string, loser: string) => {
    const next = [winner, loser, ...ranking.slice(1)];
    setRanking(next);
    if (next.length > duels) onDecide?.(next);
  };
  return (
    <>
      <AnuimeSpecialStyle name="best-of-seven" css={css} />
      <div
        {...anuimeOwn("kira")}
        role="group"
        aria-label={label}
        data-anuime-component="best-of-seven"
        className={`anuime-part anuime-best-of-seven ${className}`}
      >
        <div aria-hidden="true" className="anuime-best-of-seven__cuts">
          {items.slice(1).map((item, index) => (
            <span
              key={item}
              data-done={index < round - 1 || over}
              className="anuime-best-of-seven__cut"
            />
          ))}
        </div>
        {over ? (
          <div className="anuime-best-of-seven__won">
            <b>{standing}</b>
            <ol start={2}>
              {ranking.slice(1, 5).map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ol>
          </div>
        ) : (
          <div className="anuime-best-of-seven__duel">
            <button
              type="button"
              data-side="left"
              className="anuime-best-of-seven__side"
              onClick={() => pick(standing, challenger)}
            >
              <b>{standing}</b>
              <small>{round > 1 ? "Still standing" : "Challenger"}</small>
            </button>
            <button
              type="button"
              data-side="right"
              className="anuime-best-of-seven__side"
              onClick={() => pick(challenger, standing)}
            >
              <b>{challenger}</b>
              <small>Challenger</small>
            </button>
          </div>
        )}
        <div className="anuime-foot">
          <span aria-live="polite" className="anuime-status">
            {over ? `${duels} duels. One left.` : `Duel ${round} of ${duels}. Pick one.`}
          </span>
          {ranking.length > 0 ? (
            <button type="button" className="anuime-quiet" onClick={() => setRanking([])}>
              Again
            </button>
          ) : null}
        </div>
      </div>
    </>
  );
}
