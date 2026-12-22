"use client";

import type { ButtonHTMLAttributes } from "react";

import { useAnuimeValue } from "@/lib/anuime-form-parts";
import { AnuimeSpecialStyle, anuimeOwn } from "@/lib/anuime-special-parts";

export type AnuimeFailsafeSwitchProps = Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  "onChange"
> & {
  /** What it keeps safe. */
  label: string;
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  size?: "small" | "large";
};

const css = `
.anuime-failsafe-switch{--w:176px;--h:64px;position:relative;display:block;width:var(--w);height:var(--h);flex:none;overflow:hidden;border:0;padding:0;background:var(--part-well);box-shadow:inset 0 0 0 1.5px var(--input);cursor:pointer}
.anuime-failsafe-switch[data-size="small"]{--w:92px;--h:44px}
.anuime-failsafe-switch:disabled{opacity:.5;cursor:not-allowed}
.anuime-failsafe-switch[data-character="atlas"]{transition:background-color .2s linear}
.anuime-failsafe-switch[aria-checked="true"]{background:var(--primary)}
.anuime-failsafe-switch__socket{position:absolute;inset:0 0 0 auto;width:26%;border-left:3px solid var(--input);background:var(--part-face)}
.anuime-failsafe-switch__bar{position:absolute;z-index:1;top:18%;bottom:18%;left:5px;width:58%;border-radius:0 4px 4px 0;background:var(--part-mute)}
.anuime-failsafe-switch[data-character="atlas"] .anuime-failsafe-switch__bar{transition:transform .28s var(--part-settle)}
.anuime-failsafe-switch__bar>i{position:absolute;top:24%;bottom:24%;left:14%;aspect-ratio:1;border-radius:var(--part-round);background:var(--part-well)}
.anuime-failsafe-switch[aria-checked="true"] .anuime-failsafe-switch__bar{background:var(--primary-foreground);transform:translateX(calc(var(--w)*.42 - 10px))}
.anuime-failsafe-switch[data-character="atlas"][aria-checked="true"] .anuime-failsafe-switch__bar>i{background:var(--part-live);box-shadow:0 0 0 3px color-mix(in oklab,black 60%,transparent)}
`;

/** Atlas's switch. A deadbolt slides across and seats in its socket. You can see that it holds. */
export function AnuimeFailsafeSwitch({
  label,
  checked,
  defaultChecked = false,
  onCheckedChange,
  size = "large",
  className = "",
  ...props
}: AnuimeFailsafeSwitchProps) {
  const [on, setOn] = useAnuimeValue(checked, defaultChecked, onCheckedChange);
  return (
    <>
      <AnuimeSpecialStyle name="failsafe-switch" css={css} />
      <button
        {...props}
        {...anuimeOwn("atlas")}
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={label}
        data-anuime-component="failsafe-switch"
        data-size={size}
        onClick={() => setOn(!on)}
        className={`anuime-part anuime-failsafe-switch ${className}`}
      >
        <span aria-hidden="true" className="anuime-failsafe-switch__socket" />
        <span aria-hidden="true" className="anuime-failsafe-switch__bar">
          <i />
        </span>
      </button>
    </>
  );
}
