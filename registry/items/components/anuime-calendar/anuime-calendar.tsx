"use client";

import {
  useEffect,
  useId,
  useRef,
  useState,
  useSyncExternalStore,
  type KeyboardEvent,
} from "react";

import { AnuimeFormStyle, AnuimeMoon, useAnuimeValue } from "@/lib/anuime-form-parts";
import { AnuimeIcon, anuimePart } from "@/lib/anuime-parts";
import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";

export type AnuimeCalendarProps = {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  label?: string;
  mode?: "single" | "range";
  /** Dates are written year-month-day: "2026-03-14". */
  value?: string;
  defaultValue?: string;
  /** The last day of the range, in range mode. */
  endValue?: string;
  defaultEndValue?: string;
  /** Called with the chosen day. In range mode the end is "" until it is picked. */
  onValueChange?: (value: string, endValue: string) => void;
  /** The first and last days that can be chosen. */
  min?: string;
  max?: string;
  name?: string;
  endName?: string;
  /** A language tag for month and day names. */
  locale?: string;
  /** 0 starts the week on Sunday, 1 on Monday. */
  weekStartsOn?: 0 | 1;
  /** Move the keyboard to the chosen day when the calendar appears. */
  focusOnOpen?: boolean;
  /** Draw it without its own panel, for use inside another one. */
  bare?: boolean;
  disabled?: boolean;
  className?: string;
};

const css = `
.anuime-calendar{width:100%;min-width:0;max-width:22rem;margin:0;border:0;padding:12px;color:var(--foreground);font-size:15px}
.anuime-calendar:disabled{opacity:.5}
.anuime-calendar[data-character="kira"]{border:1.5px solid transparent;border-radius:8px;background:var(--part-face) padding-box,var(--part-pipe) border-box}
.anuime-calendar[data-character="mochi"]{max-width:24rem;border-radius:30px;padding:20px 18px 18px;background:var(--part-face);box-shadow:var(--part-soft)}
.anuime-calendar[data-character="atlas"]{max-width:24rem;padding:16px;background:var(--card);box-shadow:inset 0 0 0 1px var(--border)}
.anuime-calendar[data-bare="true"]{max-width:none;border:0;padding:6px;background:none;box-shadow:none}
.anuime-calendar__legend{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
.anuime-calendar__sky{display:flex;align-items:center;gap:16px;margin-bottom:8px;border-bottom:2px dotted var(--border);padding:0 6px 14px;line-height:1.3}
.anuime-calendar__day-name{display:block;font-size:20px;font-weight:700}
.anuime-calendar__phase{color:var(--part-mute)}
.anuime-calendar__head{display:flex;align-items:center;justify-content:space-between;gap:12px}
.anuime-calendar__month{font-size:16px;font-weight:650}
.anuime-calendar__month[data-character="atlas"]{font-family:var(--anuime-heading-font,inherit);font-size:24px;font-weight:700}
.anuime-calendar__turn{display:grid;width:44px;height:44px;place-items:center;border:0;border-radius:var(--part-r);padding:0;background:none;color:inherit;cursor:pointer}
.anuime-calendar__turn:hover:not(:disabled){background:var(--part-hover);color:var(--part-hover-ink)}
.anuime-calendar__turn:disabled{opacity:.35;cursor:not-allowed}
.anuime-calendar__grid{width:100%;border-spacing:0;table-layout:fixed;text-align:center}
.anuime-calendar__grid[data-character="atlas"]{border-spacing:3px}
.anuime-calendar__grid[data-ready="false"]{visibility:hidden}
.anuime-calendar__grid th{padding:8px 0;color:var(--part-mute);font-size:13px;font-weight:500}
.anuime-calendar__grid td{padding:0}
.anuime-calendar__day{position:relative;isolation:isolate;display:grid;width:100%;height:42px;place-items:center;border:0;padding:0;background:none;color:inherit;font:inherit;cursor:pointer}
.anuime-calendar__day:disabled{opacity:.35;cursor:not-allowed}
.anuime-part .anuime-calendar__day:focus-visible{outline-offset:-1px}
.anuime-calendar__day[data-character="kira"]::before{content:"";position:absolute;z-index:-1;inset:5px 8px;border-radius:3px;transform:skewX(-17deg)}
.anuime-calendar__day[data-character="kira"]:hover:not(:disabled)::before{background:var(--border)}
.anuime-calendar__day[data-character="kira"][data-between="true"]::before{inset-inline:0;background:color-mix(in oklab,var(--accent) 20%,transparent)}
.anuime-calendar__day[data-character="kira"][data-end="true"]::before,.anuime-calendar__day[data-character="kira"][data-end="true"]:hover::before{background:var(--primary)}
.anuime-calendar__day[data-character="kira"][data-end="true"]{color:var(--primary-foreground)}
.anuime-calendar__day[data-character="kira"][data-today="true"]:not([data-end="true"]){color:var(--part-ink);font-weight:650}
.anuime-calendar__day[data-character="mochi"]{width:42px;margin:1px auto;border-radius:50%}
.anuime-calendar__day[data-character="mochi"]:hover:not(:disabled){background:var(--part-hover)}
.anuime-calendar__day[data-character="mochi"][data-today="true"]{box-shadow:inset 0 0 0 2px var(--input)}
.anuime-calendar__day[data-character="mochi"][data-between="true"]{background:var(--part-hover)}
.anuime-calendar__day[data-character="mochi"][data-end="true"]{width:42px;height:42px;border-radius:50%;background:radial-gradient(circle at 38% 32%,white,var(--accent) 62%);color:var(--accent-foreground);font-weight:700}
.anuime-calendar__day[data-character="atlas"]{background:var(--muted);font-weight:600}
.anuime-calendar__day[data-character="atlas"]:hover:not(:disabled){background:var(--anuime-subtle-hover,var(--muted))}
.anuime-calendar__day[data-character="atlas"][data-today="true"]{box-shadow:inset 0 -3px var(--ring)}
.anuime-calendar__day[data-character="atlas"][data-between="true"]{background:color-mix(in oklab,var(--primary) 26%,var(--muted))}
.anuime-calendar__day[data-character="atlas"][data-end="true"],.anuime-calendar__day[data-character="atlas"][data-end="true"]:hover{background:var(--primary);color:var(--primary-foreground)}
.anuime-calendar__span{min-height:1.5em;margin:10px 0 0;padding-inline:4px;color:var(--part-mute)}
`;

const dayLength = 86_400_000;
/** Days are handled as "2026-03-14" in UTC, so no time zone or clock change can move them. */
const toTime = (day: string) => Date.parse(`${day}T00:00:00Z`);
const toDay = (time: number) => new Date(time).toISOString().slice(0, 10);
const addDays = (day: string, count: number) => toDay(toTime(day) + count * dayLength);

/** The same date in another month, or that month's last day if it is shorter. */
function addMonths(day: string, count: number) {
  const [year, month, date] = day.split("-").map(Number);
  const last = new Date(Date.UTC(year, month + count, 0)).getUTCDate();
  return toDay(Date.UTC(year, month - 1 + count, Math.min(date, last)));
}

function today() {
  const now = new Date();
  return toDay(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
}
const never = () => () => {};

const phases = [
  "New moon",
  "Waxing crescent",
  "First quarter",
  "Waxing gibbous",
  "Full moon",
  "Waning gibbous",
  "Last quarter",
  "Waning crescent",
];

/** How far through its month the moon is at noon that day, counted from the new moon of 6 January 2000. */
export function moonPhase(day: string) {
  const cycles = (toTime(day) + dayLength / 2 - 947_182_440_000) / dayLength / 29.530588853;
  return cycles - Math.floor(cycles);
}

/**
 * A month of days. The arrow keys move by day and week, Page Up and Down by month, and Home and End
 * to the ends of the week.
 */
export function AnuimeCalendar({
  character = anuimeCharacter("kira"),
  recipe,
  label = "Choose a date",
  mode = "single",
  value,
  defaultValue = "",
  endValue,
  defaultEndValue = "",
  onValueChange,
  min = "",
  max = "9999-12-31",
  name,
  endName = "endDate",
  locale = "en",
  weekStartsOn = 1,
  focusOnOpen,
  bare,
  disabled,
  className = "",
}: AnuimeCalendarProps) {
  const id = useId();
  const gridRef = useRef<HTMLTableElement>(null);
  const [start, setStart] = useAnuimeValue(value, defaultValue);
  const [end, setEnd] = useAnuimeValue(endValue, defaultEndValue);
  // The day the arrow keys are on. It also decides which month is showing.
  const [cursor, setCursor] = useState("");
  const moveKeyboard = useRef(Boolean(focusOnOpen));
  // The server cannot know the visitor's date, so the page fills it in once it is running.
  const now = useSyncExternalStore(never, today, () => "");
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "calendar");
  const system = resolved.structureSystem;
  const inside = (day: string) => {
    if (day < min) return min;
    return day > max ? max : day;
  };
  const known = cursor || start || now;
  const at = known ? inside(known) : "2026-01-01";
  const month = at.slice(0, 7);
  const first = `${month}-01`;
  const days = new Date(toTime(addMonths(first, 1)) - dayLength).getUTCDate();
  const lead = (new Date(toTime(first)).getUTCDay() - weekStartsOn + 7) % 7;
  const cells = Array.from({ length: Math.ceil((lead + days) / 7) * 7 }, (_, index) =>
    index < lead || index >= lead + days ? "" : addDays(first, index - lead),
  );
  const weeks = Array.from({ length: cells.length / 7 }, (_, week) =>
    cells.slice(week * 7, week * 7 + 7),
  );
  const write = (day: string, options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" }).format(toTime(day));

  useEffect(() => {
    if (!moveKeyboard.current || !known) return;
    moveKeyboard.current = false;
    gridRef.current?.querySelector<HTMLElement>("button[tabindex='0']")?.focus();
  }, [at, known]);

  function pick(day: string) {
    setCursor(day);
    const finishes = mode === "range" && start && !end && day >= start;
    if (finishes) setEnd(day);
    else {
      setStart(day);
      setEnd("");
    }
    onValueChange?.(finishes ? start : day, finishes ? day : "");
  }

  function keys(event: KeyboardEvent) {
    const column = (new Date(toTime(at)).getUTCDay() - weekStartsOn + 7) % 7;
    const moves: Record<string, () => string> = {
      ArrowLeft: () => addDays(at, -1),
      ArrowRight: () => addDays(at, 1),
      ArrowUp: () => addDays(at, -7),
      ArrowDown: () => addDays(at, 7),
      Home: () => addDays(at, -column),
      End: () => addDays(at, 6 - column),
      PageUp: () => addMonths(at, event.shiftKey ? -12 : -1),
      PageDown: () => addMonths(at, event.shiftKey ? 12 : 1),
    };
    const next = moves[event.key]?.();
    if (!next) return;
    event.preventDefault();
    moveKeyboard.current = inside(next) !== at;
    setCursor(inside(next));
  }

  const turn = (step: 1 | -1) => (
    <button
      type="button"
      aria-label={step === 1 ? "Next month" : "Previous month"}
      disabled={step === 1 ? addMonths(first, 1) > max : first <= min}
      className="anuime-calendar__turn"
      onClick={() => setCursor(inside(addMonths(at, step)))}
    >
      <AnuimeIcon name={step === 1 ? "right" : "left"} />
    </button>
  );

  const phase = moonPhase(start || at);
  const length = start && end ? Math.round((toTime(end) - toTime(start)) / dayLength) + 1 : 0;
  const short = (day: string) => write(day, { day: "numeric", month: "short" });
  return (
    <>
      <AnuimeFormStyle name="calendar" css={css} />
      <fieldset
        disabled={disabled}
        {...anuimePart(resolved)}
        data-anuime-component="calendar"
        data-bare={bare || undefined}
        className={`anuime-part anuime-calendar ${className}`}
      >
        <legend className="anuime-calendar__legend">{label}</legend>
        {system === "mochi" && known ? (
          <div className="anuime-calendar__sky">
            <AnuimeMoon phase={phase} size={56} />
            <span>
              <span className="anuime-calendar__day-name">
                {write(start || at, { day: "numeric", month: "long" })}
              </span>
              <span className="anuime-calendar__phase">{phases[Math.round(phase * 8) % 8]}</span>
            </span>
          </div>
        ) : null}
        <div className="anuime-calendar__head">
          {turn(-1)}
          <span
            id={`${id}-month`}
            aria-live="polite"
            className="anuime-calendar__month"
            data-character={system}
          >
            {known ? write(first, { month: "long", year: "numeric" }) : null}
          </span>
          {turn(1)}
        </div>
        <table
          ref={gridRef}
          role="grid"
          aria-labelledby={`${id}-month`}
          data-character={system}
          data-ready={Boolean(known)}
          className="anuime-calendar__grid"
          onKeyDown={keys}
        >
          <thead>
            <tr>
              {Array.from({ length: 7 }, (_, index) => {
                // 4 January 1970 was a Sunday.
                const day = toDay((3 + weekStartsOn + index) * dayLength);
                return (
                  <th key={day} scope="col" abbr={write(day, { weekday: "long" })}>
                    {write(day, { weekday: "short" }).slice(0, 2)}
                  </th>
                );
              })}
            </tr>
          </thead>
          <tbody>
            {weeks.map((week, row) => (
              <tr key={`${month}-${row}`}>
                {week.map((day, column) => {
                  if (!day) return <td key={column} />;
                  const chosen = day === start || day === end;
                  const between = Boolean(end) && day > start && day < end;
                  return (
                    <td key={day} aria-selected={chosen || between}>
                      <button
                        type="button"
                        tabIndex={day === at ? 0 : -1}
                        disabled={day < min || day > max}
                        aria-label={write(day, {
                          weekday: "long",
                          day: "numeric",
                          month: "long",
                          year: "numeric",
                        })}
                        aria-current={day === now ? "date" : undefined}
                        data-character={system}
                        data-today={day === now || undefined}
                        data-end={chosen || undefined}
                        data-between={between || undefined}
                        className="anuime-calendar__day"
                        onClick={() => pick(day)}
                      >
                        {Number(day.slice(8))}
                      </button>
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        {mode === "range" ? (
          <p className="anuime-calendar__span" aria-live="polite">
            {length
              ? `${short(start)} to ${short(end)}. ${length} ${length === 1 ? "day" : "days"}.`
              : null}
            {start && !end ? `From ${short(start)}. Now pick the end.` : null}
            {start ? null : "Pick the first day."}
          </p>
        ) : null}
        {name ? <input type="hidden" name={name} value={start} /> : null}
        {name && mode === "range" ? <input type="hidden" name={endName} value={end} /> : null}
      </fieldset>
    </>
  );
}

export const AnuimeDatePicker = AnuimeCalendar;
