"use client";

import { useState, type ReactNode } from "react";

import { AnuimeButton } from "@/components/ui/anuime-button";
import { useAnuimeValue } from "@/lib/anuime-form-parts";
import { AnuimeSpecialStyle, anuimeOwn } from "@/lib/anuime-special-parts";

export type AnuimeScaffoldFeature = {
  id: string;
  name: string;
  /** What is new about it, in a sentence. */
  note: ReactNode;
};

export type AnuimeScaffoldProps = {
  title: ReactNode;
  features: AnuimeScaffoldFeature[];
  /** Does the real thing. The scaffold comes down because it was used, not because it was closed. */
  onUse: (id: string) => void;
  /** The ids that have been used already. Save these, so nobody sees it twice. */
  used?: string[];
  defaultUsed?: string[];
  onUsedChange?: (used: string[]) => void;
  /** The rest of the page. */
  children?: ReactNode;
  className?: string;
};

const css = `
.anuime-scaffold{width:100%;max-width:600px;background:var(--part-well);color:var(--foreground)}
.anuime-scaffold__bar{display:flex;flex-wrap:wrap;align-items:center;gap:30px 34px;padding:26px 24px 20px;background:var(--part-face)}
.anuime-scaffold__title{margin-right:auto;font-size:22px;font-weight:700}
.anuime-scaffold__feature{position:relative}
.anuime-scaffold__feature>.anuime-button{position:relative;z-index:1}
.anuime-scaffold__frame{position:absolute;inset:-13px -11px -9px;border:solid var(--input);border-width:0 3px;transform-origin:50% 100%;pointer-events:none}
.anuime-scaffold__plank{position:absolute;right:-9px;left:-9px;height:3px;background:var(--input)}
.anuime-scaffold__plank:nth-child(1){top:4px}
.anuime-scaffold__plank:nth-child(2){bottom:5px}
.anuime-scaffold__feature[data-next="true"] .anuime-scaffold__frame{border-color:var(--ring)}
.anuime-scaffold__feature[data-next="true"] .anuime-scaffold__plank{background:var(--ring)}
.anuime-scaffold__feature[data-used="true"] .anuime-scaffold__frame{opacity:0;transform:rotate(82deg) translateY(70px);transition:transform .5s cubic-bezier(.6,0,1,.6),opacity .2s linear .3s}
.anuime-scaffold__note{min-height:76px;padding:16px 24px;line-height:1.5}
.anuime-scaffold__rest{border-top:1px solid var(--border);padding:12px 24px 16px}
`;

/** Atlas's product tour. The new things stand in scaffolding until you use them once. */
export function AnuimeScaffold({
  title,
  features,
  onUse,
  used,
  defaultUsed = [],
  onUsedChange,
  children,
  className = "",
}: AnuimeScaffoldProps) {
  const [done, setDone] = useAnuimeValue(used, defaultUsed, onUsedChange);
  const [start] = useState(done.length);
  const next = features.find((feature) => !done.includes(feature.id));
  return (
    <>
      <AnuimeSpecialStyle name="scaffold" css={css} />
      <div
        {...anuimeOwn("atlas")}
        data-anuime-component="scaffold"
        className={`anuime-part anuime-scaffold ${className}`}
      >
        <div className="anuime-scaffold__bar">
          <span className="anuime-scaffold__title">{title}</span>
          {features.map((feature) => (
            <span
              key={feature.id}
              data-used={done.includes(feature.id)}
              data-next={next?.id === feature.id}
              className="anuime-scaffold__feature"
            >
              <AnuimeButton
                character="atlas"
                variant="secondary"
                onClick={() => {
                  onUse(feature.id);
                  if (!done.includes(feature.id)) setDone([...done, feature.id]);
                }}
              >
                {feature.name}
                {done.includes(feature.id) ? null : <span className="anuime-unseen">, new</span>}
              </AnuimeButton>
              <span aria-hidden="true" className="anuime-scaffold__frame">
                <span className="anuime-scaffold__plank" />
                <span className="anuime-scaffold__plank" />
              </span>
            </span>
          ))}
        </div>
        <div aria-live="polite" className="anuime-scaffold__note">
          {next ? (
            <>
              <b>{next.name} is new.</b> {next.note} Press it, and this comes down.
            </>
          ) : done.length > start ? (
            <>
              <b>Scaffold&apos;s down.</b> You know your way around.
            </>
          ) : null}
        </div>
        {children ? <div className="anuime-scaffold__rest">{children}</div> : null}
      </div>
    </>
  );
}
