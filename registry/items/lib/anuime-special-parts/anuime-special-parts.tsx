"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";

import { AnuimeFormStyle } from "@/lib/anuime-form-parts";
import { anuimePart } from "@/lib/anuime-parts";
import { createAnuimeRecipe, type AnuimeCharacter } from "@/lib/anuime-recipe";

const css = `
.anuime-static{background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='180' height='180'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='1.1' numOctaves='2'/%3E%3CfeColorMatrix values='0 0 0 0 .35 0 0 0 0 .34 0 0 0 0 .42 0 0 0 -2.6 1.75'/%3E%3C/filter%3E%3Crect width='180' height='180' filter='url(%23n)'/%3E%3C/svg%3E");background-size:180px}
.anuime-status{min-height:1.5em;color:var(--part-mute);font-size:15px;line-height:1.5}
.anuime-foot{display:flex;width:100%;min-height:46px;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:8px 16px}
.anuime-foot>.anuime-status{flex:1 1 200px}
.anuime-unseen{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.anuime-quiet{flex:none;min-height:44px;border:0;border-radius:var(--part-r);padding:0 14px;background:none;color:var(--part-ink);font:inherit;font-size:15px;font-weight:var(--part-weight);white-space:nowrap;cursor:pointer}
.anuime-quiet:hover:not(:disabled){text-decoration:underline;text-underline-offset:5px}
.anuime-quiet:disabled{opacity:.45;cursor:not-allowed}
.anuime-cut[data-character="kira"]{--k:.3057;position:relative;isolation:isolate}
.anuime-cut[data-character="kira"] .anuime-cut__half{--x:calc(var(--at) + var(--off));height:100%;transition:transform .34s var(--part-ease),clip-path .5s var(--part-ease)}
.anuime-cut[data-character="kira"] .anuime-cut__left{--off:calc(var(--slit)/-2);transform:translate(calc(var(--gap)*-.25),calc(var(--gap)*-.25));clip-path:polygon(-40px -40px,calc(var(--x) + (var(--h)/2 + 40px)*var(--k)) -40px,calc(var(--x) - (var(--h)/2 + 40px)*var(--k)) calc(100% + 40px),-40px calc(100% + 40px))}
.anuime-cut[data-character="kira"] .anuime-cut__right{--off:calc(var(--slit)/2);position:absolute;inset:0;transform:translate(calc(var(--gap)*.45),calc(var(--gap)*.85));clip-path:polygon(calc(var(--x) + (var(--h)/2 + 40px)*var(--k)) -40px,calc(100% + 40px) -40px,calc(100% + 40px) calc(100% + 40px),calc(var(--x) - (var(--h)/2 + 40px)*var(--k)) calc(100% + 40px))}
.anuime-cut[data-character="kira"] .anuime-cut__seam{position:absolute;top:0;bottom:0;left:var(--x);width:1px;margin-left:-.5px;background:var(--anuime-border-strong,var(--border));transform:skewX(-17deg);pointer-events:none;transition:left .5s var(--part-ease)}
.anuime-cut[data-character="kira"][data-lit="true"] .anuime-cut__seam{width:4px;margin-left:-2px;background:var(--accent)}
.anuime-lacquer[data-character="kira"]{border:1.5px solid transparent;border-radius:8px;background:var(--part-face) padding-box,var(--part-pipe) border-box}
`;

/** The drawn marks, the styles special components share, then the component's own, once a page. */
export function AnuimeSpecialStyle({ name, css: own }: { name: string; css: string }) {
  return (
    <>
      <AnuimeFormStyle name="special-parts" css={css} />
      <AnuimeFormStyle name={name} css={own} />
    </>
  );
}

const materials = {
  kira: anuimePart(createAnuimeRecipe("kira")),
  mochi: anuimePart(createAnuimeRecipe("mochi")),
  atlas: anuimePart(createAnuimeRecipe("atlas")),
};

/** The attributes for a component that belongs to one character. */
export function anuimeOwn(character: AnuimeCharacter) {
  return materials[character];
}

/** Joins names the way a sentence does: "one", "one and two", "one, two and three". */
export function anuimeNames(names: string[]) {
  return names.length < 2 ? names.join("") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}

const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

/**
 * Kira's cut: one surface drawn twice and clipped along a single 17 degree line. The right half is
 * a picture of the left one, so it is hidden from screen readers and can't be reached. Pass `right`
 * to show something else on that side.
 */
export function AnuimeCut({
  at = "50%",
  gap = 0,
  slit = "0px",
  lit = false,
  right,
  className = "",
  children,
}: {
  /** Where the line crosses, from the left. */
  at?: string;
  /** How far the halves have slipped, in pixels. */
  gap?: number;
  /** How wide the opening between the halves is. */
  slit?: string;
  /** Lights the line violet. */
  lit?: boolean;
  right?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useIsomorphicLayoutEffect(() => {
    const element = ref.current;
    if (!element) return undefined;
    const measure = () => element.style.setProperty("--h", `${element.offsetHeight}px`);
    measure();
    if (typeof ResizeObserver === "undefined") return undefined;
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  return (
    <div
      ref={ref}
      data-character="kira"
      data-lit={lit || undefined}
      className={`anuime-cut ${className}`}
      style={{ "--at": at, "--gap": `${gap}px`, "--slit": slit, "--h": "64px" } as CSSProperties}
    >
      <div className="anuime-cut__half anuime-cut__left">
        {children}
        <i className="anuime-cut__seam" />
      </div>
      <div className="anuime-cut__half anuime-cut__right" aria-hidden="true" inert>
        {right ?? children}
        <i className="anuime-cut__seam" />
      </div>
    </div>
  );
}

/** Runs a control through named phases, such as rest, cutting, done, then rest again. */
export function useAnuimePhases<Phase extends string>(rest: Phase) {
  const [phase, setPhase] = useState<Phase>(rest);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const stop = useCallback(() => {
    for (const timer of timers.current) clearTimeout(timer);
    timers.current = [];
  }, []);
  useEffect(() => stop, [stop]);
  /** Each step is a phase and the time, in milliseconds from now, when it begins. */
  const run = useCallback(
    (...steps: [phase: Phase, after: number, then?: () => void][]) => {
      stop();
      for (const [next, after, then] of steps) {
        if (after === 0) {
          setPhase(next);
          then?.();
        } else {
          timers.current.push(
            setTimeout(() => {
              setPhase(next);
              then?.();
            }, after),
          );
        }
      }
    },
    [stop],
  );
  return [phase, run] as const;
}

/** A line dragged across a surface. The surface takes the pointer, the handle takes the keys. */
export function useAnuimeSplit({
  value,
  defaultValue,
  min = 0,
  max = 100,
  step = 5,
  onValueChange,
}: {
  value?: number;
  defaultValue: number;
  min?: number;
  max?: number;
  step?: number;
  onValueChange?: (value: number) => void;
}) {
  const [kept, setKept] = useState(defaultValue);
  const box = useRef<HTMLDivElement>(null);
  const at = Math.max(min, Math.min(max, value ?? kept));
  const set = (next: number) => {
    const clamped = Math.max(min, Math.min(max, next));
    setKept(clamped);
    onValueChange?.(clamped);
  };
  const follow = (event: PointerEvent<HTMLElement>) => {
    const bounds = box.current?.getBoundingClientRect();
    if (bounds) set(((event.clientX - bounds.left) / bounds.width) * 100);
  };
  const jumps: Record<string, number> = {
    ArrowLeft: at - step,
    ArrowDown: at - step,
    ArrowRight: at + step,
    ArrowUp: at + step,
    Home: min,
    End: max,
  };
  return {
    at,
    surface: {
      ref: box,
      onPointerDown: (event: PointerEvent<HTMLDivElement>) => {
        event.currentTarget.setPointerCapture(event.pointerId);
        follow(event);
      },
      onPointerMove: (event: PointerEvent<HTMLDivElement>) => {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) follow(event);
      },
    },
    handle: {
      role: "slider",
      tabIndex: 0,
      "aria-valuemin": min,
      "aria-valuemax": max,
      "aria-valuenow": Math.round(at),
      onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
        const next = jumps[event.key];
        if (next === undefined) return;
        event.preventDefault();
        set(next);
      },
    } satisfies HTMLAttributes<HTMLElement>,
  };
}

/** A list put in order by dragging, or with the arrow keys. */
export function useAnuimeOrder({
  value,
  defaultValue,
  onValueChange,
  axis = "y",
}: {
  value?: string[];
  defaultValue: string[];
  onValueChange?: (value: string[]) => void;
  axis?: "x" | "y";
}) {
  const [kept, setKept] = useState(defaultValue);
  const items = value ?? kept;
  const order = useRef(items);
  const [held, setHeld] = useState<{ name: string; x: number; y: number } | null>(null);
  const release = useRef<(() => void) | null>(null);
  useEffect(() => {
    order.current = items;
  }, [items]);
  useEffect(() => () => release.current?.(), []);

  const shift = (name: string, by: number) => {
    const from = order.current.indexOf(name);
    const to = from + by;
    if (from < 0 || to < 0 || to >= order.current.length) return false;
    const next = [...order.current];
    next.splice(from, 1);
    next.splice(to, 0, name);
    order.current = next;
    setKept(next);
    onValueChange?.(next);
    return true;
  };

  const handle = (name: string) => ({
    onPointerDown: (event: PointerEvent<HTMLElement>) => {
      if (event.button !== 0) return;
      event.preventDefault();
      event.currentTarget.focus();
      const row = event.currentTarget.closest("li");
      const other = row?.nextElementSibling ?? row?.previousElementSibling;
      const a = row?.getBoundingClientRect();
      const b = other?.getBoundingClientRect();
      const pitch = a && b ? Math.abs(axis === "y" ? b.top - a.top : b.left - a.left) : 0;
      if (pitch === 0) return;
      let startX = event.clientX;
      let startY = event.clientY;
      setHeld({ name, x: 0, y: 0 });
      const move = (moved: globalThis.PointerEvent) => {
        const travelled = () => (axis === "y" ? moved.clientY - startY : moved.clientX - startX);
        while (Math.abs(travelled()) > pitch / 2 && shift(name, Math.sign(travelled()))) {
          if (axis === "y") startY += Math.sign(travelled()) * pitch;
          else startX += Math.sign(travelled()) * pitch;
        }
        const limit = pitch * 0.6;
        const near = (distance: number) => Math.max(-limit, Math.min(limit, distance));
        setHeld({
          name,
          x: axis === "x" ? near(moved.clientX - startX) : 0,
          y:
            axis === "y"
              ? near(moved.clientY - startY)
              : Math.max(-46, Math.min(6, moved.clientY - startY)),
        });
      };
      const end = () => {
        setHeld(null);
        release.current = null;
        window.removeEventListener("pointermove", move);
        window.removeEventListener("pointerup", end);
        window.removeEventListener("pointercancel", end);
      };
      release.current = end;
      window.addEventListener("pointermove", move);
      window.addEventListener("pointerup", end);
      window.addEventListener("pointercancel", end);
    },
    onKeyDown: (event: KeyboardEvent<HTMLElement>) => {
      const by = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[event.key];
      if (!by) return;
      event.preventDefault();
      const control = event.currentTarget;
      shift(name, by);
      requestAnimationFrame(() => control.focus());
    },
  });

  return { items, held, handle };
}
