"use client";

import type { ButtonHTMLAttributes, CSSProperties, MouseEvent, ReactNode } from "react";

import { AnuimeBloom, AnuimePearl } from "@/lib/anuime-form-parts";
import { AnuimeSpecialStyle, anuimeOwn, useAnuimePhases } from "@/lib/anuime-special-parts";

export type AnuimeWishButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  /** Shown while the pearl rolls across. */
  rollingLabel?: ReactNode;
  /** Shown once it blooms. */
  doneLabel?: ReactNode;
  /** No wishes left. It stays reachable, so a screen reader can find out why. */
  spent?: boolean;
  spentLabel?: ReactNode;
};

const css = `
.anuime-wish-button[data-character="mochi"]{position:relative;display:block;width:min(312px,100%);height:92px;border:0;border-radius:99px;padding:0;background:linear-gradient(white,color-mix(in oklab,var(--accent) 24%,white) 55%,color-mix(in oklab,var(--accent) 58%,white));color:color-mix(in oklab,var(--anuime-secondary-accent,var(--secondary)) 28%,black);font:inherit;cursor:pointer;box-shadow:var(--part-puff);transition:transform .4s var(--part-ease);-webkit-tap-highlight-color:transparent;container-type:inline-size}
.anuime-wish-button[data-character="mochi"]:hover:not([aria-disabled="true"]){transform:translateY(-3px)}
.anuime-wish-button[data-character="mochi"]:is(:active,[data-phase="up"]):not([aria-disabled="true"]){transform:scale(1.05,.88)}
.anuime-wish-button[aria-disabled="true"]{cursor:not-allowed;filter:saturate(.35)}
.anuime-wish-button:disabled{opacity:.5}
.anuime-wish-button__track{position:absolute;inset:0 auto 0 0;display:grid;width:92px;place-items:center}
.anuime-wish-button[data-character="mochi"] .anuime-wish-button__track{transition:transform .72s var(--part-settle)}
.anuime-wish-button:is([data-phase="up"],[data-phase="down"],[data-phase="bloomed"]) .anuime-wish-button__track{transform:translateX(calc(100cqw - 92px))}
.anuime-wish-button__ball{display:grid;place-items:center}
.anuime-wish-button[data-character="mochi"] .anuime-wish-button__ball{transition:transform .36s var(--part-settle)}
.anuime-wish-button[data-phase="up"] .anuime-wish-button__ball{transform:translateY(-60px) rotate(180deg)}
.anuime-wish-button__word{position:absolute;inset:0 24px 0 84px;display:grid;place-items:center;font-size:21px;font-weight:700;line-height:1.15}
.anuime-wish-button[data-character="mochi"] .anuime-wish-button__word{transition:transform .4s var(--part-settle)}
.anuime-wish-button[data-phase="bloomed"] .anuime-wish-button__word{transform:translateX(-60px)}
.anuime-wish-button__petals{position:absolute;top:46px;right:46px;pointer-events:none}
.anuime-wish-button__petals>i{position:absolute;width:13px;height:18px;margin:-9px -6px;border-radius:80% 6px;background:var(--accent);opacity:0;transform:rotate(var(--turn)) scale(.3)}
.anuime-wish-button__petals>i:nth-child(3n){background:var(--anuime-secondary-accent,var(--secondary))}
.anuime-wish-button[data-character="mochi"] .anuime-wish-button__petals>i{transition:transform .7s var(--part-settle),opacity .5s ease-out}
.anuime-wish-button[data-phase="bloomed"] .anuime-wish-button__petals>i{opacity:1;transform:rotate(var(--turn)) translateY(calc(var(--far)*-1)) rotate(60deg)}
`;

/** Mochi's button. Press it and the pearl hops across, then bloom. The wish is counted at the press. */
export function AnuimeWishButton({
  children = "Make a wish",
  rollingLabel = "Ooh, ooh",
  doneLabel = "It bloomed!",
  spent = false,
  spentLabel = "Book first!",
  onClick,
  type = "button",
  className = "",
  ...props
}: AnuimeWishButtonProps) {
  const [phase, run] = useAnuimePhases<"rest" | "up" | "down" | "bloomed">("rest");
  const press = (event: MouseEvent<HTMLButtonElement>) => {
    if (spent || phase !== "rest") {
      event.preventDefault();
      return;
    }
    run(["up", 0], ["down", 360], ["bloomed", 720], ["rest", 2900]);
    onClick?.(event);
  };
  const word =
    phase === "bloomed"
      ? doneLabel
      : phase === "rest"
        ? spent
          ? spentLabel
          : children
        : rollingLabel;
  return (
    <>
      <AnuimeSpecialStyle name="wish-button" css={css} />
      <button
        {...props}
        {...anuimeOwn("mochi")}
        type={type}
        data-anuime-component="wish-button"
        data-phase={phase}
        aria-disabled={(spent && phase === "rest") || undefined}
        onClick={press}
        className={`anuime-part anuime-wish-button ${className}`}
      >
        <span aria-hidden="true" className="anuime-wish-button__petals">
          {Array.from({ length: 10 }, (_, petal) => (
            <i
              key={petal}
              style={
                {
                  "--turn": `${petal * 36 + 12}deg`,
                  "--far": `${58 + (petal % 3) * 14}px`,
                } as CSSProperties
              }
            />
          ))}
        </span>
        <span aria-hidden="true" className="anuime-wish-button__track">
          <span className="anuime-wish-button__ball">
            {phase === "bloomed" ? <AnuimeBloom open size={58} /> : <AnuimePearl size={46} />}
          </span>
        </span>
        <span className="anuime-wish-button__word">{word}</span>
      </button>
    </>
  );
}
