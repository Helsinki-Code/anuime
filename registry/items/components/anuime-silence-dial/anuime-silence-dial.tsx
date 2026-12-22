"use client";

import { useRef, type KeyboardEvent, type PointerEvent } from "react";

import { useAnuimeValue } from "@/lib/anuime-form-parts";
import { AnuimeSpecialStyle, anuimeNames, anuimeOwn } from "@/lib/anuime-special-parts";

export type AnuimeSilenceDialCaller = {
  name: string;
  /** From 0 to 100. A caller gets through while the dial sits below this. */
  weight: number;
};

export type AnuimeSilenceDialProps = {
  callers: AnuimeSilenceDialCaller[];
  label?: string;
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  disabled?: boolean;
  className?: string;
};

const css = `
.anuime-silence-dial{display:grid;width:100%;max-width:520px;grid-template-columns:1.1fr 1fr;align-items:center;gap:12px 26px;color:var(--foreground)}
.anuime-silence-dial__dial{position:relative;width:100%;max-width:230px;aspect-ratio:1;justify-self:center;border-radius:var(--part-round);cursor:grab;touch-action:none}
.anuime-silence-dial__dial[aria-disabled="true"]{opacity:.45;cursor:not-allowed}
.anuime-silence-dial__dial>svg{display:block;width:100%}
.anuime-silence-dial__tick{stroke:var(--anuime-border-strong,var(--border));stroke-width:3}
.anuime-silence-dial__tick[data-on="true"]{stroke:var(--accent)}
.anuime-silence-dial__face{fill:var(--secondary);stroke:var(--input);stroke-width:1.5}
.anuime-silence-dial__point{stroke:var(--foreground);stroke-width:5}
.anuime-silence-dial__count{position:absolute;inset:0;display:grid;place-content:center;text-align:center;pointer-events:none}
.anuime-silence-dial__count>b{font-size:46px;font-weight:700;line-height:1}
.anuime-silence-dial__count>small{color:var(--part-mute);font-size:15px}
.anuime-silence-dial__callers{display:grid;margin:0;padding:0;list-style:none}
.anuime-silence-dial__caller{position:relative;width:max-content;max-width:100%;padding:6px 0;font-size:16px;font-weight:600;transition:color .2s ease-out}
.anuime-silence-dial[data-character="kira"] .anuime-silence-dial__caller::after{content:"";position:absolute;top:50%;right:-5px;left:-5px;height:2px;background:var(--accent);transform:scaleX(0);transform-origin:0 50%;transition:transform .24s ease-out}
.anuime-silence-dial__caller[data-quiet="true"]{color:var(--part-mute)}
.anuime-silence-dial[data-character="kira"] .anuime-silence-dial__caller[data-quiet="true"]::after{transform:scaleX(1)}
.anuime-silence-dial__say{grid-column:1/-1}
`;

const reach = 135;

/** Kira's quiet. Turn the dial up, and you see exactly who still gets through. */
export function AnuimeSilenceDial({
  callers,
  label = "Quiet",
  value,
  defaultValue = 55,
  onValueChange,
  disabled,
  className = "",
}: AnuimeSilenceDialProps) {
  const [quiet, setQuiet] = useAnuimeValue(value, defaultValue, onValueChange);
  const dial = useRef<HTMLDivElement>(null);
  const heard = callers.filter((caller) => caller.weight > quiet).map((caller) => caller.name);
  const say =
    heard.length === 0
      ? "Nobody gets through."
      : heard.length === callers.length
        ? "Everyone gets through."
        : `Still gets through: ${anuimeNames(heard)}.`;

  const set = (next: number) => {
    if (!disabled) setQuiet(Math.max(0, Math.min(100, Math.round(next))));
  };
  const turn = (event: PointerEvent<HTMLDivElement>) => {
    const box = dial.current?.getBoundingClientRect();
    if (!box) return;
    const x = event.clientX - box.left - box.width / 2;
    const y = event.clientY - box.top - box.height / 2;
    const angle = (Math.atan2(x, -y) * 180) / Math.PI;
    set(((Math.max(-reach, Math.min(reach, angle)) + reach) / (reach * 2)) * 100);
  };
  const keys = (event: KeyboardEvent) => {
    const next = {
      ArrowRight: quiet + 5,
      ArrowUp: quiet + 5,
      ArrowLeft: quiet - 5,
      ArrowDown: quiet - 5,
      Home: 0,
      End: 100,
    }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    set(next);
  };

  return (
    <>
      <AnuimeSpecialStyle name="silence-dial" css={css} />
      <div
        {...anuimeOwn("kira")}
        data-anuime-component="silence-dial"
        className={`anuime-part anuime-silence-dial ${className}`}
      >
        <div
          ref={dial}
          role="slider"
          tabIndex={disabled ? -1 : 0}
          aria-label={label}
          aria-disabled={disabled || undefined}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={quiet}
          aria-valuetext={say}
          className="anuime-silence-dial__dial"
          onKeyDown={keys}
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId);
            turn(event);
          }}
          onPointerMove={(event) => {
            if (event.currentTarget.hasPointerCapture(event.pointerId)) turn(event);
          }}
        >
          <svg aria-hidden="true" viewBox="-100 -100 200 200">
            {Array.from({ length: 41 }, (_, tick) => (
              <path
                key={tick}
                data-on={tick * 2.5 <= quiet}
                className="anuime-silence-dial__tick"
                d="M0 -92L5 -76"
                transform={`rotate(${-reach + tick * 6.75})`}
              />
            ))}
            <circle r="64" className="anuime-silence-dial__face" />
            <path
              className="anuime-silence-dial__point"
              d="M0 -58V-38"
              transform={`rotate(${-reach + quiet * 2.7})`}
            />
          </svg>
          <div aria-hidden="true" className="anuime-silence-dial__count">
            <b>{heard.length}</b>
            <small>of {callers.length}</small>
          </div>
        </div>
        <ul className="anuime-silence-dial__callers">
          {callers.map((caller) => (
            <li
              key={caller.name}
              data-quiet={caller.weight <= quiet}
              className="anuime-silence-dial__caller"
            >
              {caller.name}
              {caller.weight <= quiet ? <span className="anuime-unseen">, silenced</span> : null}
            </li>
          ))}
        </ul>
        <p aria-live="polite" className="anuime-status anuime-silence-dial__say">
          {say}
        </p>
      </div>
    </>
  );
}
