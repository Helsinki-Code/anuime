"use client";

import type { ButtonHTMLAttributes } from "react";

import { useAnuimeValue } from "@/lib/anuime-form-parts";
import { AnuimeSpecialStyle, anuimeOwn } from "@/lib/anuime-special-parts";

export type AnuimeMoonToggleProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onChange"> & {
  /** What it turns on, such as "Night mode". */
  label: string;
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  size?: "small" | "large";
};

const css = `
.anuime-moon-toggle{--h:92px;--w:190px;position:relative;display:block;width:var(--w);height:var(--h);flex:none;overflow:hidden;border:0;border-radius:99px;padding:0;cursor:pointer}
.anuime-moon-toggle[data-size="small"]{--h:44px;--w:88px}
.anuime-moon-toggle:disabled{opacity:.5;cursor:not-allowed}
.anuime-moon-toggle[data-character="mochi"]{--night:color-mix(in oklab,var(--anuime-secondary-accent,var(--secondary)) 48%,black);background:color-mix(in oklab,var(--accent) 58%,var(--card));box-shadow:inset 0 0 0 1.5px var(--input),inset 0 4px 10px color-mix(in oklab,var(--foreground) 18%,transparent);transition:background-color .4s ease-out}
.anuime-moon-toggle[data-character="mochi"]::before{content:"";position:absolute;right:calc(var(--h)*.16);bottom:calc(var(--h)*-.12);width:calc(var(--h)*.62);height:calc(var(--h)*.42);border-radius:99px;background:color-mix(in oklab,white 78%,transparent);box-shadow:calc(var(--h)*-.34) calc(var(--h)*.08) 0 calc(var(--h)*-.05) color-mix(in oklab,white 55%,transparent);transition:transform .5s var(--part-settle)}
.anuime-moon-toggle[data-character="mochi"][aria-checked="true"]{background:var(--night)}
.anuime-moon-toggle[data-character="mochi"][aria-checked="true"]::before{transform:translateY(130%)}
.anuime-moon-toggle[data-character="mochi"] .anuime-moon-toggle__stars{position:absolute;top:26%;left:16%;width:4px;height:4px;border-radius:50%;background:color-mix(in oklab,white 96%,transparent);box-shadow:calc(var(--h)*.3) calc(var(--h)*.2) 0 white,calc(var(--h)*.08) calc(var(--h)*.4) 0 white,calc(var(--h)*.56) calc(var(--h)*.02) 0 white,calc(var(--h)*.6) calc(var(--h)*.44) 0 white;opacity:0;transition:opacity .4s ease-out}
.anuime-moon-toggle[aria-checked="true"] .anuime-moon-toggle__stars{opacity:1}
.anuime-moon-toggle[data-character="mochi"] .anuime-moon-toggle__orb{position:absolute;top:calc(var(--h)*.09);left:calc(var(--h)*.09);width:calc(var(--h)*.82);height:calc(var(--h)*.82);overflow:hidden;border-radius:50%;background:radial-gradient(circle at 38% 32%,white,color-mix(in oklab,var(--accent) 60%,white) 75%);transition:transform .55s var(--part-settle)}
.anuime-moon-toggle[data-character="mochi"] .anuime-moon-toggle__orb::after{content:"";position:absolute;inset:0;border-radius:50%;background:var(--night);transform:translate(110%,-50%);transition:transform .55s var(--part-settle)}
.anuime-moon-toggle[aria-checked="true"] .anuime-moon-toggle__orb{transform:translateX(calc(var(--w) - var(--h)))}
.anuime-moon-toggle[aria-checked="true"] .anuime-moon-toggle__orb::after{transform:translate(32%,-16%)}
`;

/** Mochi's switch. The sun rolls over, the clouds sink, and it is a moon by the time it stops. */
export function AnuimeMoonToggle({
  label,
  checked,
  defaultChecked = false,
  onCheckedChange,
  size = "large",
  className = "",
  ...props
}: AnuimeMoonToggleProps) {
  const [on, setOn] = useAnuimeValue(checked, defaultChecked, onCheckedChange);
  return (
    <>
      <AnuimeSpecialStyle name="moon-toggle" css={css} />
      <button
        {...props}
        {...anuimeOwn("mochi")}
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={label}
        data-anuime-component="moon-toggle"
        data-size={size}
        onClick={() => setOn(!on)}
        className={`anuime-part anuime-moon-toggle ${className}`}
      >
        <span aria-hidden="true" className="anuime-moon-toggle__stars" />
        <span aria-hidden="true" className="anuime-moon-toggle__orb" />
      </button>
    </>
  );
}
