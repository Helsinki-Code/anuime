"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from "react";

import { AnuimeButton } from "@/components/ui/anuime-button";
import { useAnuimeValue } from "@/lib/anuime-form-parts";
import { AnuimeSpecialStyle, anuimeOwn } from "@/lib/anuime-special-parts";

export type AnuimeSquishScaleProps = {
  /** The question. */
  label?: string;
  /** From -100, squashed flat, to 100, as tall as it goes. */
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  /** Leave it out and there is no button. */
  onSend?: (value: number) => void;
  sendLabel?: ReactNode;
  thanks?: string;
  disabled?: boolean;
  className?: string;
};

const css = `
.anuime-squish-scale{display:grid;width:100%;max-width:360px;justify-items:center;gap:8px;color:var(--foreground);text-align:center}
.anuime-squish-scale__ask{font-size:16px;font-weight:700}
.anuime-squish-scale__mochi{width:100%;max-width:300px;height:250px;border-radius:28px;cursor:ns-resize;touch-action:none;user-select:none}
.anuime-squish-scale__mochi[aria-disabled="true"]{opacity:.5;cursor:not-allowed}
.anuime-squish-scale__mochi>svg{display:block;width:100%;height:100%}
.anuime-squish-scale__mochi g{transition:transform .28s var(--part-ease)}
.anuime-squish-scale__body{fill:color-mix(in oklab,var(--accent) 46%,white);stroke:var(--anuime-accent,var(--accent));stroke-width:2.4;vector-effect:non-scaling-stroke}
.anuime-squish-scale__shine{fill:var(--part-sheet)}
.anuime-squish-scale__line{fill:none;stroke:var(--accent-foreground);stroke-width:4;stroke-linecap:round}
.anuime-squish-scale__eye{fill:var(--accent-foreground)}
.anuime-squish-scale__cheek{fill:var(--accent)}
.anuime-squish-scale__shade{fill:color-mix(in oklab,black 18%,transparent)}
.anuime-squish-scale__say{min-height:1.4em;font-size:20px;font-weight:700;line-height:1.35}
`;

const words = (value: number) =>
  value < -60
    ? "Flat as a pancake. Oh no."
    : value < -15
      ? "A bit squashed."
      : value < 25
        ? "Just a mochi, being fine."
        : value < 70
          ? "Ooh, stretchy!"
          : "Sooo stretchy! Best day!";

/** Mochi's rating. Pull the mochi up if it was good, push it down if it wasn't. */
export function AnuimeSquishScale({
  label = "How was it?",
  value,
  defaultValue = 20,
  onValueChange,
  onSend,
  sendLabel = "Send it",
  thanks = "Thank you! I'll tell them exactly that.",
  disabled,
  className = "",
}: AnuimeSquishScaleProps) {
  const [mood, setMood] = useAnuimeValue(value, defaultValue, onValueChange);
  const [sent, setSent] = useState(false);
  const grab = useRef<{ y: number; mood: number } | null>(null);
  const pull = mood / 100;
  const set = (next: number) => {
    if (disabled) return;
    setSent(false);
    setMood(Math.round(Math.max(-100, Math.min(100, next))));
  };
  const keys = (event: KeyboardEvent) => {
    const next = {
      ArrowUp: mood + 10,
      ArrowRight: mood + 10,
      ArrowDown: mood - 10,
      ArrowLeft: mood - 10,
      Home: -100,
      End: 100,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    set(next);
  };
  const letGo = () => {
    grab.current = null;
  };
  return (
    <>
      <AnuimeSpecialStyle name="squish-scale" css={css} />
      <div
        {...anuimeOwn("mochi")}
        data-anuime-component="squish-scale"
        className={`anuime-part anuime-squish-scale ${className}`}
      >
        <span aria-hidden="true" className="anuime-squish-scale__ask">
          {label}
        </span>
        <div
          role="slider"
          tabIndex={disabled ? -1 : 0}
          aria-label={label}
          aria-orientation="vertical"
          aria-disabled={disabled || undefined}
          aria-valuemin={-100}
          aria-valuemax={100}
          aria-valuenow={mood}
          aria-valuetext={words(mood)}
          className="anuime-squish-scale__mochi"
          onKeyDown={keys}
          onPointerDown={(event: PointerEvent<HTMLDivElement>) => {
            event.currentTarget.setPointerCapture(event.pointerId);
            grab.current = { y: event.clientY, mood };
          }}
          onPointerMove={(event) => {
            if (grab.current) set(grab.current.mood + (grab.current.y - event.clientY) * 1.1);
          }}
          onPointerUp={letGo}
          onPointerCancel={letGo}
        >
          <svg aria-hidden="true" viewBox="-130 -190 260 210">
            <ellipse cy="6" rx={78 - pull * 22} ry="8" className="anuime-squish-scale__shade" />
            <g style={{ transform: `scale(${1 - pull * 0.26},${1 + pull * 0.52})` }}>
              <path
                className="anuime-squish-scale__body"
                d="M-84 0C-108 -8 -98 -112 0 -114C98 -112 108 -8 84 0C50 9 -50 9 -84 0Z"
              />
              <ellipse
                className="anuime-squish-scale__shine"
                cx="-36"
                cy="-88"
                rx="21"
                ry="9"
                transform="rotate(-24 -36 -88)"
              />
            </g>
            <g style={{ transform: `translateY(${-50 - pull * 34}px)` }}>
              {mood > 60 ? (
                <path className="anuime-squish-scale__line" d="M-38 0q8 -11 16 0M22 0q8 -11 16 0" />
              ) : mood < -55 ? (
                <path className="anuime-squish-scale__line" d="M-38 -4l14 6M38 -4l-14 6" />
              ) : (
                <>
                  <circle className="anuime-squish-scale__eye" cx="-30" r="5.5" />
                  <circle className="anuime-squish-scale__eye" cx="30" r="5.5" />
                </>
              )}
              <path
                className="anuime-squish-scale__line"
                d={`M-12 ${14 - pull * 3}Q0 ${14 + pull * 17} 12 ${14 - pull * 3}`}
              />
              <ellipse className="anuime-squish-scale__cheek" cx="-48" cy="12" rx="10" ry="6" />
              <ellipse className="anuime-squish-scale__cheek" cx="48" cy="12" rx="10" ry="6" />
            </g>
          </svg>
        </div>
        <p aria-live="polite" className="anuime-squish-scale__say">
          {sent ? thanks : words(mood)}
        </p>
        <span className="anuime-status">Pull up for good, push down for bad.</span>
        {onSend ? (
          <AnuimeButton
            character="mochi"
            disabled={disabled || sent}
            onClick={() => {
              setSent(true);
              onSend(mood);
            }}
          >
            {sendLabel}
          </AnuimeButton>
        ) : null}
      </div>
    </>
  );
}
