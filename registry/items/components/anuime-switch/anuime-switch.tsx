"use client";

import { useId, type HTMLAttributes } from "react";

import { AnuimeEye, AnuimeFormStyle, useAnuimeValue } from "@/lib/anuime-form-parts";
import { anuimePart } from "@/lib/anuime-parts";
import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";

type AnuimeSwitchOwnProps = {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  label: string;
  description?: string;
  checked?: boolean;
  defaultChecked?: boolean;
  disabled?: boolean;
  onCheckedChange?: (checked: boolean) => void;
  /** Added to the root element's classes. */
  className?: string;
};
export type AnuimeSwitchProps = AnuimeSwitchOwnProps &
  Omit<HTMLAttributes<HTMLElement>, keyof AnuimeSwitchOwnProps>;

const css = `
.anuime-switch{display:flex;width:100%;max-width:26rem;align-items:center;justify-content:space-between;gap:20px;color:var(--foreground)}
.anuime-switch__name{display:block;font-size:16px;font-weight:var(--part-weight);line-height:1.4}
.anuime-switch__about{display:block;margin-top:2px;color:var(--part-mute);font-size:15px;line-height:1.45}
.anuime-switch__track{position:relative;display:block;width:88px;height:44px;flex:none;overflow:hidden;border:0;padding:0;cursor:pointer}
.anuime-switch__track:disabled{opacity:.42;cursor:not-allowed}
.anuime-switch__knob{position:absolute;display:grid;place-items:center}
.anuime-switch__track[data-character="kira"]{border:1.5px solid transparent;border-radius:8px;background:linear-gradient(var(--part-well),var(--part-well)) padding-box,linear-gradient(170deg,var(--input),var(--input)) border-box}
.anuime-switch__track[data-character="kira"]::before{content:"";position:absolute;top:19px;left:6px;width:72px;height:3px;background:var(--accent);transform:scaleX(0);transform-origin:left;transition:transform .24s var(--part-ease)}
.anuime-switch__track[data-character="kira"] .anuime-switch__knob{top:3px;left:3px;width:35px;height:35px;border-radius:var(--part-round);background:var(--foreground);color:var(--background);transition:transform .24s var(--part-ease)}
.anuime-switch__track[data-character="kira"][aria-checked="true"]::before{transform:none}
.anuime-switch__track[data-character="kira"][aria-checked="true"] .anuime-switch__knob{transform:translateX(44px)}
.anuime-switch__track[data-character="kira"] circle{fill:var(--accent)}
.anuime-switch__track[data-character="mochi"]{border-radius:22px;background:color-mix(in oklab,var(--accent) 58%,var(--card));box-shadow:inset 0 0 0 1.5px var(--input),inset 0 3px 8px color-mix(in oklab,var(--foreground) 16%,transparent);transition:background-color .4s ease-out}
.anuime-switch__track[data-character="mochi"]::before{content:"";position:absolute;right:8px;bottom:-6px;width:30px;height:20px;border-radius:99px;background:color-mix(in oklab,white 78%,transparent);box-shadow:-16px 4px 0 -2px color-mix(in oklab,white 55%,transparent);transition:transform .5s var(--part-settle)}
.anuime-switch__track[data-character="mochi"]::after{content:"";position:absolute;top:10px;left:14px;width:3px;height:3px;border-radius:50%;background:color-mix(in oklab,white 96%,transparent);box-shadow:14px 8px 0 white,4px 18px 0 white,26px 1px 0 white;opacity:0;transition:opacity .4s ease-out}
.anuime-switch__track[data-character="mochi"] .anuime-switch__knob{z-index:1;top:4px;left:4px;width:36px;height:36px;overflow:hidden;border-radius:50%;background:radial-gradient(circle at 38% 32%,white,color-mix(in oklab,var(--accent) 60%,white) 75%);transition:transform .5s var(--part-settle)}
.anuime-switch__track[data-character="mochi"] .anuime-switch__knob::after{content:"";position:absolute;inset:0;border-radius:50%;background:var(--night);transform:translate(110%,-50%);transition:transform .5s var(--part-settle)}
.anuime-switch__track[data-character="mochi"]{--night:color-mix(in oklab,var(--anuime-secondary-accent,var(--secondary)) 48%,black)}
.anuime-switch__track[data-character="mochi"][aria-checked="true"]{background:var(--night)}
.anuime-switch__track[data-character="mochi"][aria-checked="true"]::before{transform:translateY(30px)}
.anuime-switch__track[data-character="mochi"][aria-checked="true"]::after{opacity:1}
.anuime-switch__track[data-character="mochi"][aria-checked="true"] .anuime-switch__knob{transform:translateX(44px)}
.anuime-switch__track[data-character="mochi"][aria-checked="true"] .anuime-switch__knob::after{transform:translate(32%,-16%)}
.anuime-switch__track[data-character="atlas"]{width:92px;border-radius:var(--part-r);background:var(--part-well);box-shadow:inset 0 0 0 1.5px var(--input);transition:background-color .2s linear}
.anuime-switch__track[data-character="atlas"]::before{content:"";position:absolute;inset:0 0 0 auto;width:24px;border-left:3px solid var(--input);background:var(--part-face)}
.anuime-switch__track[data-character="atlas"] .anuime-switch__knob{top:8px;left:5px;width:52px;height:28px;border-radius:0 4px 4px 0;background:var(--part-mute);transition:transform .28s var(--part-ease)}
.anuime-switch__track[data-character="atlas"] .anuime-switch__knob::after{content:"";position:absolute;top:8px;left:9px;width:12px;height:12px;border-radius:50%;background:var(--part-well)}
.anuime-switch__track[data-character="atlas"][aria-checked="true"]{background:var(--primary)}
.anuime-switch__track[data-character="atlas"][aria-checked="true"] .anuime-switch__knob{background:var(--primary-foreground);transform:translateX(30px)}
.anuime-switch__track[data-character="atlas"][aria-checked="true"] .anuime-switch__knob::after{background:var(--part-live);box-shadow:0 0 0 3px color-mix(in oklab,black 60%,transparent)}
`;

/** On or off, straight away. Kira's eye opens, Mochi's sun becomes a moon, Atlas's bolt slides home. */
export function AnuimeSwitch({
  character = anuimeCharacter("mochi"),
  recipe,
  label,
  description,
  checked,
  defaultChecked = false,
  disabled,
  onCheckedChange,
  className = "",
  ...props
}: AnuimeSwitchProps) {
  const id = useId();
  const [active, setActive] = useAnuimeValue(checked, defaultChecked, onCheckedChange);
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "switch");
  const system = resolved.structureSystem;
  return (
    <>
      <AnuimeFormStyle name="switch" css={css} />
      <div
        {...props}
        {...anuimePart(resolved)}
        data-anuime-component="switch"
        className={`anuime-part anuime-switch ${className}`}
      >
        <div>
          <span id={`${id}-label`} className="anuime-switch__name">
            {label}
          </span>
          {description ? (
            <span id={`${id}-description`} className="anuime-switch__about">
              {description}
            </span>
          ) : null}
        </div>
        <button
          type="button"
          role="switch"
          aria-checked={active}
          aria-labelledby={`${id}-label`}
          aria-describedby={description ? `${id}-description` : undefined}
          disabled={disabled}
          data-character={system}
          onClick={() => setActive(!active)}
          className="anuime-switch__track"
        >
          <span aria-hidden="true" className="anuime-switch__knob">
            {system === "kira" ? <AnuimeEye open={active} size={22} /> : null}
          </span>
        </button>
      </div>
    </>
  );
}
