"use client";

import { useState, type CSSProperties } from "react";

import { AnuimePearl, useAnuimeValue } from "@/lib/anuime-form-parts";
import { AnuimeSpecialStyle, anuimeOwn } from "@/lib/anuime-special-parts";

export type AnuimeHazySearchItem = {
  title: string;
  /** Anything someone might half remember: colours, weather, people, places. */
  words: string[];
};

export type AnuimeHazySearchProps = {
  items: AnuimeHazySearchItem[];
  /** Offered as one press clues. */
  suggestions?: string[];
  clues?: string[];
  defaultClues?: string[];
  onCluesChange?: (clues: string[]) => void;
  onSelect?: (item: AnuimeHazySearchItem) => void;
  label?: string;
  className?: string;
};

const css = `
.anuime-hazy-search{display:grid;width:100%;max-width:620px;gap:16px;color:var(--foreground)}
.anuime-hazy-search__box{display:flex;flex-wrap:wrap;gap:7px;border-radius:30px;padding:8px;background:var(--card);box-shadow:inset 0 0 0 1.5px var(--input)}
.anuime-hazy-search__box:focus-within{box-shadow:inset 0 0 0 2.5px var(--ring)}
.anuime-hazy-search__clue{display:flex;min-height:44px;align-items:center;gap:8px;border:0;border-radius:99px;padding:0 16px 0 12px;background:var(--part-hover);color:var(--part-hover-ink);font:inherit;font-size:15px;font-weight:700;cursor:pointer}
.anuime-hazy-search__input{min-width:130px;min-height:44px;flex:1;border:0;padding:0 12px;background:none;color:inherit;font:inherit;font-size:16px}
.anuime-part .anuime-hazy-search__input:focus-visible{outline:0}
.anuime-hazy-search__input::placeholder{color:var(--part-mute);opacity:1}
.anuime-hazy-search__offers{display:flex;flex-wrap:wrap;gap:6px}
.anuime-hazy-search__offer{min-height:44px;border:0;border-radius:99px;padding:0 17px;background:none;box-shadow:inset 0 0 0 2px var(--border);color:inherit;font:inherit;font-size:15px;font-weight:700;cursor:pointer}
.anuime-hazy-search__offer:hover{background:var(--part-hover);color:var(--part-hover-ink)}
.anuime-hazy-search__finds{display:grid;grid-template-columns:repeat(auto-fill,minmax(128px,1fr));gap:8px;margin:0;padding:0;list-style:none}
.anuime-hazy-search__find{display:grid;width:100%;aspect-ratio:1;place-items:center;overflow:hidden;border:0;border-radius:50%;padding:12%;background:radial-gradient(circle at 34% 26%,white,color-mix(in oklab,var(--tone) 46%,white) 62%);color:color-mix(in oklab,var(--tone) 16%,black);font:inherit;font-size:15px;font-weight:700;line-height:1.25;text-align:center;cursor:pointer;opacity:calc(.45 + var(--clear)*.55);filter:blur(calc((1 - var(--clear))*2px));transform:scale(calc(.8 + var(--clear)*.2));transition:transform .5s var(--part-ease),filter .4s ease-out,opacity .4s ease-out}
.anuime-hazy-search__find:is(:hover,:focus-visible){opacity:1;filter:none}
.anuime-hazy-search__find[data-sure="true"]{box-shadow:0 0 0 5px var(--ring)}
`;

const tones = [
  "var(--accent)",
  "var(--anuime-secondary-accent,var(--secondary))",
  "color-mix(in oklab,var(--accent) 40%,oklch(.86 .09 90))",
];

/** Mochi's search, for when you only remember bits. Every clue brings a few things into focus. */
export function AnuimeHazySearch({
  items,
  suggestions = [],
  clues,
  defaultClues = [],
  onCluesChange,
  onSelect,
  label = "Add a clue",
  className = "",
}: AnuimeHazySearchProps) {
  const [known, setKnown] = useAnuimeValue(clues, defaultClues, onCluesChange);
  const [typed, setTyped] = useState("");
  const add = (raw: string) => {
    const clue = raw.trim().toLowerCase();
    if (clue && !known.includes(clue)) setKnown([...known, clue]);
    setTyped("");
  };
  const ranked = items
    .map((item, index) => {
      const about = [item.title, ...item.words].join(" ").toLowerCase();
      const hits = known.filter((clue) => about.includes(clue)).length;
      return { item, index, clear: known.length > 0 ? hits / known.length : 0.6 };
    })
    .toSorted((a, b) => b.clear - a.clear || a.index - b.index);
  const [first, second] = ranked;
  const sure =
    known.length > 1 && first !== undefined && first.clear > Math.max(0.6, second?.clear ?? 0);
  return (
    <>
      <AnuimeSpecialStyle name="hazy-search" css={css} />
      <div
        {...anuimeOwn("mochi")}
        role="search"
        data-anuime-component="hazy-search"
        className={`anuime-part anuime-hazy-search ${className}`}
      >
        <form
          className="anuime-hazy-search__box"
          onSubmit={(event) => {
            event.preventDefault();
            add(typed);
          }}
        >
          {known.map((clue) => (
            <button
              key={clue}
              type="button"
              aria-label={`Forget ${clue}`}
              className="anuime-hazy-search__clue"
              onClick={() => setKnown(known.filter((other) => other !== clue))}
            >
              <AnuimePearl size={16} />
              {clue}
            </button>
          ))}
          <input
            value={typed}
            aria-label={label}
            autoComplete="off"
            placeholder={known.length > 0 ? "and..." : "What do you half remember?"}
            className="anuime-hazy-search__input"
            onChange={(event) => setTyped(event.target.value)}
          />
        </form>
        {suggestions.length > 0 ? (
          <div role="group" aria-label="Clues to try" className="anuime-hazy-search__offers">
            {suggestions
              .filter((offer) => !known.includes(offer.toLowerCase()))
              .slice(0, 5)
              .map((offer) => (
                <button
                  key={offer}
                  type="button"
                  className="anuime-hazy-search__offer"
                  onClick={() => add(offer)}
                >
                  {offer}
                </button>
              ))}
          </div>
        ) : null}
        <ul aria-label="Closest first" className="anuime-hazy-search__finds">
          {ranked.map(({ item, index, clear }, rank) => (
            <li key={item.title}>
              <button
                type="button"
                data-sure={sure && rank === 0}
                className="anuime-hazy-search__find"
                style={{ "--clear": clear, "--tone": tones[index % 3] } as CSSProperties}
                onClick={() => onSelect?.(item)}
              >
                {item.title}
              </button>
            </li>
          ))}
        </ul>
        <p aria-live="polite" className="anuime-status">
          {sure
            ? `This one? ${first.item.title}.`
            : known.length > 0
              ? "Getting warmer. Give me another clue."
              : "Anything helps. Even a colour."}
        </p>
      </div>
    </>
  );
}
