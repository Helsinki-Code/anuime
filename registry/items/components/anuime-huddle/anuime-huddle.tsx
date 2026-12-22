"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";

import { AnuimeButton } from "@/components/ui/anuime-button";
import { AnuimePearl, useAnuimeValue } from "@/lib/anuime-form-parts";
import { AnuimeSpecialStyle, anuimeNames, anuimeOwn } from "@/lib/anuime-special-parts";

export type AnuimeHuddlePerson = {
  name: string;
  /** Which section they are reading, counting from 0. */
  at: number;
};

export type AnuimeHuddleProps = {
  /** What everyone is reading, for screen readers. */
  label: string;
  sections: string[];
  /** Everyone else. Send new places as they move. */
  people: AnuimeHuddlePerson[];
  /** Your own section. */
  value?: number;
  defaultValue?: number;
  onValueChange?: (section: number) => void;
  /** Runs with whoever is beside you. Leave it out and there is no button. */
  onWave?: (names: string[]) => void;
  className?: string;
};

const css = `
.anuime-huddle{width:100%;max-width:560px;color:var(--foreground)}
.anuime-huddle__page{position:relative;display:grid;grid-auto-rows:78px;gap:8px}
.anuime-huddle__section{border:0;border-radius:26px;padding:13px 20px;background:var(--part-face);box-shadow:var(--part-soft);color:inherit;font:inherit;text-align:left;cursor:pointer;transition:background .25s ease-out}
.anuime-huddle__section[aria-current="true"]{background:var(--part-hover);color:var(--part-hover-ink)}
.anuime-huddle__section>b{display:block;max-width:56%;overflow:hidden;font-size:16px;font-weight:700;text-overflow:ellipsis;white-space:nowrap}
.anuime-huddle__text{display:block;width:44%;height:7px;margin-top:7px;border-radius:9px;background:color-mix(in oklab,var(--foreground) 16%,transparent)}
.anuime-huddle__text+.anuime-huddle__text{width:30%}
.anuime-huddle__friend{position:absolute;top:calc(var(--row)*86px + 39px);right:var(--in);display:grid;justify-items:center;gap:4px;translate:0 -50%;font-size:14px;font-weight:700;line-height:1;pointer-events:none;transition:top .75s var(--part-settle),right .6s var(--part-settle),transform .3s var(--part-ease)}
.anuime-huddle__friend[data-wave="true"]{transform:translateY(-10px)}
.anuime-huddle__foot{margin-top:10px}
`;

const tones = ["pink", "lavender", "cream"] as const;

/** Mochi's company. Friends gather beside whatever you are all reading. */
export function AnuimeHuddle({
  label,
  sections,
  people,
  value,
  defaultValue = 0,
  onValueChange,
  onWave,
  className = "",
}: AnuimeHuddleProps) {
  const [here, setHere] = useAnuimeValue(value, defaultValue, onValueChange);
  const [waving, setWaving] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const everyone = [...people, { name: "You", at: here }];
  const near = people.filter((person) => person.at === here).map((person) => person.name);
  return (
    <>
      <AnuimeSpecialStyle name="huddle" css={css} />
      <div
        {...anuimeOwn("mochi")}
        data-anuime-component="huddle"
        className={`anuime-part anuime-huddle ${className}`}
      >
        <div role="group" aria-label={label} className="anuime-huddle__page">
          {sections.map((section, index) => {
            const inside = people.filter((person) => person.at === index);
            return (
              <button
                key={section}
                type="button"
                aria-current={here === index || undefined}
                className="anuime-huddle__section"
                onClick={() => setHere(index)}
              >
                <b>{section}</b>
                <span className="anuime-unseen">
                  {inside.length > 0
                    ? `, with ${anuimeNames(inside.map((person) => person.name))}`
                    : ", nobody here"}
                </span>
                <span aria-hidden="true" className="anuime-huddle__text" />
                <span aria-hidden="true" className="anuime-huddle__text" />
              </button>
            );
          })}
          {everyone.map((person, index) => {
            const place = everyone.slice(0, index).filter((other) => other.at === person.at).length;
            return (
              <span
                key={person.name}
                aria-hidden="true"
                data-wave={waving && near.includes(person.name)}
                className="anuime-huddle__friend"
                style={{ "--row": person.at, "--in": `${16 + place * 44}px` } as CSSProperties}
              >
                <AnuimePearl size={42} tone={tones[index % 3]} />
                {person.name}
              </span>
            );
          })}
        </div>
        <div className="anuime-foot anuime-huddle__foot">
          <span aria-live="polite" className="anuime-status">
            {waving
              ? "They saw you wave!"
              : near.length > 0
                ? `${anuimeNames(near)} ${near.length > 1 ? "are" : "is"} here with you.`
                : "Press a section to go and sit there."}
          </span>
          {onWave ? (
            <AnuimeButton
              character="mochi"
              variant="secondary"
              disabled={near.length === 0}
              onClick={() => {
                onWave(near);
                setWaving(true);
                clearTimeout(timer.current);
                timer.current = setTimeout(() => setWaving(false), 1600);
              }}
            >
              Say hi
            </AnuimeButton>
          ) : null}
        </div>
      </div>
    </>
  );
}
