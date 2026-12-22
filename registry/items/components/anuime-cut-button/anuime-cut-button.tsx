"use client";

import type { ButtonHTMLAttributes, MouseEvent, ReactNode } from "react";

import {
  AnuimeCut,
  AnuimeSpecialStyle,
  anuimeOwn,
  useAnuimePhases,
} from "@/lib/anuime-special-parts";

export type AnuimeCutButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  /** The word shown once the cut lands. */
  doneLabel?: ReactNode;
  /** Can't be pressed yet. It stays reachable, so a screen reader can find out why. */
  locked?: boolean;
  /** The word shown while locked. */
  lockedLabel?: ReactNode;
};

const css = `
.anuime-cut-button{display:inline-block;width:min(300px,100%);border:0;padding:0;background:none;color:var(--foreground);font:inherit;cursor:pointer;-webkit-tap-highlight-color:transparent}
.anuime-cut-button__face{display:grid;height:76px;place-items:center;padding:0 24px;font-size:25px;font-weight:500;letter-spacing:-.015em}
.anuime-cut-button[data-character="kira"]:is(:hover,:focus-visible) .anuime-cut__seam{width:2px;margin-left:-1px;background:var(--accent)}
.anuime-cut-button[data-character="kira"][data-phase="cutting"] .anuime-cut__half{transition-duration:.12s}
.anuime-cut-button[data-character="kira"][data-phase="cutting"] .anuime-cut__seam{width:4px;margin-left:-2px;background:var(--accent)}
.anuime-cut-button[aria-disabled="true"]{cursor:not-allowed}
.anuime-cut-button[aria-disabled="true"] .anuime-cut-button__face{color:var(--part-mute)}
.anuime-cut-button:disabled{opacity:.45}
`;

/** Kira's button. Press it and one 17 degree line parts the plate, then the halves meet again. */
export function AnuimeCutButton({
  children = "Deploy",
  doneLabel = "Clean.",
  locked = false,
  lockedLabel = "Locked",
  onClick,
  type = "button",
  className = "",
  ...props
}: AnuimeCutButtonProps) {
  const [phase, run] = useAnuimePhases<"rest" | "cutting" | "done">("rest");
  const press = (event: MouseEvent<HTMLButtonElement>) => {
    if (locked || phase !== "rest") {
      event.preventDefault();
      return;
    }
    run(["cutting", 0], ["done", 480], ["rest", 1900]);
    onClick?.(event);
  };
  const word = phase === "done" ? doneLabel : locked && phase === "rest" ? lockedLabel : children;
  return (
    <>
      <AnuimeSpecialStyle name="cut-button" css={css} />
      <button
        {...props}
        {...anuimeOwn("kira")}
        type={type}
        data-anuime-component="cut-button"
        data-phase={phase}
        aria-disabled={(locked && phase === "rest") || undefined}
        onClick={press}
        className={`anuime-part anuime-cut-button ${className}`}
      >
        <AnuimeCut gap={phase === "cutting" ? 13 : 0}>
          <span data-character="kira" className="anuime-lacquer anuime-cut-button__face">
            {word}
          </span>
        </AnuimeCut>
      </button>
    </>
  );
}
