"use client";

import { useEffect, useState, type CSSProperties } from "react";

import { AnuimeButton } from "@/components/ui/anuime-button";
import { useAnuimeValue } from "@/lib/anuime-form-parts";
import { anuimePart } from "@/lib/anuime-parts";
import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";
import { AnuimeSpecialStyle } from "@/lib/anuime-special-parts";

export type AnuimeTheRelayPiece = {
  text: string;
  /** Kira cuts it, or Mochi adds it. Leave it out and it stays the whole way. */
  by?: "kira" | "mochi";
};

export type AnuimeTheRelayProps = {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  /** The draft, in pieces. */
  pieces: AnuimeTheRelayPiece[];
  /** What Atlas builds around it at the end. */
  heading: string;
  action?: string;
  /** 0 is the draft, 1 Kira, 2 Mochi, 3 Atlas, 4 done. Send your job's progress here. */
  stage?: number;
  onStageChange?: (stage: number) => void;
  /** How long each of them holds it when you haven't set `stage`, in milliseconds. */
  pace?: number;
  /** Where the three portraits are kept. */
  imageBase?: string;
  className?: string;
};

const css = `
.anuime-the-relay{--kira:oklch(.62 .2 292);--mochi:oklch(.74 .13 355);--atlas:oklch(.68 .11 220);display:grid;width:100%;max-width:760px;min-width:0;grid-template-columns:repeat(auto-fit,minmax(min(100%,300px),1fr));align-items:center;gap:22px 44px;color:var(--foreground)}
.anuime-the-relay__legs{position:relative;display:grid;grid-template-columns:repeat(3,1fr);margin:0;padding:8px 0 26px;list-style:none;text-align:center}
.anuime-the-relay__leg{display:grid;align-content:start;justify-items:center;transition:transform .4s var(--part-ease)}
.anuime-the-relay__leg>img{width:clamp(64px,20cqw,88px);aspect-ratio:1;margin-bottom:10px;object-fit:cover;opacity:.55;transition:opacity .3s ease-out}
.anuime-the-relay__leg:nth-child(1)>img{border-radius:7px}
.anuime-the-relay__leg:nth-child(2)>img{border-radius:50%}
.anuime-the-relay__leg:nth-child(3)>img{clip-path:polygon(0 0,calc(100% - 14px) 0,100% 14px,100% 100%,0 100%)}
.anuime-the-relay__leg>b{font-size:18px;font-weight:700}
.anuime-the-relay__leg>span{color:var(--part-mute);font-size:15px}
.anuime-the-relay__leg[data-state="now"]{transform:translateY(-8px)}
.anuime-the-relay__leg[data-state="now"]>img{opacity:1}
.anuime-the-relay__leg[data-state="done"]>img{opacity:.85}
.anuime-the-relay__baton{position:absolute;bottom:4px;left:calc(var(--at)*33.33% + 16.66%);width:74px;height:8px;margin-left:-37px;border-radius:9px;background:linear-gradient(to right,var(--kira),var(--mochi),var(--atlas));transition:left .6s cubic-bezier(.5,0,.2,1)}
.anuime-the-relay__sheet{display:grid;min-height:210px;align-content:center;justify-items:start;gap:12px;border-radius:var(--part-r-sheet);padding:26px;background:var(--card);box-shadow:var(--part-edge);font-size:18px;line-height:1.55;transition:box-shadow .3s ease-out}
.anuime-the-relay__sheet>p{margin:0}
.anuime-the-relay__sheet[data-built="true"]{box-shadow:var(--part-edge),inset 0 8px var(--atlas)}
.anuime-the-relay__sheet>strong{font-size:27px;line-height:1.15}
.anuime-the-relay__sheet>em{padding:10px 20px;background:var(--atlas);color:oklch(.2 .04 230);font-size:16px;font-style:normal;font-weight:600}
.anuime-the-relay__sheet>:is(strong,em){transition:transform .4s cubic-bezier(.5,0,.8,.6),opacity .2s linear;@starting-style{opacity:0;transform:translateY(-30px)}}
.anuime-the-relay__cut{color:var(--part-mute);text-decoration:line-through;text-decoration-color:var(--kira);text-decoration-thickness:3px}
.anuime-the-relay__added{border-radius:8px;padding:2px 1px;background:color-mix(in oklab,var(--mochi) 28%,transparent);color:inherit;transition:background .8s ease-out;@starting-style{background:var(--mochi)}}
.anuime-the-relay__foot{grid-column:1/-1}
`;

const legs = [
  { id: "kira", name: "Kira", does: "trims it", says: "Trimming.", face: "kira-face-focused" },
  {
    id: "mochi",
    name: "Mochi",
    does: "makes it yours",
    says: "Adding the human bits.",
    face: "mochi-face-curious",
  },
  {
    id: "atlas",
    name: "Atlas",
    does: "builds it",
    says: "Bolting it together.",
    face: "atlas-face-half-smile",
  },
];

/** All three, one job. You can always see who is holding it, and what they did to it. */
export function AnuimeTheRelay({
  character = anuimeCharacter("kira"),
  recipe,
  pieces,
  heading,
  action,
  stage,
  onStageChange,
  pace = 1900,
  imageBase = "https://anuime.com/characters/concepts/",
  className = "",
}: AnuimeTheRelayProps) {
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character);
  const [at, setAt] = useAnuimeValue(stage, 0, onStageChange);
  const [running, setRunning] = useState(false);
  const own = stage === undefined;
  useEffect(() => {
    if (!own || !running) return undefined;
    const timer = setTimeout(
      () => {
        setAt(at + 1);
        if (at >= 3) setRunning(false);
      },
      at === 0 ? 300 : pace,
    );
    return () => clearTimeout(timer);
  }, [at, own, pace, running, setAt]);

  const dropped = pieces
    .filter((piece) => piece.by === "kira")
    .reduce((sum, piece) => sum + piece.text.split(/\s+/u).filter(Boolean).length, 0);
  const busy = at > 0 && at < 4;
  const say =
    at === 0
      ? "The first draft."
      : at >= 4
        ? `Done. ${dropped} words lighter.`
        : `${legs[at - 1]?.name} has it. ${legs[at - 1]?.says}`;
  return (
    <>
      <AnuimeSpecialStyle name="the-relay" css={css} />
      <div
        {...anuimePart(resolved)}
        data-anuime-component="the-relay"
        className={`anuime-part anuime-the-relay ${className}`}
      >
        <ol className="anuime-the-relay__legs" style={{ containerType: "inline-size" }}>
          {legs.map((leg, index) => (
            <li
              key={leg.id}
              aria-current={at === index + 1 ? "step" : undefined}
              data-state={at === index + 1 ? "now" : at > index + 1 ? "done" : "next"}
              className="anuime-the-relay__leg"
            >
              <img src={`${imageBase}${leg.face}.webp`} alt="" />
              <b>{leg.name}</b>
              <span>{leg.does}</span>
            </li>
          ))}
          <li
            aria-hidden="true"
            className="anuime-the-relay__baton"
            style={{ "--at": Math.max(0, Math.min(2, at - 1)) } as CSSProperties}
          />
        </ol>
        <div data-built={at >= 3} aria-busy={busy} className="anuime-the-relay__sheet">
          {at >= 3 ? <strong>{heading}</strong> : null}
          <p>
            {pieces.map((piece) => {
              if (piece.by === "mochi") {
                return at >= 2 ? (
                  <mark key={piece.text} className="anuime-the-relay__added">
                    {piece.text}
                  </mark>
                ) : null;
              }
              if (piece.by !== "kira" || at === 0) {
                return <span key={piece.text}>{piece.text}</span>;
              }
              return at === 1 ? (
                <s key={piece.text} className="anuime-the-relay__cut">
                  {piece.text}
                </s>
              ) : null;
            })}
          </p>
          {at >= 3 && action ? <em>{action}</em> : null}
        </div>
        <div className="anuime-foot anuime-the-relay__foot">
          <span role="status" className="anuime-status">
            {say}
          </span>
          {own ? (
            <AnuimeButton
              character={character}
              recipe={recipe}
              busy={running}
              busyLabel="Passing it on"
              onClick={() => {
                setAt(0);
                setRunning(true);
              }}
            >
              {at >= 4 ? "Run it again" : "Run it"}
            </AnuimeButton>
          ) : null}
        </div>
      </div>
    </>
  );
}
