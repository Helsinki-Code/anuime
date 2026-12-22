"use client";

import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from "react";

import { AnuimeButton } from "@/components/ui/anuime-button";
import { AnuimeSpecialStyle, anuimeOwn } from "@/lib/anuime-special-parts";

export type AnuimeOneBreathItem = { id: string; title: string; note?: ReactNode };

export type AnuimeOneBreathProps = {
  /** What the list holds, for screen readers. */
  label: string;
  items: AnuimeOneBreathItem[];
  /** Runs once the breath is over. Until then nothing has been deleted. */
  onDelete?: (id: string) => void;
  /** Leave it out and there is no way back after the breath. */
  onRestore?: (ids: string[]) => void;
  /** How long a deleted row hangs, in milliseconds. */
  breath?: number;
  className?: string;
};

const css = `
.anuime-one-breath{width:100%;max-width:620px;color:var(--foreground)}
.anuime-one-breath__rows{margin:0;padding:0;list-style:none}
.anuime-one-breath__row{display:grid;grid-template-rows:1fr;transition:grid-template-rows .24s ease-out .1s}
.anuime-one-breath__row[data-state="gone"]{grid-template-rows:0fr;visibility:hidden;transition:grid-template-rows .24s ease-out .1s,visibility 0s .34s}
.anuime-one-breath__row>div{overflow:hidden}
.anuime-one-breath__rest{display:flex;height:74px;align-items:center;justify-content:space-between;gap:16px;border-bottom:1px solid var(--border)}
.anuime-one-breath__words{display:grid;min-width:0;gap:2px;line-height:1.3}
.anuime-one-breath__words>b{overflow:hidden;font-size:16px;font-weight:600;text-overflow:ellipsis;white-space:nowrap}
.anuime-one-breath__words>small{overflow:hidden;color:var(--part-mute);font-size:14px;text-overflow:ellipsis;white-space:nowrap}
.anuime-one-breath__held{position:relative;display:block;width:100%;height:74px;border:0;padding:0;background:none;color:inherit;font:inherit;text-align:left;cursor:pointer}
.anuime-part .anuime-one-breath__held:focus-visible{outline-offset:-3px}
.anuime-one-breath__half{position:absolute;inset:7px 0;display:flex;align-items:center;padding:0 18px;background:var(--secondary)}
.anuime-one-breath__half[data-side="left"]{clip-path:polygon(0 0,calc(46% + 9px) 0,calc(46% - 9px) 100%,0 100%);transform:translate(-8px,-3px)}
.anuime-one-breath__half[data-side="right"]{clip-path:polygon(calc(46% + 9px) 0,100% 0,100% 100%,calc(46% - 9px) 100%);transform:translate(8px,5px)}
.anuime-one-breath__stop{position:absolute;top:50%;right:14px;translate:0 -50%;border-radius:5px;padding:8px 18px;background:var(--primary);color:var(--primary-foreground);font-size:15px;font-weight:600}
.anuime-one-breath[data-character="kira"] .anuime-one-breath__air{position:absolute;bottom:0;left:0;width:100%;height:3px;background:var(--accent);transform-origin:0 50%;animation:anuime-one-breath var(--breath) cubic-bezier(.2,.8,.2,1) forwards}
@keyframes anuime-one-breath{to{transform:scaleX(0)}}
`;

/** Kira's undo. A deleted row hangs cut in two for one breath, and one press closes it again. */
export function AnuimeOneBreath({
  label,
  items,
  onDelete,
  onRestore,
  breath = 4000,
  className = "",
}: AnuimeOneBreathProps) {
  const [held, setHeld] = useState<string[]>([]);
  const [gone, setGone] = useState<string[]>([]);
  const [said, setSaid] = useState(`${breath / 1000} seconds. That is one breath.`);
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  const focusOn = useRef<string | null>(null);
  const list = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const running = timers.current;
    return () => {
      for (const timer of running.values()) clearTimeout(timer);
    };
  }, []);
  useEffect(() => {
    if (!focusOn.current) return;
    const row = list.current?.querySelector<HTMLElement>(
      `[data-row="${CSS.escape(focusOn.current)}"] button`,
    );
    focusOn.current = null;
    row?.focus();
  });

  const finish = (item: AnuimeOneBreathItem) => {
    const row = list.current?.querySelector(`[data-row="${CSS.escape(item.id)}"]`);
    if (row?.contains(document.activeElement)) {
      const left = items.filter((other) => other.id !== item.id && !gone.includes(other.id));
      focusOn.current = left[0]?.id ?? null;
    }
    timers.current.delete(item.id);
    setHeld((now) => now.filter((id) => id !== item.id));
    setGone((now) => [...now, item.id]);
    setSaid(`${item.title} is gone.`);
    onDelete?.(item.id);
  };
  const cut = (item: AnuimeOneBreathItem) => {
    focusOn.current = item.id;
    setHeld((now) => [...now, item.id]);
    setSaid("Held. You can still stop it.");
    timers.current.set(
      item.id,
      setTimeout(() => finish(item), breath),
    );
  };
  const stay = (item: AnuimeOneBreathItem) => {
    clearTimeout(timers.current.get(item.id));
    timers.current.delete(item.id);
    focusOn.current = item.id;
    setHeld((now) => now.filter((id) => id !== item.id));
    setSaid(`${item.title} stays.`);
  };

  return (
    <>
      <AnuimeSpecialStyle name="one-breath" css={css} />
      <div
        {...anuimeOwn("kira")}
        data-anuime-component="one-breath"
        className={`anuime-part anuime-one-breath ${className}`}
        style={{ "--breath": `${breath}ms` } as CSSProperties}
      >
        <ul ref={list} aria-label={label} className="anuime-one-breath__rows">
          {items.map((item) => {
            const state = gone.includes(item.id)
              ? "gone"
              : held.includes(item.id)
                ? "held"
                : "rest";
            const words = (
              <span className="anuime-one-breath__words">
                <b>{item.title}</b>
                {item.note ? <small>{item.note}</small> : null}
              </span>
            );
            return (
              <li
                key={item.id}
                data-row={item.id}
                data-state={state}
                className="anuime-one-breath__row"
              >
                <div>
                  {state === "held" ? (
                    <button
                      type="button"
                      aria-label={`Stop. Keep ${item.title}`}
                      className="anuime-one-breath__held"
                      onClick={() => stay(item)}
                    >
                      <span data-side="left" className="anuime-one-breath__half">
                        {words}
                      </span>
                      <span
                        data-side="right"
                        aria-hidden="true"
                        className="anuime-one-breath__half"
                      >
                        {words}
                      </span>
                      <span className="anuime-one-breath__air" />
                      <span className="anuime-one-breath__stop">Stop</span>
                    </button>
                  ) : (
                    <div className="anuime-one-breath__rest">
                      {words}
                      <AnuimeButton
                        character="kira"
                        variant="secondary"
                        disabled={state === "gone"}
                        aria-label={`Delete ${item.title}`}
                        onClick={() => cut(item)}
                      >
                        Delete
                      </AnuimeButton>
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
        <div className="anuime-foot">
          <span aria-live="polite" className="anuime-status">
            {said}
          </span>
          {onRestore && gone.length > 0 ? (
            <button
              type="button"
              className="anuime-quiet"
              onClick={() => {
                onRestore(gone);
                setGone([]);
                setSaid("Back where they were.");
              }}
            >
              Bring them back
            </button>
          ) : null}
        </div>
      </div>
    </>
  );
}
