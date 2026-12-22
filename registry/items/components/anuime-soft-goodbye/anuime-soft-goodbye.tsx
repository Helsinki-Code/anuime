"use client";

import { useState, type CSSProperties, type ReactNode } from "react";

import { AnuimeButton } from "@/components/ui/anuime-button";
import { AnuimeSpecialStyle, anuimeOwn, useAnuimePhases } from "@/lib/anuime-special-parts";

export type AnuimeSoftGoodbyeItem = { name: string; count: number };

export type AnuimeSoftGoodbyeProps = {
  /** What they made here and can take with them. */
  items: AnuimeSoftGoodbyeItem[];
  /** Cancels straight away. Runs with the names of what they are taking. */
  onLeave: (taking: string[]) => void;
  onStay?: () => void;
  /** Downloads the box. Leave it out and there is no button for it. */
  onTake?: (taking: string[]) => void;
  /** Say exactly what happens next: when billing stops, and how long things are kept. */
  terms: ReactNode;
  image?: string;
  stayImage?: string;
  className?: string;
};

const css = `
.anuime-soft-goodbye{position:relative;width:100%;max-width:520px;padding-top:96px;color:var(--foreground)}
.anuime-soft-goodbye__mochi{position:absolute;top:0;right:176px;width:112px;height:112px;border-radius:50%;object-fit:cover;box-shadow:0 0 0 4px var(--card)}
.anuime-soft-goodbye__things{position:relative;display:grid;min-height:172px;grid-template-columns:1fr 140px;align-items:end;gap:18px;border-radius:28px;padding:20px;background:var(--part-face);box-shadow:var(--part-soft)}
.anuime-soft-goodbye__list{display:grid;align-self:center;gap:7px}
.anuime-soft-goodbye__thing{display:flex;min-height:44px;align-items:center;gap:12px;border:0;border-radius:99px;padding:0 16px;background:color-mix(in oklab,var(--tone) 62%,white);color:color-mix(in oklab,var(--tone) 14%,black);font:inherit;font-size:16px;font-weight:700;cursor:pointer;transition:transform .7s cubic-bezier(.5,-.3,.6,1) var(--wait),opacity .3s ease-out var(--fade)}
.anuime-soft-goodbye__thing:disabled{cursor:default}
.anuime-soft-goodbye__thing>b{font-size:19px}
.anuime-soft-goodbye__thing[aria-pressed="false"]{background:none;box-shadow:inset 0 0 0 2px var(--border);color:var(--part-mute);text-decoration:line-through}
.anuime-soft-goodbye[data-packed="true"] .anuime-soft-goodbye__thing[aria-pressed="true"]{opacity:0;transform:translate(150px,20px) scale(.3)}
.anuime-soft-goodbye__box{position:relative;height:104px;border-radius:8px 8px 18px 18px;background:color-mix(in oklab,oklch(.79 .08 72) 90%,var(--accent))}
.anuime-soft-goodbye__lid{position:absolute;top:-13px;right:-7px;left:-7px;height:24px;border-radius:9px;background:color-mix(in oklab,oklch(.86 .07 78) 90%,var(--accent));box-shadow:0 3px 0 color-mix(in oklab,black 18%,transparent);transform:rotate(32deg) translateY(-4px);transform-origin:100% 100%;transition:transform .5s var(--part-ease)}
.anuime-soft-goodbye__bow{position:absolute;top:-34px;left:50%;width:96px;margin-left:-48px;overflow:visible;fill:var(--anuime-secondary-accent,var(--secondary));stroke:var(--anuime-accent,var(--accent));stroke-width:2;stroke-linejoin:round;transform:scale(0);transition:transform .5s var(--part-ease) .25s}
.anuime-soft-goodbye[data-shut="true"] :is(.anuime-soft-goodbye__lid,.anuime-soft-goodbye__bow){transform:none}
.anuime-soft-goodbye__words{display:grid;min-height:150px;align-content:start;gap:6px;margin-top:18px}
.anuime-soft-goodbye__words>b{font-size:23px;font-weight:900;line-height:1.3}
.anuime-soft-goodbye__words>p{margin:0;color:var(--part-mute);line-height:1.5}
.anuime-soft-goodbye__choices{display:flex;flex-wrap:wrap;gap:10px;margin-top:8px}
`;

const tones = [
  "var(--accent)",
  "var(--anuime-secondary-accent,var(--secondary))",
  "color-mix(in oklab,var(--accent) 30%,oklch(.86 .09 90))",
];

/** Mochi's goodbye. Leaving takes one press, nothing is hidden, and your things come with you. */
export function AnuimeSoftGoodbye({
  items,
  onLeave,
  onStay,
  onTake,
  terms,
  image = "https://anuime.com/characters/concepts/mochi-face-relief.webp",
  stayImage = "https://anuime.com/characters/concepts/mochi-face-excited.webp",
  className = "",
}: AnuimeSoftGoodbyeProps) {
  const [phase, run] = useAnuimePhases<"ask" | "packing" | "gone" | "stayed">("ask");
  const [left, setLeft] = useState<string[]>([]);
  const taking = items.map((item) => item.name).filter((name) => !left.includes(name));
  const said = {
    ask: ["Off somewhere?", "That's okay. Let's get your things first."],
    packing: ["Packing...", "Careful, careful."],
    gone: ["All packed.", terms],
    stayed: ["Oh! You're staying.", "I'll put everything back exactly where it was."],
  }[phase];
  const stay = () => {
    run(["stayed", 0]);
    onStay?.();
  };
  return (
    <>
      <AnuimeSpecialStyle name="soft-goodbye" css={css} />
      <div
        {...anuimeOwn("mochi")}
        data-anuime-component="soft-goodbye"
        data-packed={phase === "packing" || phase === "gone"}
        data-shut={phase === "gone"}
        className={`anuime-part anuime-soft-goodbye ${className}`}
      >
        <img
          src={phase === "stayed" ? stayImage : image}
          alt=""
          className="anuime-soft-goodbye__mochi"
        />
        <div className="anuime-soft-goodbye__things">
          <div
            role="group"
            aria-label="What to take with you"
            className="anuime-soft-goodbye__list"
          >
            {items.map((item, index) => (
              <button
                key={item.name}
                type="button"
                disabled={phase !== "ask"}
                aria-pressed={!left.includes(item.name)}
                className="anuime-soft-goodbye__thing"
                style={
                  {
                    "--tone": tones[index % 3],
                    "--wait": `${index * 0.2}s`,
                    "--fade": `${index * 0.2 + 0.45}s`,
                  } as CSSProperties
                }
                onClick={() =>
                  setLeft(
                    left.includes(item.name)
                      ? left.filter((name) => name !== item.name)
                      : [...left, item.name],
                  )
                }
              >
                <b>{item.count.toLocaleString("en")}</b>
                {item.name}
              </button>
            ))}
          </div>
          <div aria-hidden="true" className="anuime-soft-goodbye__box">
            <span className="anuime-soft-goodbye__lid" />
            <svg viewBox="0 0 120 74" className="anuime-soft-goodbye__bow">
              <path d="M56 34C44 48 38 60 30 72L44 66 52 73C56 58 59 46 60 38ZM64 34C76 48 82 60 90 72L76 66 68 73C64 58 61 46 60 38Z" />
              <path d="M60 26C44 2 14 0 6 10C0 20 4 42 14 46C28 50 48 42 60 30C72 42 92 50 106 46C116 42 120 20 114 10C106 0 76 2 60 26Z" />
              <rect x="50" y="17" width="20" height="24" rx="9" />
            </svg>
          </div>
        </div>
        <div className="anuime-soft-goodbye__words">
          <b aria-live="polite">{said[0]}</b>
          <p>{said[1]}</p>
          <div className="anuime-soft-goodbye__choices">
            {phase === "ask" ? (
              <>
                <AnuimeButton
                  character="mochi"
                  onClick={() => run(["packing", 0], ["gone", 1400, () => onLeave(taking)])}
                >
                  Pack my things and cancel
                </AnuimeButton>
                <AnuimeButton character="mochi" variant="secondary" onClick={stay}>
                  Actually, I'll stay
                </AnuimeButton>
              </>
            ) : null}
            {phase === "gone" && onTake ? (
              <AnuimeButton character="mochi" onClick={() => onTake(taking)}>
                Take my box
              </AnuimeButton>
            ) : null}
            {phase === "stayed" ? (
              <AnuimeButton character="mochi" variant="secondary" onClick={() => run(["ask", 0])}>
                See the goodbye again
              </AnuimeButton>
            ) : null}
          </div>
        </div>
      </div>
    </>
  );
}
