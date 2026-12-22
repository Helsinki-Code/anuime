"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from "react";

import { AnuimeButton } from "@/components/ui/anuime-button";
import { AnuimePearl } from "@/lib/anuime-form-parts";
import { AnuimeSpecialStyle, anuimeOwn } from "@/lib/anuime-special-parts";

export type AnuimeWhereWasIProps = {
  /** What is being read, for screen readers. */
  label: string;
  /** One entry for each paragraph, heading or list. */
  passages: ReactNode[];
  /** Keeps the place in this browser, so it is still there after a reload. */
  storageKey?: string;
  /** Covers the page while the reader is gone. Turning it off rolls the pearl back. */
  away?: boolean;
  onReturn?: () => void;
  awayTitle?: ReactNode;
  image?: string;
  /** How tall the page is, in pixels. */
  height?: number;
  className?: string;
};

const css = `
.anuime-where-was-i{position:relative;width:100%;max-width:620px;color:var(--foreground)}
.anuime-where-was-i__page{position:relative;overflow-y:auto;border-radius:28px;padding:24px 26px 24px 70px;background:var(--part-face);box-shadow:var(--part-soft);font-size:17px;line-height:1.65;overscroll-behavior:contain}
.anuime-where-was-i__passage{margin-bottom:8px;border-radius:18px;padding:7px 12px;transition:background .5s ease-out .6s}
.anuime-where-was-i__passage[data-place="true"]{background:var(--part-hover)}
.anuime-where-was-i__pearl{position:absolute;top:14px;left:24px;line-height:0;opacity:0;transform:translateY(var(--roll)) rotate(var(--turn));transition:transform 1.3s cubic-bezier(.4,.1,.3,1.15),opacity .25s ease-out}
.anuime-where-was-i__pearl[data-shown="true"]{opacity:1}
.anuime-where-was-i__cover{position:absolute;inset:0;display:grid;place-content:center;justify-items:center;gap:14px;border-radius:28px;background:var(--part-sheet);font-size:21px;font-weight:700;text-align:center}
.anuime-where-was-i__cover>img{width:84px;height:84px;border-radius:50%;object-fit:cover}
.anuime-where-was-i__say{padding:10px 6px 0}
`;

const margin = 60;

/** Mochi's bookmark. Come back whenever you like, and a pearl rolls to the line you left. */
export function AnuimeWhereWasI({
  label,
  passages,
  storageKey,
  away = false,
  onReturn,
  awayTitle = "Shh. I'm holding your place.",
  image = "https://anuime.com/characters/concepts/mochi-face-relief.webp",
  height = 290,
  className = "",
}: AnuimeWhereWasIProps) {
  const page = useRef<HTMLDivElement>(null);
  const cover = useRef<HTMLDivElement>(null);
  const kept = useRef(0);
  const wasAway = useRef(false);
  const [place, setPlace] = useState(-1);
  const [roll, setRoll] = useState(0);

  const returnTo = useCallback((index: number) => {
    const box = page.current;
    const passage = box?.querySelectorAll<HTMLElement>("[data-passage]")[index];
    if (!box || !passage || index < 1) return;
    const still = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
    setPlace(index);
    setRoll(passage.offsetTop - 14);
    box.scrollTo?.({
      top: Math.max(0, passage.offsetTop - margin),
      behavior: still ? "auto" : "smooth",
    });
  }, []);

  useEffect(() => {
    if (!storageKey) return;
    try {
      kept.current = Number(localStorage.getItem(storageKey) ?? 0);
    } catch {
      return;
    }
    returnTo(kept.current);
  }, [returnTo, storageKey]);

  useEffect(() => {
    if (away) {
      wasAway.current = true;
      cover.current?.querySelector("button")?.focus();
      return undefined;
    }
    if (!wasAway.current) return undefined;
    wasAway.current = false;
    const box = page.current;
    if (box) box.scrollTop = 0;
    box?.focus({ preventScroll: true });
    const timer = setTimeout(() => returnTo(kept.current), 350);
    return () => clearTimeout(timer);
  }, [away, returnTo]);

  const remember = () => {
    const box = page.current;
    if (!box || away) return;
    const all = Array.from(box.querySelectorAll<HTMLElement>("[data-passage]"));
    const here = all.findIndex(
      (passage) => passage.offsetTop + passage.offsetHeight / 2 > box.scrollTop + margin,
    );
    kept.current = here < 0 ? all.length - 1 : here;
    if (!storageKey) return;
    try {
      localStorage.setItem(storageKey, String(kept.current));
    } catch {
      // Private windows may refuse. The place is still kept until the page closes.
    }
  };

  return (
    <>
      <AnuimeSpecialStyle name="where-was-i" css={css} />
      <div
        {...anuimeOwn("mochi")}
        data-anuime-component="where-was-i"
        className={`anuime-part anuime-where-was-i ${className}`}
      >
        <div style={{ position: "relative" }}>
          <div
            ref={page}
            role="region"
            aria-label={label}
            // A page that scrolls has to be reachable with the keyboard.
            // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex
            tabIndex={0}
            inert={away}
            className="anuime-where-was-i__page"
            style={{ height }}
            onScroll={remember}
          >
            <span
              data-shown={place >= 0 && !away}
              className="anuime-where-was-i__pearl"
              style={{ "--roll": `${roll}px`, "--turn": `${roll * 2}deg` } as CSSProperties}
            >
              <AnuimePearl size={30} />
            </span>
            {passages.map((passage, index) => (
              <div
                // The passages are fixed text, so their position is their identity.
                key={index}
                data-passage=""
                data-place={place === index}
                className="anuime-where-was-i__passage"
              >
                {passage}
              </div>
            ))}
          </div>
          {away ? (
            <div ref={cover} className="anuime-where-was-i__cover">
              <img src={image} alt="" />
              {awayTitle}
              <AnuimeButton character="mochi" onClick={onReturn}>
                Come back
              </AnuimeButton>
            </div>
          ) : null}
        </div>
        <p aria-live="polite" className="anuime-status anuime-where-was-i__say">
          {away
            ? "Your place is safe with me."
            : place >= 0
              ? "You were right here! I kept your place."
              : "Scroll a bit. Then wander off."}
        </p>
      </div>
    </>
  );
}
