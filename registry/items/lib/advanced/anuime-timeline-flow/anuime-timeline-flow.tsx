"use client";

import type { HTMLAttributes } from "react";

import { AnuimeBolt, AnuimeFormStyle, AnuimePearl } from "@/lib/anuime-form-parts";
import { anuimePart } from "@/lib/anuime-parts";
import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";

export type AnuimeTimelineItem = {
  id: string;
  title: string;
  detail?: string;
  /** When it happened, shown first. */
  time?: string;
};
export type AnuimeTimelineFlowProps = HTMLAttributes<HTMLOListElement> & {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  items: readonly AnuimeTimelineItem[];
  /** The item you are on. Everything after it is still to come. */
  currentId?: string;
};

const css = `
.anuime-timeline{width:100%;margin:0;padding:0;color:var(--foreground);font-size:16px;list-style:none}
.anuime-timeline__item{position:relative}
.anuime-timeline__title{display:block;font-weight:600}
.anuime-timeline__time{margin-inline-end:10px;color:var(--part-mute);font-weight:500}
.anuime-timeline__detail{display:block;color:var(--part-mute)}
.anuime-timeline__item[data-state="next"] .anuime-timeline__title{color:var(--part-mute)}
.anuime-timeline[data-character="kira"] .anuime-timeline__item{padding:0 0 22px 34px}
.anuime-timeline[data-character="kira"] .anuime-timeline__item:last-child{padding-bottom:0}
.anuime-timeline[data-character="kira"] .anuime-timeline__item::before{content:"";position:absolute;top:4px;left:8px;width:4px;height:18px;background:var(--anuime-accent,var(--accent));transform:skewX(-17deg)}
.anuime-timeline[data-character="kira"] .anuime-timeline__item[data-state="next"]::before{background:var(--input)}
.anuime-timeline[data-character="kira"] .anuime-timeline__item:not(:last-child)::after{content:"";position:absolute;top:28px;bottom:0;left:9px;width:1px;background:var(--input)}
.anuime-timeline[data-character="mochi"]{border-radius:14px 30px 30px 14px;padding:20px 24px 14px 26px;background:repeating-linear-gradient(transparent 0 33px,var(--border) 33px 34.5px) 0 20px,var(--part-face);box-shadow:var(--part-soft),-9px 0 0 var(--anuime-secondary-accent,var(--secondary));line-height:34.5px}
.anuime-timeline[data-character="mochi"] .anuime-timeline__item{min-height:69px;padding-left:34px}
.anuime-timeline[data-character="mochi"] .anuime-timeline__title{font-weight:700}
.anuime-timeline__mark{position:absolute;top:8px;left:0;display:block;line-height:0}
.anuime-timeline[data-character="atlas"] .anuime-timeline__item{padding:0 0 22px 36px}
.anuime-timeline[data-character="atlas"] .anuime-timeline__item:last-child{padding-bottom:0}
.anuime-timeline[data-character="atlas"] .anuime-timeline__item:not(:last-child)::before{content:"";position:absolute;top:20px;bottom:-4px;left:8px;width:6px;background:var(--input)}
.anuime-timeline[data-character="atlas"] .anuime-timeline__mark{top:1px}
`;

const pearls = ["pink", "lavender", "cream"] as const;

/** What happened, in order: Kira's cuts, a page of Mochi's notebook, or Atlas's bolted rail. */
export function AnuimeTimelineFlow({
  character = anuimeCharacter("atlas"),
  recipe,
  items,
  currentId,
  className = "",
  ...props
}: AnuimeTimelineFlowProps) {
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character);
  const system = resolved.structureSystem;
  const current = items.findIndex((item) => item.id === currentId);
  return (
    <>
      <AnuimeFormStyle name="timeline-flow" css={css} />
      <ol
        {...anuimePart(resolved)}
        data-anuime-component="timeline-flow"
        className={`anuime-part anuime-timeline ${className}`}
        {...props}
      >
        {items.map((item, index) => {
          const next = current >= 0 && index > current;
          return (
            <li
              key={item.id}
              aria-current={index === current ? "step" : undefined}
              data-state={next ? "next" : index === current ? "now" : "done"}
              className="anuime-timeline__item"
            >
              {system === "kira" ? null : (
                <span aria-hidden="true" className="anuime-timeline__mark">
                  {system === "mochi" ? (
                    <AnuimePearl size={18} tone={pearls[index % 3]} lit={!next} />
                  ) : (
                    <AnuimeBolt size={22} seated={!next} />
                  )}
                </span>
              )}
              <span className="anuime-timeline__title">
                {item.time ? <span className="anuime-timeline__time">{item.time}</span> : null}
                {item.title}
              </span>
              {item.detail ? <span className="anuime-timeline__detail">{item.detail}</span> : null}
            </li>
          );
        })}
      </ol>
    </>
  );
}
