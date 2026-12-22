"use client";

import type { CSSProperties, ReactNode } from "react";

import { useAnuimeValue } from "@/lib/anuime-form-parts";
import { AnuimeSpecialStyle, anuimeOwn } from "@/lib/anuime-special-parts";

export type AnuimeSheatheProps = {
  /** What stays when everything else has gone dark. */
  children: ReactNode;
  /** Bars, menus and notes around the work. They fade first. */
  top?: ReactNode;
  side?: ReactNode;
  /** The rest of the page, before and after what you are working on. */
  before?: ReactNode;
  after?: ReactNode;
  label?: string;
  /** From 0, everything showing, to 100, only the work. */
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  className?: string;
};

const css = `
.anuime-sheathe{width:100%;max-width:560px;color:var(--foreground)}
.anuime-sheathe__page{display:grid;min-height:270px;grid-template:auto 1fr/auto 1fr;overflow:hidden;border-radius:8px;background:color-mix(in oklab,var(--card),black calc(var(--dark)*42%))}
.anuime-sheathe__top{grid-column:1/-1;opacity:var(--around);background:var(--secondary)}
.anuime-sheathe__side{grid-column:1;opacity:var(--around);background:color-mix(in oklab,var(--secondary) 60%,transparent)}
.anuime-sheathe__work{display:grid;grid-column:2;align-content:center;gap:10px;padding:18px 22px;font-size:15px;line-height:1.6}
.anuime-sheathe__rest{opacity:var(--around)}
.anuime-sheathe__now{color:color-mix(in oklab,var(--foreground),white calc(var(--dark)*70%));font-size:calc(15px + var(--dark)*4px);font-weight:600;line-height:1.45}
.anuime-sheathe__blade{position:relative;height:52px;margin-top:18px;overflow:hidden;border-radius:5px}
.anuime-sheathe__blade:focus-within{outline:2px solid var(--ring);outline-offset:3px}
.anuime-sheathe__sword{position:absolute;inset:0;transform:translateX(calc(var(--dark)*(50% - 104px)))}
.anuime-sheathe__hilt{position:absolute;top:17px;left:0;width:92px;height:18px;border-radius:3px;background:repeating-linear-gradient(17deg,var(--input) 0 4px,var(--foreground) 4px 7px)}
.anuime-sheathe__guard{position:absolute;top:5px;left:90px;width:11px;height:42px;border-radius:3px;background:var(--foreground)}
.anuime-sheathe[data-character="kira"] .anuime-sheathe__guard::after{content:"";position:absolute;top:15px;left:3px;width:5px;height:12px;background:var(--accent)}
.anuime-sheathe__edge{position:absolute;top:21px;left:101px;width:calc(50% - 118px);height:10px;background:linear-gradient(170deg,var(--card),var(--input));box-shadow:inset 0 0 0 1px var(--input);clip-path:polygon(0 0,100% 0,calc(100% - 10px) 100%,0 100%)}
.anuime-sheathe__saya{position:absolute;top:15px;right:0;left:50%;height:22px;border:1.5px solid var(--input);border-radius:3px 8px 8px 3px;background:var(--secondary)}
.anuime-sheathe__range{position:absolute;inset:0;width:100%;height:100%;margin:0;opacity:0;cursor:grab;touch-action:pan-y}
`;

/** Kira's focus. Slide the blade home, and everything but the work goes dark. */
export function AnuimeSheathe({
  children,
  top,
  side,
  before,
  after,
  label = "Sheathe the page",
  value,
  defaultValue = 0,
  onValueChange,
  className = "",
}: AnuimeSheatheProps) {
  const [home, setHome] = useAnuimeValue(value, defaultValue, onValueChange);
  const dark = home / 100;
  const hidden = home > 74;
  const around = { "aria-hidden": hidden || undefined, inert: hidden };
  return (
    <>
      <AnuimeSpecialStyle name="sheathe" css={css} />
      <div
        {...anuimeOwn("kira")}
        data-anuime-component="sheathe"
        className={`anuime-part anuime-sheathe ${className}`}
        style={
          { "--dark": dark, "--around": Math.max(0, 1 - dark * 1.35).toFixed(3) } as CSSProperties
        }
      >
        <div className="anuime-sheathe__page">
          {top ? (
            <div {...around} className="anuime-sheathe__top">
              {top}
            </div>
          ) : null}
          {side ? (
            <div {...around} className="anuime-sheathe__side">
              {side}
            </div>
          ) : null}
          <div className="anuime-sheathe__work">
            {before ? (
              <div {...around} className="anuime-sheathe__rest">
                {before}
              </div>
            ) : null}
            <div className="anuime-sheathe__now">{children}</div>
            {after ? (
              <div {...around} className="anuime-sheathe__rest">
                {after}
              </div>
            ) : null}
          </div>
        </div>
        <div className="anuime-sheathe__blade">
          <div aria-hidden="true" className="anuime-sheathe__sword">
            <span className="anuime-sheathe__hilt" />
            <span className="anuime-sheathe__guard" />
            <span className="anuime-sheathe__edge" />
          </div>
          <span aria-hidden="true" className="anuime-sheathe__saya" />
          <input
            type="range"
            min={0}
            max={100}
            value={home}
            aria-label={label}
            aria-valuetext={hidden ? "Only the work is showing" : `${home}% dark`}
            className="anuime-sheathe__range"
            onChange={(event) => setHome(Number(event.target.value))}
          />
        </div>
        <p aria-live="polite" className="anuime-status">
          {home < 3 ? "Slide the blade home." : hidden ? "One thing on screen." : "Going quiet."}
        </p>
      </div>
    </>
  );
}
