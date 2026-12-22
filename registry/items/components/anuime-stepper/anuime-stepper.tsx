"use client";

import { type HTMLAttributes } from "react";

import { AnuimeButton } from "@/components/ui/anuime-button";
import { AnuimeBloom, AnuimeBolt, AnuimeFormStyle, useAnuimeValue } from "@/lib/anuime-form-parts";
import { AnuimeIcon, anuimePart } from "@/lib/anuime-parts";
import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";

type AnuimeStepperOwnProps = {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  /** The name of each step, in order. */
  steps: string[];
  /** How many steps are done, when your own code keeps count. */
  step?: number;
  defaultStep?: number;
  onStepChange?: (step: number) => void;
  /** Shows the Back and Next buttons. Turn it off to use your own. */
  controls?: boolean;
  nextLabel?: string;
  finishLabel?: string;
  /** Said once every step is done. */
  doneText?: string;
  /** Added to the root element's classes. */
  className?: string;
};
export type AnuimeStepperProps = AnuimeStepperOwnProps &
  Omit<HTMLAttributes<HTMLElement>, keyof AnuimeStepperOwnProps>;

const css = `
.anuime-steps{display:grid;width:100%;max-width:27rem;justify-items:center;gap:20px;color:var(--foreground)}
.anuime-steps__list{display:flex;width:100%;margin:0;padding:0;list-style:none}
.anuime-steps__step{position:relative;display:grid;flex:1;align-content:start;justify-items:center;gap:8px;color:var(--part-mute);font-size:15px;text-align:center;overflow-wrap:anywhere}
.anuime-steps__step[aria-current]{color:var(--foreground)}
.anuime-steps__dot{position:relative;z-index:1;display:grid;place-items:center}
.anuime-steps__step+.anuime-steps__step::before{content:"";position:absolute}
.anuime-steps__row{display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:12px}
.anuime-steps__said{margin:0;min-height:1.5em;color:var(--part-mute);font-size:15px}
.anuime-steps__dot[data-character="kira"]{width:38px;height:38px;border-radius:var(--part-round);box-shadow:inset 0 0 0 1.5px var(--input)}
.anuime-steps__step[data-character="kira"]+.anuime-steps__step::before{top:18px;right:calc(50% + 24px);left:calc(-50% + 24px);height:2px;background:var(--line,var(--input))}
.anuime-steps__step[data-character="kira"][data-past="true"]+.anuime-steps__step{--line:var(--accent)}
.anuime-steps__step[data-character="kira"][aria-current] .anuime-steps__dot{box-shadow:inset 0 0 0 2px var(--accent)}
.anuime-steps__step[data-character="kira"][data-past="true"] .anuime-steps__dot{background:var(--primary);box-shadow:none;color:var(--primary-foreground)}
.anuime-steps__dot[data-character="mochi"]{height:58px}
.anuime-steps__dot[data-character="mochi"] svg{transition:transform .45s var(--part-ease)}
.anuime-steps__step[data-character="mochi"][aria-current]{font-weight:700}
.anuime-steps__step[data-character="mochi"][aria-current] svg{transform:scale(1.25)}
.anuime-steps__step[data-character="mochi"][data-past="false"]:not([aria-current]) svg{opacity:.5}
.anuime-steps__step[data-character="mochi"]+.anuime-steps__step::before{top:27px;right:calc(50% + 27px);left:calc(-50% + 27px);border-top:4px dotted var(--input)}
.anuime-steps__step[data-character="mochi"][data-past="true"]+.anuime-steps__step::before{border-top-color:var(--anuime-accent,var(--accent))}
.anuime-steps__step[data-character="atlas"]{font-weight:600}
.anuime-steps__step[data-character="atlas"][data-past="true"]{color:var(--foreground)}
.anuime-steps__step[data-character="atlas"]+.anuime-steps__step::before{top:14px;right:calc(50% + 21px);left:calc(-50% + 21px);height:9px;background:var(--part-face)}
.anuime-steps__step[data-character="atlas"][data-past="true"]+.anuime-steps__step::before{background:var(--input)}
.anuime-steps__step[data-character="atlas"] svg{transition:transform .36s var(--part-ease)}
.anuime-steps__step[data-character="atlas"][data-past="true"] svg{transform:rotate(.5turn)}
.anuime-steps__step[data-character="atlas"][aria-current] svg path:first-child{stroke:var(--part-ink);stroke-width:2.4}
`;

const words = {
  kira: { next: "Next", finish: "Finish", done: "Clean." },
  mochi: { next: "Next", finish: "Finish!", done: "It bloomed!" },
  atlas: { next: "Next", finish: "Lock it", done: "It holds." },
} as const;

/** Where you are in a job with several steps. Kira fills a disc, Mochi opens a bloom, Atlas seats a bolt. */
export function AnuimeStepper({
  character = anuimeCharacter("kira"),
  recipe,
  steps,
  step,
  defaultStep = 0,
  onStepChange,
  controls = true,
  nextLabel,
  finishLabel,
  doneText,
  className = "",
  ...props
}: AnuimeStepperProps) {
  const [at, setAt] = useAnuimeValue(step, defaultStep, onStepChange);
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "stepper");
  const system = resolved.structureSystem;
  const say = words[system];
  const done = at >= steps.length;
  const last = at === steps.length - 1;
  return (
    <>
      <AnuimeFormStyle name="stepper" css={css} />
      <div
        role="group"
        {...props}
        {...anuimePart(resolved)}
        aria-label={props["aria-label"] ?? "Progress"}
        data-anuime-component="stepper"
        className={`anuime-part anuime-steps ${className}`}
      >
        <ol className="anuime-steps__list">
          {steps.map((name, index) => {
            const past = index < at;
            return (
              <li
                key={name}
                aria-current={index === at ? "step" : undefined}
                data-past={past}
                data-character={system}
                className="anuime-steps__step"
              >
                <span aria-hidden="true" data-character={system} className="anuime-steps__dot">
                  {system === "kira" ? past ? <AnuimeIcon name="check" /> : index + 1 : null}
                  {system === "mochi" ? <AnuimeBloom open={past} size={44} /> : null}
                  {system === "atlas" ? <AnuimeBolt seated={past} size={36} /> : null}
                </span>
                {name}
                {past ? <span className="sr-only">, done</span> : null}
              </li>
            );
          })}
        </ol>
        {controls ? (
          <div className="anuime-steps__row">
            <AnuimeButton
              character={character}
              recipe={recipe}
              variant="ghost"
              disabled={at === 0}
              onClick={() => setAt(at - 1)}
            >
              Back
            </AnuimeButton>
            <AnuimeButton
              character={character}
              recipe={recipe}
              variant="primary"
              disabled={done}
              onClick={() => setAt(at + 1)}
            >
              {last || done ? (finishLabel ?? say.finish) : (nextLabel ?? say.next)}
            </AnuimeButton>
          </div>
        ) : null}
        <p aria-live="polite" className="anuime-steps__said">
          {done ? (doneText ?? say.done) : `Step ${at + 1} of ${steps.length}`}
        </p>
      </div>
    </>
  );
}
