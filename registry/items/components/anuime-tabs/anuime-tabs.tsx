"use client";

import { useId, type HTMLAttributes, type ReactNode } from "react";

import { AnuimeFormStyle, AnuimePearl, useAnuimeValue } from "@/lib/anuime-form-parts";
import { anuimePart, moveFocus } from "@/lib/anuime-parts";
import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";

export type AnuimeTab = { id: string; label: string; content: ReactNode; disabled?: boolean };
type AnuimeTabsOwnProps = {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  tabs: AnuimeTab[];
  /** The tab to start on. */
  defaultTab?: string;
  /** The tab shown now, when your own code keeps it. */
  value?: string;
  onValueChange?: (id: string) => void;
  /** Added to the root element's classes. */
  className?: string;
};
export type AnuimeTabsProps = AnuimeTabsOwnProps &
  Omit<HTMLAttributes<HTMLElement>, keyof AnuimeTabsOwnProps>;

const css = `
.anuime-tabs{width:100%;max-width:36rem;color:var(--foreground)}
.anuime-tabs__list{display:flex;overflow-x:auto;scrollbar-width:none}
.anuime-tabs__tab{position:relative;display:flex;min-height:50px;flex:none;align-items:center;justify-content:center;gap:10px;border:0;padding:0 clamp(12px,3vw,22px);background:none;color:var(--part-mute);font:inherit;font-size:var(--part-text);cursor:pointer}
.anuime-tabs__tab:is(:hover,[aria-selected="true"]):not(:disabled){color:var(--foreground)}
.anuime-tabs__tab:disabled{opacity:.42;cursor:not-allowed}
.anuime-part .anuime-tabs__tab:focus-visible{outline-offset:-4px}
.anuime-tabs__panel{font-size:16px;line-height:1.6;transition:opacity var(--part-time) var(--part-settle),transform var(--part-time) var(--part-settle)}
@starting-style{.anuime-tabs__panel:not([hidden]){opacity:0;transform:translateY(6px)}}
.anuime-tabs__panel[hidden]{display:none}
.anuime-tabs__list[data-character="kira"]{border-bottom:1px solid var(--border)}
.anuime-tabs__tab[data-character="kira"]{font-weight:550}
.anuime-tabs__tab[data-character="kira"]::after{content:"";position:absolute;right:12px;bottom:0;left:12px;height:4px;background:var(--accent);transform:skewX(-17deg) scaleX(0);transition:transform .2s var(--part-ease)}
.anuime-tabs__tab[data-character="kira"][aria-selected="true"]::after{transform:skewX(-17deg)}
.anuime-tabs__panel[data-character="kira"]{padding:22px 4px}
.anuime-tabs__list[data-character="mochi"]{gap:6px}
.anuime-tabs__tab[data-character="mochi"]{min-height:58px;flex:1 0 auto;border-start-start-radius:28px;border-start-end-radius:28px;font-weight:700}
.anuime-tabs__tab[data-character="mochi"][aria-selected="true"]{background:var(--part-face)}
.anuime-tabs__tab[data-character="mochi"] .anuime-mark-pearl{transition:transform .35s var(--part-ease)}
.anuime-tabs__tab[data-character="mochi"][aria-selected="false"] .anuime-mark-pearl{transform:scale(.72)}
.anuime-tabs__panel[data-character="mochi"]{border-radius:28px;padding:22px 26px 26px;background:var(--part-face)}
.anuime-tabs__list[data-character="atlas"]{gap:3px}
.anuime-tabs__tab[data-character="atlas"]{--part-notch:11px;flex:1 0 auto;background:color-mix(in oklab,var(--part-face) 45%,var(--background));font-weight:600;clip-path:var(--part-clip);transform:translateY(5px);transition:transform .28s var(--part-ease)}
.anuime-tabs__tab[data-character="atlas"][aria-selected="true"]{background:var(--part-face);transform:none}
.anuime-tabs__panel[data-character="atlas"]{position:relative;padding:24px;background:var(--part-face)}
`;

/** Tabs. Kira underlines the open one with a cut, Mochi lights its pearl, and Atlas raises its plate. */
export function AnuimeTabs({
  character = anuimeCharacter("kira"),
  recipe,
  tabs,
  defaultTab,
  value,
  onValueChange,
  className = "",
  "aria-label": ariaLabel = "Sections",
  ...props
}: AnuimeTabsProps) {
  const baseId = useId();
  const [active, setActive] = useAnuimeValue(value, defaultTab ?? tabs[0]?.id ?? "", onValueChange);
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "tabs");
  const system = resolved.structureSystem;
  return (
    <>
      <AnuimeFormStyle name="tabs" css={css} />
      <div
        {...props}
        {...anuimePart(resolved)}
        data-anuime-component="tabs"
        className={`anuime-part anuime-tabs ${className}`}
      >
        <div
          role="tablist"
          aria-label={ariaLabel}
          tabIndex={-1}
          data-character={system}
          className="anuime-tabs__list"
          onKeyDown={(event) => moveFocus(event, "[role=tab]")}
        >
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              id={`${baseId}-tab-${tab.id}`}
              aria-selected={active === tab.id}
              aria-controls={`${baseId}-panel-${tab.id}`}
              tabIndex={active === tab.id ? 0 : -1}
              disabled={tab.disabled}
              data-character={system}
              className="anuime-tabs__tab"
              onClick={() => setActive(tab.id)}
              onFocus={() => {
                if (active !== tab.id) setActive(tab.id);
              }}
            >
              {system === "mochi" ? <AnuimePearl size={18} lit={active === tab.id} /> : null}
              {tab.label}
            </button>
          ))}
        </div>
        {tabs.map((tab) => (
          <div
            key={tab.id}
            role="tabpanel"
            id={`${baseId}-panel-${tab.id}`}
            aria-labelledby={`${baseId}-tab-${tab.id}`}
            hidden={active !== tab.id}
            data-character={system}
            className="anuime-tabs__panel"
          >
            {tab.content}
          </div>
        ))}
      </div>
    </>
  );
}
