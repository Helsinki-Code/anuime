"use client";

import type { CSSProperties } from "react";

import { AnuimePearl } from "@/lib/anuime-form-parts";
import { AnuimeSpecialStyle, anuimeOwn, useAnuimeSplit } from "@/lib/anuime-special-parts";

export type AnuimeRememberSliderProps = {
  /** The picture being remembered. */
  image?: string;
  /** Describes the picture. */
  imageAlt: string;
  /** What moving the pearl does, for screen readers. */
  label?: string;
  /** How much is remembered, from 0 to 100. */
  value?: number;
  defaultValue?: number;
  onValueChange?: (value: number) => void;
  className?: string;
};

const css = `
.anuime-remember-slider{position:relative;width:100%;max-width:860px;aspect-ratio:16/7;overflow:hidden;border-radius:30px;cursor:ew-resize;touch-action:pan-y;user-select:none}
.anuime-remember-slider__picture{position:absolute;inset:0;width:100%;height:100%;object-fit:cover}
.anuime-remember-slider__lost{filter:grayscale(1) contrast(.72) brightness(1.08)}
.anuime-remember-slider__dust{position:absolute;inset:0;mask:linear-gradient(90deg,transparent calc(var(--at) - 4%),black calc(var(--at) + 34%))}
.anuime-remember-slider__kept{clip-path:inset(0 calc(100% - var(--at)) 0 0 round 0 60px 60px 0)}
.anuime-remember-slider[data-character="mochi"] .anuime-remember-slider__grab{position:absolute;top:50%;left:clamp(28px,var(--at),calc(100% - 28px));margin:-25px;border-radius:50%;cursor:grab;line-height:0;transition:scale .3s var(--part-ease)}
.anuime-remember-slider:active .anuime-remember-slider__grab{scale:1.18}
@media (max-width:640px){.anuime-remember-slider{aspect-ratio:16/10}}
`;

/** Mochi's before and after. Everything past the pearl has faded, and rolling it on brings it back. */
export function AnuimeRememberSlider({
  image = "https://anuime.com/characters/scenes/mochi-day.webp",
  imageAlt,
  label = "Remember more",
  value,
  defaultValue = 56,
  onValueChange,
  className = "",
}: AnuimeRememberSliderProps) {
  const { at, surface, handle } = useAnuimeSplit({ value, defaultValue, onValueChange });
  return (
    <>
      <AnuimeSpecialStyle name="remember-slider" css={css} />
      <div
        {...surface}
        {...anuimeOwn("mochi")}
        data-anuime-component="remember-slider"
        className={`anuime-part anuime-remember-slider ${className}`}
        style={{ "--at": `${at}%` } as CSSProperties}
      >
        <img
          src={image}
          alt={imageAlt}
          draggable={false}
          className="anuime-remember-slider__picture anuime-remember-slider__lost"
        />
        <div aria-hidden="true" className="anuime-static anuime-remember-slider__dust" />
        <img
          src={image}
          alt=""
          draggable={false}
          className="anuime-remember-slider__picture anuime-remember-slider__kept"
        />
        <span {...handle} aria-label={label} className="anuime-remember-slider__grab">
          <AnuimePearl size={50} />
        </span>
      </div>
    </>
  );
}
