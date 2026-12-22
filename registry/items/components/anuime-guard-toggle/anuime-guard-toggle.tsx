"use client";

import type { ButtonHTMLAttributes } from "react";

import { AnuimeEye, useAnuimeValue } from "@/lib/anuime-form-parts";
import { AnuimeSpecialStyle, anuimeOwn } from "@/lib/anuime-special-parts";

export type AnuimeGuardToggleProps = Omit<ButtonHTMLAttributes<HTMLButtonElement>, "onChange"> & {
  /** What is being guarded. */
  label: string;
  checked?: boolean;
  defaultChecked?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  size?: "small" | "large";
};

const css = `
.anuime-guard-toggle{--s:84px;--w:min(268px,100%);position:relative;display:block;width:var(--w);height:var(--s);flex:none;border:0;padding:0;cursor:pointer}
.anuime-guard-toggle[data-size="small"]{--s:44px;--w:104px}
.anuime-guard-toggle:disabled{opacity:.45;cursor:not-allowed}
.anuime-guard-toggle[data-character="kira"]{border:2px solid transparent;border-radius:8px;background:linear-gradient(var(--part-well),var(--part-well)) padding-box,linear-gradient(170deg,var(--input),var(--input)) border-box}
.anuime-guard-toggle__cord{position:absolute;top:50%;right:calc(var(--s)*.5);left:4px;height:max(4px,calc(var(--s)*.075));overflow:hidden;translate:0 -50%;clip-path:inset(0 100% 0 0);transition:clip-path .42s var(--part-ease)}
.anuime-guard-toggle[data-character="kira"] .anuime-guard-toggle__cord{background:repeating-linear-gradient(165deg,var(--accent) 0 3px,var(--primary) 3px 5px,var(--part-ink) 5px 6px)}
.anuime-guard-toggle[aria-checked="true"] .anuime-guard-toggle__cord{clip-path:inset(0)}
.anuime-guard-toggle__run{position:absolute;inset:2px calc(var(--s) - 6px) 2px 2px;transition:transform .42s var(--part-ease)}
.anuime-guard-toggle[aria-checked="true"] .anuime-guard-toggle__run{transform:translateX(100%)}
.anuime-guard-toggle__knob{position:absolute;top:0;left:0;display:grid;width:calc(var(--s) - 8px);height:100%;place-items:center;border-radius:var(--part-round);background:var(--foreground);color:var(--background);box-shadow:0 3px 9px color-mix(in oklab,black 40%,transparent)}
.anuime-guard-toggle[data-character="kira"] .anuime-guard-toggle__knob circle{fill:var(--accent)}
`;

/** Kira's switch. The cord of her sword draws across and the crest of the Order opens its eye. */
export function AnuimeGuardToggle({
  label,
  checked,
  defaultChecked = false,
  onCheckedChange,
  size = "large",
  className = "",
  ...props
}: AnuimeGuardToggleProps) {
  const [on, setOn] = useAnuimeValue(checked, defaultChecked, onCheckedChange);
  return (
    <>
      <AnuimeSpecialStyle name="guard-toggle" css={css} />
      <button
        {...props}
        {...anuimeOwn("kira")}
        type="button"
        role="switch"
        aria-checked={on}
        aria-label={label}
        data-anuime-component="guard-toggle"
        data-size={size}
        onClick={() => setOn(!on)}
        className={`anuime-part anuime-guard-toggle ${className}`}
      >
        <span aria-hidden="true" className="anuime-guard-toggle__cord" />
        <span aria-hidden="true" className="anuime-guard-toggle__run">
          <span className="anuime-guard-toggle__knob">
            <AnuimeEye open={on} size={size === "small" ? 22 : 46} />
          </span>
        </span>
      </button>
    </>
  );
}
