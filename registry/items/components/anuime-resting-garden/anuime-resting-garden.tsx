"use client";

import { AnuimeBloom, useAnuimeValue } from "@/lib/anuime-form-parts";
import { AnuimeSpecialStyle, anuimeOwn } from "@/lib/anuime-special-parts";

export type AnuimeRestingGardenHabit = {
  name: string;
  /** Whether it was done on each day, with today last. */
  days: boolean[];
};

export type AnuimeRestingGardenProps = {
  /** What the garden is, for screen readers. */
  label: string;
  habits?: AnuimeRestingGardenHabit[];
  defaultHabits?: AnuimeRestingGardenHabit[];
  onHabitsChange?: (habits: AnuimeRestingGardenHabit[]) => void;
  className?: string;
};

const css = `
.anuime-resting-garden{display:grid;width:100%;max-width:620px;gap:14px;color:var(--foreground)}
.anuime-resting-garden__name{font-size:16px;font-weight:700}
.anuime-resting-garden__bed{display:grid;grid-template-columns:repeat(auto-fill,minmax(40px,1fr));margin-top:4px;border-radius:22px;padding:4px 8px;background:var(--part-face);box-shadow:var(--part-soft)}
.anuime-resting-garden__day{display:grid;min-height:48px;align-items:end;justify-items:center;border:0;border-radius:14px;padding:0 0 7px;background:none;cursor:pointer}
.anuime-resting-garden__day>svg{max-width:100%;transition:transform .4s var(--part-ease);@starting-style{transform:scale(.6)}}
.anuime-resting-garden__day:hover>svg{transform:scale(1.12)}
.anuime-resting-garden__day[data-today="true"]{box-shadow:inset 0 0 0 2px var(--ring)}
.anuime-resting-garden__stem{fill:none;stroke:color-mix(in oklab,oklch(.7 .15 160) 70%,var(--foreground));stroke-width:3;stroke-linecap:round}
.anuime-resting-garden__bud{fill:color-mix(in oklab,var(--anuime-secondary-accent,var(--secondary)) 70%,white);stroke:var(--anuime-accent,var(--accent));stroke-width:1.5}
`;

const when = (ago: number) => (ago === 0 ? "today" : ago === 1 ? "yesterday" : `${ago} days ago`);

/** Mochi's habits. Days you did it bloom, and the days you missed are only asleep. */
export function AnuimeRestingGarden({
  label,
  habits,
  defaultHabits = [],
  onHabitsChange,
  className = "",
}: AnuimeRestingGardenProps) {
  const [beds, setBeds] = useAnuimeValue(habits, defaultHabits, onHabitsChange);
  const days = beds.flatMap((habit) => habit.days);
  const blooms = days.filter(Boolean).length;
  const water = (name: string, day: number) =>
    setBeds(
      beds.map((habit) =>
        habit.name === name
          ? { ...habit, days: habit.days.map((done, at) => (at === day ? !done : done)) }
          : habit,
      ),
    );
  return (
    <>
      <AnuimeSpecialStyle name="resting-garden" css={css} />
      <div
        {...anuimeOwn("mochi")}
        role="group"
        aria-label={label}
        data-anuime-component="resting-garden"
        className={`anuime-part anuime-resting-garden ${className}`}
      >
        {beds.map((habit) => (
          <div key={habit.name} role="group" aria-label={habit.name}>
            <span aria-hidden="true" className="anuime-resting-garden__name">
              {habit.name}
            </span>
            <div className="anuime-resting-garden__bed">
              {habit.days.map((done, day) => {
                const ago = habit.days.length - 1 - day;
                return (
                  <button
                    key={ago}
                    type="button"
                    aria-pressed={done}
                    aria-label={`${habit.name}, ${when(ago)}`}
                    data-today={ago === 0 || undefined}
                    className="anuime-resting-garden__day"
                    onClick={() => water(habit.name, day)}
                  >
                    {done ? (
                      <AnuimeBloom open size={34} />
                    ) : (
                      <svg aria-hidden="true" viewBox="0 0 30 34" width="22" height="26">
                        <path
                          className="anuime-resting-garden__stem"
                          d="M15 34C15 26 14 22 11 17"
                        />
                        <path
                          className="anuime-resting-garden__bud"
                          d="M11 18C4 16 3 9 7 5C13 7 15 12 11 18Z"
                        />
                      </svg>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}
        <p aria-live="polite" className="anuime-status">
          {blooms} {blooms === 1 ? "bloom" : "blooms"}.{" "}
          {days.length > blooms
            ? `The other ${days.length - blooms} are only sleeping.`
            : "The whole garden is awake!"}
        </p>
      </div>
    </>
  );
}
