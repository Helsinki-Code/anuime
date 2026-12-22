"use client";

import type { ButtonHTMLAttributes, CSSProperties, MouseEvent, ReactNode } from "react";

import { AnuimeSpecialStyle, anuimeOwn, useAnuimePhases } from "@/lib/anuime-special-parts";

export type AnuimeBuildButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  /** Shown while the panels are apart. */
  openLabel?: ReactNode;
  /** Shown while they close. */
  lockLabel?: ReactNode;
  doneLabel?: ReactNode;
  /** Can't run yet. It stays reachable, so a screen reader can find out why. */
  hot?: boolean;
  hotLabel?: ReactNode;
};

/** Where each of the six panels goes when the drawing opens: across, down and turned. */
const panels = [
  [-46, -20, -14],
  [-24, 30, 9],
  [-10, -34, -6],
  [12, 34, 7],
  [26, -28, -9],
  [48, 22, 13],
] as const;

const css = `
.anuime-build-button{position:relative;isolation:isolate;display:grid;width:min(268px,calc(100% - 96px));height:84px;place-items:center;border:0;margin:38px 48px;padding:0;background:none;color:var(--primary-foreground);font-family:var(--anuime-heading-font,inherit);font-size:25px;font-weight:700;line-height:1.05;cursor:pointer}
.anuime-build-button__panel{position:absolute;z-index:-1;top:calc(50%*var(--row));left:calc(100%/3*var(--column));width:calc(100%/3 + .6px);height:calc(50% + .6px);background:var(--primary)}
.anuime-build-button[data-character="atlas"] .anuime-build-button__panel{transition:transform .34s var(--part-settle),background-color .2s linear}
.anuime-build-button[data-character="atlas"][data-phase="lock"] .anuime-build-button__panel{transition-delay:calc(var(--n)*50ms)}
.anuime-build-button__panel:nth-of-type(3){clip-path:polygon(0 0,calc(100% - 10px) 0,100% 10px,100% 100%,0 100%)}
.anuime-build-button::before{content:"";position:absolute;z-index:-2;inset:0;border:2px dashed var(--part-ink);opacity:0}
.anuime-build-button:is([data-phase="open"],[data-phase="lock"])::before{opacity:1}
.anuime-build-button[data-phase="open"] .anuime-build-button__panel{transform:translate(var(--x),var(--y)) rotate(var(--turn))}
.anuime-build-button__word{padding:3px 12px}
.anuime-build-button[data-phase="open"] .anuime-build-button__word{background:var(--background);color:var(--part-ink)}
.anuime-build-button[data-character="atlas"][data-phase="done"] .anuime-build-button__panel{background:color-mix(in oklab,var(--part-live) 34%,black)}
.anuime-build-button[data-phase="done"] .anuime-build-button__word{color:color-mix(in oklab,white 96%,transparent)}
.anuime-build-button[data-character="atlas"]:hover:not([aria-disabled="true"],:disabled)[data-phase="rest"] .anuime-build-button__panel{background:color-mix(in oklab,var(--primary) 88%,var(--foreground))}
.anuime-build-button[aria-disabled="true"]{color:var(--foreground);cursor:not-allowed}
.anuime-build-button[aria-disabled="true"] .anuime-build-button__panel{background:var(--part-face)}
.anuime-build-button:disabled{opacity:.5;cursor:not-allowed}
`;

/** Atlas's button. It comes apart into the drawing, then every panel slides home and locks. */
export function AnuimeBuildButton({
  children = "Build it",
  openLabel = "Reading the drawing",
  lockLabel = "Locking panels",
  doneLabel = "System locked",
  hot = false,
  hotLabel = "Too hot",
  onClick,
  type = "button",
  className = "",
  ...props
}: AnuimeBuildButtonProps) {
  const [phase, run] = useAnuimePhases<"rest" | "open" | "lock" | "done">("rest");
  const press = (event: MouseEvent<HTMLButtonElement>) => {
    if (hot || phase !== "rest") {
      event.preventDefault();
      return;
    }
    run(["open", 0], ["lock", 620], ["done", 1400], ["rest", 3200]);
    onClick?.(event);
  };
  const word = {
    rest: hot ? hotLabel : children,
    open: openLabel,
    lock: lockLabel,
    done: doneLabel,
  }[phase];
  return (
    <>
      <AnuimeSpecialStyle name="build-button" css={css} />
      <button
        {...props}
        {...anuimeOwn("atlas")}
        type={type}
        data-anuime-component="build-button"
        data-phase={phase}
        aria-disabled={(hot && phase === "rest") || undefined}
        onClick={press}
        className={`anuime-part anuime-build-button ${className}`}
      >
        {panels.map(([x, y, turn], index) => (
          <i
            key={`${x}-${y}`}
            aria-hidden="true"
            className="anuime-build-button__panel"
            style={
              {
                "--n": index,
                "--column": index % 3,
                "--row": Math.floor(index / 3),
                "--x": `${x}px`,
                "--y": `${y}px`,
                "--turn": `${turn}deg`,
              } as CSSProperties
            }
          />
        ))}
        <span className="anuime-build-button__word">{word}</span>
      </button>
    </>
  );
}
