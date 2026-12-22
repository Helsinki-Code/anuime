"use client";

import { useId, type HTMLAttributes, type ReactNode } from "react";

import { AnuimeBloom, AnuimeFormStyle } from "@/lib/anuime-form-parts";
import { anuimePart } from "@/lib/anuime-parts";
import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";

export type AnuimeAccordionItem = { id: string; title: string; content: ReactNode };
type AnuimeAccordionOwnProps = {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  items: AnuimeAccordionItem[];
  /** The row that starts open. The first one, unless you say otherwise; `null` closes them all. */
  defaultOpen?: string | null;
  /** Lets several rows stay open. Without it, opening one closes the last. */
  multiple?: boolean;
  /** Added to the root element's classes. */
  className?: string;
};
export type AnuimeAccordionProps = AnuimeAccordionOwnProps &
  Omit<HTMLAttributes<HTMLElement>, keyof AnuimeAccordionOwnProps>;

const css = `
.anuime-accordion{display:grid;width:100%;max-width:36rem;color:var(--foreground);interpolate-size:allow-keywords}
.anuime-accordion__row::details-content{height:0;overflow:clip;transition:height var(--part-time) var(--part-settle),content-visibility var(--part-time) allow-discrete}
.anuime-accordion__row[open]::details-content{height:auto}
.anuime-accordion__title{display:flex;min-height:58px;align-items:center;justify-content:space-between;gap:16px;padding:8px 0;font-size:17px;font-weight:var(--part-weight);line-height:1.35;list-style:none;cursor:pointer}
.anuime-accordion__title::-webkit-details-marker{display:none}
.anuime-accordion__title:focus-visible{outline:2px solid var(--ring);outline-offset:3px}
.anuime-accordion__body{padding-bottom:18px;color:var(--part-mute);font-size:16px;line-height:1.6}
.anuime-accordion__mark{position:relative;display:grid;width:18px;height:18px;flex:none;place-items:center}
.anuime-accordion__row[data-character="kira"]{border-bottom:1px solid var(--border)}
.anuime-accordion__mark[data-character="kira"]::before{content:"";width:100%;height:2px;background:var(--accent);transition:transform .24s var(--part-ease)}
.anuime-accordion__row[data-character="kira"][open] .anuime-accordion__mark::before{transform:skewY(-17deg) scaleX(1.1)}
.anuime-accordion[data-character="mochi"]{gap:10px}
.anuime-accordion__row[data-character="mochi"]{border-radius:30px;padding-inline:24px;background:var(--part-face);box-shadow:var(--part-soft)}
.anuime-accordion__title[data-character="mochi"]{min-height:62px}
.anuime-accordion__mark[data-character="mochi"]{width:34px;height:34px}
.anuime-accordion__mark[data-character="mochi"] svg{grid-area:1/1;transition:transform .45s var(--part-ease)}
.anuime-accordion__row[data-character="mochi"]:not([open]) svg:last-child,.anuime-accordion__row[data-character="mochi"][open] svg:first-child{transform:scale(0)}
.anuime-accordion[data-character="atlas"]{gap:3px}
.anuime-accordion__row[data-character="atlas"]{background:var(--part-face)}
.anuime-accordion__title[data-character="atlas"]{min-height:54px;padding:8px 18px}
.anuime-part .anuime-accordion__title[data-character="atlas"]:focus-visible{outline-offset:-3px}
.anuime-accordion__body[data-character="atlas"]{padding-inline:18px}
.anuime-accordion__mark[data-character="atlas"]{transition:transform .36s var(--part-ease)}
.anuime-accordion__mark[data-character="atlas"]::before{content:"";position:absolute;width:18px;height:3px;background:currentColor}
.anuime-accordion__mark[data-character="atlas"]::after{content:"";position:absolute;width:3px;height:18px;background:currentColor}
.anuime-accordion__row[data-character="atlas"][open] .anuime-accordion__mark{color:var(--part-ink);transform:rotate(135deg)}
`;

/**
 * Questions that open in place, on the browser's own disclosure rows, so they work before any script
 * runs. Kira's line tilts, Mochi's pearl blooms, and Atlas's cross turns.
 */
export function AnuimeAccordion({
  character = anuimeCharacter("kira"),
  recipe,
  items,
  defaultOpen,
  multiple = false,
  className = "",
  ...props
}: AnuimeAccordionProps) {
  const group = useId();
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "accordion");
  const system = resolved.structureSystem;
  const first = defaultOpen === undefined ? items[0]?.id : defaultOpen;
  return (
    <>
      <AnuimeFormStyle name="accordion" css={css} />
      <div
        {...props}
        {...anuimePart(resolved)}
        data-anuime-component="accordion"
        className={`anuime-part anuime-accordion ${className}`}
      >
        {items.map((item) => (
          <details
            key={item.id}
            name={multiple ? undefined : group}
            open={item.id === first}
            data-character={system}
            className="anuime-accordion__row"
          >
            <summary data-character={system} className="anuime-accordion__title">
              {item.title}
              <span aria-hidden="true" data-character={system} className="anuime-accordion__mark">
                {system === "mochi" ? (
                  <>
                    <AnuimeBloom open={false} size={28} />
                    <AnuimeBloom open size={34} />
                  </>
                ) : null}
              </span>
            </summary>
            <div data-character={system} className="anuime-accordion__body">
              {item.content}
            </div>
          </details>
        ))}
      </div>
    </>
  );
}
