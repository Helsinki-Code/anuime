"use client";

import { useId, useRef, type CSSProperties, type PointerEvent } from "react";

import { useAnuimeValue } from "@/lib/anuime-form-parts";
import { AnuimeSpecialStyle, anuimeOwn } from "@/lib/anuime-special-parts";

export type AnuimeGiveValue = { target: number; give: number };

export type AnuimeGiveProps = {
  /** What the number is, such as "Rent". */
  label: string;
  min: number;
  max: number;
  step?: number;
  /** Everything there is to choose from. Each one becomes a mark on the scale. */
  options?: number[];
  value?: AnuimeGiveValue;
  defaultValue?: AnuimeGiveValue;
  onValueChange?: (value: AnuimeGiveValue) => void;
  format?: (amount: number) => string;
  /** What one option is called, then several. */
  noun?: [one: string, many: string];
  className?: string;
};

const css = `
.anuime-give{display:grid;width:100%;max-width:560px;gap:14px;color:var(--foreground)}
.anuime-give__scale{position:relative;height:110px;overflow:hidden;background:var(--part-well);box-shadow:inset 0 0 0 1px var(--border);cursor:ew-resize;touch-action:pan-y}
.anuime-give__option{position:absolute;top:36px;left:var(--at);width:12px;height:38px;margin-left:-6px;background:var(--input);transition:background .15s linear}
.anuime-give[data-character="atlas"] .anuime-give__option{transition:background .15s linear,transform .24s var(--part-ease)}
.anuime-give__option[data-fits="true"]{background:var(--foreground);transform:scaleY(1.35)}
.anuime-give__reach{position:absolute;top:0;right:var(--right);bottom:0;left:var(--left);border:solid var(--ring);border-width:0 9px;background:color-mix(in oklab,var(--primary) 30%,transparent)}
.anuime-give__target{position:absolute;top:0;bottom:0;left:var(--at);width:3px;margin-left:-1.5px;background:var(--foreground)}
.anuime-give__sliders{display:grid;grid-template-columns:1fr 1fr;gap:20px}
.anuime-give__sliders label{display:block;font-size:16px;font-weight:600}
.anuime-give__range{display:block;width:100%;height:44px;margin:0;appearance:none;background:linear-gradient(to right,var(--ring) var(--done),var(--input) var(--done)) 0 50%/100% 8px no-repeat;cursor:pointer;touch-action:pan-y}
.anuime-give__range::-webkit-slider-thumb{width:22px;height:40px;border:0;border-radius:0;appearance:none;background:var(--foreground);clip-path:polygon(0 0,100% 0,100% 74%,50% 100%,0 74%)}
.anuime-give__range::-moz-range-thumb{width:22px;height:40px;border:0;border-radius:0;background:var(--foreground);clip-path:polygon(0 0,100% 0,100% 74%,50% 100%,0 74%)}
.anuime-give__say{margin:0;font-size:19px;font-weight:700;line-height:1.35}
`;

const plain = (amount: number) => amount.toLocaleString("en");

/** Atlas's range. Set a target, then say how far it can bend. */
export function AnuimeGive({
  label,
  min,
  max,
  step = 10,
  options = [],
  value,
  defaultValue,
  onValueChange,
  format = plain,
  noun = ["option", "options"],
  className = "",
}: AnuimeGiveProps) {
  const id = useId();
  const span = max - min;
  const most = span / 3;
  const [{ target, give }, setValue] = useAnuimeValue(
    value,
    defaultValue ?? { target: min + span / 3, give: span / 15 },
    onValueChange,
  );
  const scale = useRef<HTMLDivElement>(null);
  const held = useRef<"target" | "give" | null>(null);
  const low = target - give;
  const high = target + give;
  const within = (reach: number) =>
    options.filter((option) => option >= target - reach && option <= target + reach).length;
  const fits = within(give);
  let bend = 0;
  for (let more = step; more <= most && bend === 0; more += step) {
    if (within(give + more) >= fits + 2) bend = more;
  }
  const at = (amount: number) => Math.max(0, Math.min(100, ((amount - min) / span) * 100));
  const snap = (amount: number) => Math.round(amount / step) * step;
  const drag = (event: PointerEvent<HTMLDivElement>) => {
    const box = scale.current?.getBoundingClientRect();
    if (!box) return;
    const share = Math.max(0, Math.min(1, (event.clientX - box.left) / box.width));
    const amount = min + share * span;
    held.current ??=
      Math.min(Math.abs(amount - low), Math.abs(amount - high)) < Math.abs(amount - target)
        ? "give"
        : "target";
    setValue(
      held.current === "target"
        ? { target: snap(amount), give }
        : { target, give: Math.max(step, Math.min(most, snap(Math.abs(amount - target)))) },
    );
  };
  const letGo = () => {
    held.current = null;
  };
  const done = (share: number) =>
    ({ "--done": `calc(11px + (100% - 22px)*${share})` }) as CSSProperties;
  return (
    <>
      <AnuimeSpecialStyle name="give" css={css} />
      <div
        {...anuimeOwn("atlas")}
        role="group"
        aria-label={label}
        data-anuime-component="give"
        className={`anuime-part anuime-give ${className}`}
      >
        <div
          ref={scale}
          aria-hidden="true"
          className="anuime-give__scale"
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId);
            drag(event);
          }}
          onPointerMove={(event) => {
            if (event.currentTarget.hasPointerCapture(event.pointerId)) drag(event);
          }}
          onPointerUp={letGo}
          onPointerCancel={letGo}
        >
          {options.map((option, index) => (
            <span
              // Two options can cost the same, so the place is part of the key.
              key={`${option} ${index}`}
              data-fits={option >= low && option <= high}
              className="anuime-give__option"
              style={{ "--at": `${at(option)}%` } as CSSProperties}
            />
          ))}
          <span
            className="anuime-give__reach"
            style={{ "--left": `${at(low)}%`, "--right": `${100 - at(high)}%` } as CSSProperties}
          />
          <span
            className="anuime-give__target"
            style={{ "--at": `${at(target)}%` } as CSSProperties}
          />
        </div>
        <div className="anuime-give__sliders">
          <label htmlFor={`${id}-target`}>
            {label}
            <input
              id={`${id}-target`}
              type="range"
              min={min}
              max={max}
              step={step}
              value={target}
              aria-valuetext={format(target)}
              className="anuime-give__range"
              style={done((target - min) / span)}
              onChange={(event) => setValue({ target: Number(event.target.value), give })}
            />
          </label>
          <label htmlFor={`${id}-give`}>
            Give
            <input
              id={`${id}-give`}
              type="range"
              min={step}
              max={most}
              step={step}
              value={give}
              aria-valuetext={`${format(give)} either way`}
              className="anuime-give__range"
              style={done((give - step) / (most - step))}
              onChange={(event) => setValue({ target, give: Number(event.target.value) })}
            />
          </label>
        </div>
        <p aria-live="polite" className="anuime-give__say">
          {format(target)}, give or take {format(give)}.
          {options.length > 0
            ? ` ${fits} ${fits === 1 ? `${noun[0]} fits` : `${noun[1]} fit`}.`
            : ""}
        </p>
        {options.length > 0 ? (
          <span className="anuime-status">
            {bend > 0
              ? `Bend ${format(bend)} more and you'd see ${within(give + bend) - fits} others.`
              : "That's as many as there are nearby."}
          </span>
        ) : null}
      </div>
    </>
  );
}
