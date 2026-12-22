"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type RefObject,
  type SVGAttributes,
} from "react";

import type { AnuimeRecipeV2 } from "@/lib/anuime-recipe";

/**
 * The materials each character is built from, as variables. Colours all come from the installed
 * theme. `data-character` picks the material, `data-shape` the corners, `data-motion` the speed, so
 * a mixed recipe can take Atlas's plates with Mochi's corners.
 */
const partsCss = `
.anuime-part{--part-line:var(--border);--part-mute:var(--muted-foreground);--part-well:var(--anuime-canvas,var(--muted));--part-ink:var(--anuime-accent-foreground,var(--foreground));--part-bad:var(--destructive);--part-ok:color-mix(in oklab,oklch(.7 .15 160) 58%,var(--foreground));--part-warn:color-mix(in oklab,oklch(.76 .15 70) 58%,var(--foreground));font-variant-numeric:tabular-nums}
.anuime-part[data-character="kira"]{--part-face:linear-gradient(165deg,var(--popover),var(--card));--part-pipe:linear-gradient(170deg,var(--anuime-secondary-accent,var(--border)),var(--anuime-border-strong,var(--border)));--part-sheet:var(--popover);--part-edge:0 0 0 1px var(--anuime-border-strong,var(--border));--part-lift:0 18px 40px color-mix(in oklab,black 38%,transparent);--part-hover:color-mix(in oklab,var(--accent) 18%,transparent);--part-hover-ink:var(--foreground);--part-weight:550}
.anuime-part[data-character="mochi"]{--part-face:var(--popover);--part-pink:linear-gradient(color-mix(in oklab,var(--accent) 62%,white),var(--accent) 55%,color-mix(in oklab,var(--accent) 82%,var(--anuime-accent,var(--accent))));--part-lavender:linear-gradient(color-mix(in oklab,var(--anuime-secondary-accent,var(--secondary)) 62%,white),var(--anuime-secondary-accent,var(--secondary)) 55%,color-mix(in oklab,var(--anuime-secondary-accent,var(--secondary)) 86%,black));--part-puff:0 7px 16px color-mix(in oklab,var(--anuime-accent,var(--accent)) 22%,transparent),inset 0 2px 0 color-mix(in oklab,white 55%,transparent),inset 0 -3px 6px color-mix(in oklab,var(--anuime-accent,var(--accent)) 22%,transparent);--part-soft:0 6px 16px color-mix(in oklab,black 12%,transparent),inset 0 1px 0 color-mix(in oklab,white 32%,transparent),inset 0 0 0 1px var(--border);--part-sheet:var(--popover);--part-edge:0 0 0 1px var(--border);--part-lift:0 18px 44px color-mix(in oklab,black 24%,transparent);--part-hover:var(--anuime-subtle-hover,var(--secondary));--part-hover-ink:var(--foreground);--part-well:color-mix(in oklab,var(--foreground) 9%,var(--card));--part-weight:700}
.anuime-part[data-character="atlas"]{--part-face:var(--secondary);--part-live:var(--anuime-secondary-accent,var(--accent));--part-on-live:color-mix(in oklab,var(--part-live) 16%,black);--part-sheet:var(--anuime-canvas,var(--popover));--part-edge:0 0 0 1px var(--border);--part-lift:0 14px 30px color-mix(in oklab,black 38%,transparent);--part-hover:var(--primary);--part-hover-ink:var(--primary-foreground);--part-weight:600}
.anuime-part[data-shape="kira"]{--part-r:7px;--part-r-row:5px;--part-r-sheet:8px;--part-round:50%;--part-notch:0px}
.anuime-part[data-shape="mochi"]{--part-r:99px;--part-r-row:22px;--part-r-sheet:28px;--part-round:50%;--part-notch:0px}
.anuime-part[data-shape="atlas"]{--part-r:0px;--part-r-row:0px;--part-r-sheet:0px;--part-round:0px;--part-notch:8px}
.anuime-part[data-motion="kira"]{--part-ease:cubic-bezier(.2,.8,.2,1);--part-settle:cubic-bezier(.2,.8,.2,1);--part-time:.3s;--part-quick:.12s ease-out}
.anuime-part[data-motion="mochi"]{--part-ease:cubic-bezier(.34,1.7,.5,1);--part-settle:cubic-bezier(.3,1.25,.5,1);--part-time:.32s;--part-quick:.25s ease-out}
.anuime-part[data-motion="atlas"]{--part-ease:cubic-bezier(.2,1.45,.5,1);--part-settle:cubic-bezier(.2,1.45,.5,1);--part-time:.32s;--part-quick:.15s linear}
.anuime-part[data-motion="still"]{--part-ease:linear;--part-settle:linear;--part-time:0s;--part-quick:0s linear}
.anuime-part[data-density="compact"]{--part-h:36px;--part-x:14px;--part-text:14px}
.anuime-part[data-density="comfortable"]{--part-h:44px;--part-x:20px;--part-text:15px}
.anuime-part[data-density="spacious"]{--part-h:52px;--part-x:26px;--part-text:16px}
.anuime-part[data-character="mochi"][data-density="comfortable"]{--part-h:50px;--part-x:24px}
.anuime-part[data-character="mochi"][data-density="spacious"]{--part-h:56px}
.anuime-part[data-character="atlas"][data-density="comfortable"]{--part-h:46px;--part-x:24px}
.anuime-part[data-shape]{--part-clip:polygon(0 0,calc(100% - var(--part-notch)) 0,100% var(--part-notch),100% 100%,0 100%)}
.anuime-part :is(button,input,textarea,select,a):focus-visible,.anuime-part:focus-visible{outline:2px solid var(--ring);outline-offset:3px}
.anuime-panel{border-radius:var(--part-r-sheet);color:var(--foreground)}
.anuime-panel[data-character="kira"]{border:1.5px solid transparent;background:var(--part-face) padding-box,var(--part-pipe) border-box}
.anuime-panel[data-character="mochi"]{background:var(--part-face);box-shadow:var(--part-soft)}
.anuime-panel[data-character="atlas"]{background:var(--part-face)}
.anuime-part-icon{width:20px;height:20px;flex:none;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
[data-character="mochi"] .anuime-part-icon{stroke-width:2}
[data-character="atlas"] .anuime-part-icon{stroke-width:2;stroke-linecap:square;stroke-linejoin:miter}
.anuime-part-wait{display:inline-block;flex:none;clip-path:circle();width:var(--wait,20px);height:var(--wait,20px)}
.anuime-part-wait[data-wait="kira"]{background:conic-gradient(currentColor 0 28%,color-mix(in oklab,currentColor 28%,transparent) 28% 94%,transparent 94%);mask:radial-gradient(closest-side,transparent 76%,black 80%);animation:anuime-part-turn .9s cubic-bezier(.6,.1,.3,.9) infinite}
.anuime-part-wait[data-wait="mochi"]{background:radial-gradient(circle at 50% 12%,currentColor 0 3px,transparent 3.6px),radial-gradient(circle at 88% 50%,color-mix(in oklab,currentColor 72%,transparent) 0 3px,transparent 3.6px),radial-gradient(circle at 50% 88%,color-mix(in oklab,currentColor 48%,transparent) 0 3px,transparent 3.6px),radial-gradient(circle at 12% 50%,color-mix(in oklab,currentColor 26%,transparent) 0 3px,transparent 3.6px);animation:anuime-part-turn 2.6s ease-in-out infinite}
.anuime-part-wait[data-wait="atlas"]{background:conic-gradient(currentColor 0 25%,color-mix(in oklab,currentColor 32%,transparent) 0);mask:radial-gradient(closest-side,transparent 48%,black 52%),repeating-conic-gradient(black 0 22deg,transparent 22deg 30deg);mask-composite:intersect;animation:anuime-part-turn 1.5s steps(12) infinite}
.anuime-sign{--tone:var(--part-ink);display:inline-grid;flex:none;place-items:center;color:var(--tone)}
.anuime-sign[data-tone="success"]{--tone:var(--part-ok)}
.anuime-sign[data-tone="warning"]{--tone:var(--part-warn)}
.anuime-sign[data-tone="error"]{--tone:var(--part-bad)}
.anuime-sign[data-sign="kira"]{width:4px;height:24px;background:currentColor;transform:skewX(-17deg)}
.anuime-sign[data-sign="mochi"]{width:40px;height:40px;border-radius:50%;background:radial-gradient(circle at 38% 32%,white,color-mix(in oklab,var(--tone) 34%,white) 70%);box-shadow:0 0 0 3px var(--tone);color:color-mix(in oklab,var(--tone) 20%,black)}
.anuime-sign[data-sign="atlas"]{width:36px;height:34px;clip-path:polygon(25% 0,75% 0,100% 50%,75% 100%,25% 100%,0 50%);background:var(--tone);color:var(--card)}
@keyframes anuime-part-turn{to{rotate:1turn}}
@media (prefers-reduced-motion: reduce){.anuime-part,.anuime-part *,.anuime-part *::before,.anuime-part *::after,.anuime-part::before,.anuime-part::after{transition:none!important;animation:none!important}}
`;

const layers = "@layer theme,base,components,utilities;";

/**
 * A component's styles, written once per page however many copies it holds. They sit in the
 * components layer, so any utility class you pass in `className` still wins.
 */
export function AnuimeStyle({ name, css }: { name: string; css: string }) {
  return (
    <>
      <style
        href="anuime-part"
        precedence="anuime"
      >{`${layers}@layer components{${partsCss}}`}</style>
      <style
        href={`anuime-${name}`}
        precedence="anuime"
      >{`${layers}@layer components{${css}}`}</style>
    </>
  );
}

/** The attributes that tell the shared styles which character's material, corners and speed to use. */
export function anuimePart(recipe: AnuimeRecipeV2) {
  return {
    "data-character": recipe.structureSystem,
    "data-shape": recipe.shapeSystem,
    "data-motion": recipe.motionLevel === "still" ? "still" : recipe.motionSystem,
    "data-density": recipe.density,
  } as const;
}

const iconPaths = {
  edit: "M4 20h4L19 9l-4-4L4 16zM13 7l4 4",
  copy: "M9 9h11v11H9zM5 15H4V4h11v1",
  bell: "M6 16V11a6 6 0 0 1 12 0v5l2 2H4zM10 21h4",
  trash: "M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13",
  down: "m6 9 6 6 6-6",
  up: "m6 15 6-6 6 6",
  left: "m15 6-6 6 6 6",
  right: "m9 6 6 6-6 6",
  check: "m5 12 5 5 9-10",
  close: "M6 6l12 12M18 6 6 18",
  plus: "M12 5v14M5 12h14",
  minus: "M5 12h14",
  search: "M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM16 16l5 5",
  more: "M5 12h.01M12 12h.01M19 12h.01",
  alert: "M12 4 2.5 20h19zM12 10v4M12 17h.01",
  info: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 11v5M12 8h.01",
  calendar: "M4 6h16v14H4zM4 10h16M8 3v5M16 3v5",
  upload: "M12 16V4M7 9l5-5 5 5M4 16v4h16v-4",
  menu: "M4 7h16M4 12h16M4 17h16",
  home: "M4 11 12 4l8 7v9h-5v-6H9v6H4z",
  user: "M12 4a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM4 21a8 8 0 0 1 16 0",
  settings: "M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4",
} as const;

export type AnuimeIconName = keyof typeof iconPaths;

/** A line icon. It is decoration: name the control it sits in. */
export function AnuimeIcon({
  name,
  className = "",
  ...props
}: { name: AnuimeIconName } & SVGAttributes<SVGSVGElement>) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className={`anuime-part-icon ${className}`}
      {...props}
    >
      <path d={iconPaths[name]} />
    </svg>
  );
}

/** The small waiting mark: Kira's ring, Mochi's pearls, Atlas's ratchet. */
export function AnuimeWait({
  character,
  size = 20,
}: {
  character: AnuimeRecipeV2["structureSystem"];
  size?: number;
}) {
  return (
    <span
      aria-hidden="true"
      className="anuime-part-wait"
      data-wait={character}
      style={{ "--wait": `${size}px` } as CSSProperties}
    />
  );
}

export type AnuimeTone = "info" | "success" | "warning" | "error";

const toneIcons = { info: "info", success: "check", warning: "alert", error: "close" } as const;

/** What kind of message this is: Kira's cut, Mochi's pearl or Atlas's bolt, in the tone's colour. */
export function AnuimeSign({
  character,
  tone,
}: {
  character: AnuimeRecipeV2["structureSystem"];
  tone: AnuimeTone;
}) {
  return (
    <span aria-hidden="true" className="anuime-sign" data-sign={character} data-tone={tone}>
      {character === "kira" ? null : <AnuimeIcon name={toneIcons[tone]} />}
    </span>
  );
}

/** The word a screen reader hears before the message. */
export const anuimeToneWords = {
  info: "Note",
  success: "Success",
  warning: "Warning",
  error: "Error",
} as const;

const nextKeys = new Set(["ArrowDown", "ArrowRight"]);
const previousKeys = new Set(["ArrowUp", "ArrowLeft"]);

/** Arrow keys, Home and End move focus between the matching controls inside the element. */
export function moveFocus(event: KeyboardEvent<HTMLElement>, selector = "button") {
  const controls = Array.from(
    event.currentTarget.querySelectorAll<HTMLElement>(`:is(${selector}):not(:disabled)`),
  );
  if (controls.length === 0) return;
  const current = controls.findIndex((control) => control === document.activeElement);
  let next: number;
  if (nextKeys.has(event.key)) next = (current + 1) % controls.length;
  else if (previousKeys.has(event.key)) {
    next = (Math.max(current, 0) - 1 + controls.length) % controls.length;
  } else if (event.key === "Home") next = 0;
  else if (event.key === "End") next = controls.length - 1;
  else return;
  event.preventDefault();
  controls[next]?.focus();
}

/**
 * Open and close state for a menu or list. A press outside closes it, and Escape closes it and
 * returns focus to the control that opened it.
 */
export function useAnuimePopup<Root extends HTMLElement, Trigger extends HTMLElement>(): {
  open: boolean;
  setOpen: (open: boolean) => void;
  close: () => void;
  rootRef: RefObject<Root | null>;
  triggerRef: RefObject<Trigger | null>;
} {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<Root>(null);
  const triggerRef = useRef<Trigger>(null);
  const close = useCallback(() => {
    setOpen(false);
    triggerRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    const pressed = (event: PointerEvent) => {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) setOpen(false);
    };
    const escaped = (event: globalThis.KeyboardEvent) => {
      if (event.key === "Escape") close();
    };
    document.addEventListener("pointerdown", pressed);
    document.addEventListener("keydown", escaped);
    return () => {
      document.removeEventListener("pointerdown", pressed);
      document.removeEventListener("keydown", escaped);
    };
  }, [open, close]);

  return { open, setOpen, close, rootRef, triggerRef };
}
