"use client";

import type { CSSProperties, HTMLAttributes, ReactNode } from "react";

import { AnuimeFormStyle, AnuimePearl } from "@/lib/anuime-form-parts";
import { anuimePart } from "@/lib/anuime-parts";
import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";

export type AnuimeSidebarItem = {
  id: string;
  label: string;
  href: string;
  icon?: ReactNode;
  /** A small number or word at the end of the row. */
  note?: ReactNode;
  active?: boolean;
};
type AnuimeSidebarOwnProps = {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  title?: ReactNode;
  items?: AnuimeSidebarItem[];
  footer?: ReactNode;
  collapsed?: boolean;
  /** Added to the root element's classes. */
  className?: string;
};
export type AnuimeSidebarProps = AnuimeSidebarOwnProps &
  Omit<HTMLAttributes<HTMLElement>, keyof AnuimeSidebarOwnProps>;

const css = `
.anuime-side{display:flex;width:100%;max-width:17rem;flex-direction:column;gap:12px;padding:10px;color:var(--foreground);font-size:16px}
.anuime-side[data-collapsed="true"]{width:auto;max-width:max-content}
.anuime-side__title{padding:8px 16px 0;font-size:15px;font-weight:var(--part-weight)}
.anuime-side__nav{--row:46px;--gap:2px;position:relative;display:grid;gap:var(--gap)}
.anuime-side__link{position:relative;display:flex;min-height:var(--row);align-items:center;gap:12px;padding:0 16px;color:var(--part-mute);text-decoration:none}
.anuime-side__link:is(:hover,[aria-current]){color:var(--foreground)}
.anuime-side__link small{margin-inline-start:auto;color:var(--part-mute);font-size:14px}
.anuime-part .anuime-side__link:focus-visible{outline-offset:-2px}
.anuime-side__foot{margin-top:auto;padding:8px 16px}
.anuime-side__here{position:absolute;z-index:1;top:0;left:0;pointer-events:none;transform:translateY(calc(var(--at)*(var(--row) + var(--gap))));transition:transform var(--part-time) var(--part-settle)}
.anuime-side[data-character="kira"]{border:1.5px solid transparent;border-radius:8px;background:var(--part-face) padding-box,var(--part-pipe) border-box}
.anuime-side__link[data-character="kira"]{border-radius:5px}
.anuime-side__link[data-character="kira"][aria-current]{background:color-mix(in oklab,var(--accent) 16%,transparent)}
.anuime-side__here[data-character="kira"]{top:12px;left:4px;width:3px;height:22px;background:var(--accent);rotate:17deg}
.anuime-side[data-character="mochi"]{border-radius:30px;background:var(--part-face);box-shadow:var(--part-soft)}
.anuime-side__nav[data-character="mochi"]{--row:52px;--gap:0px}
.anuime-side__link[data-character="mochi"]{border-radius:26px;padding:0 22px;transition:padding .35s ease}
.anuime-side__link[data-character="mochi"][aria-current]{padding-inline-start:44px;background:var(--part-hover);font-weight:700}
.anuime-side__here[data-character="mochi"]{top:18px;left:18px;display:grid}
.anuime-side[data-collapsed="true"] .anuime-side__link[data-character="mochi"][aria-current]{padding-inline:22px}
.anuime-side[data-collapsed="true"] .anuime-side__here[data-character="mochi"]{left:4px;scale:.7}
.anuime-side[data-character="atlas"]{padding:0}
.anuime-side__title[data-character="atlas"]{padding:0;font-family:var(--anuime-heading-font,inherit);font-size:22px;font-weight:700}
.anuime-side__nav[data-character="atlas"]{--row:48px;--gap:3px}
.anuime-side__link[data-character="atlas"]{padding:0 18px 0 26px;background:color-mix(in oklab,var(--part-face) 55%,var(--background));font-weight:600}
.anuime-side__link[data-character="atlas"][aria-current]{background:var(--part-face)}
.anuime-side__here[data-character="atlas"]{width:12px;height:var(--row);border:4px solid var(--part-ink);border-inline-end:0}
`;

/** Side navigation. A cut, a pearl or a bracket slides to the page you are on. */
export function AnuimeSidebar({
  character = anuimeCharacter("kira"),
  recipe,
  title = "Menu",
  items = [
    { id: "overview", label: "Overview", href: "#", active: true },
    { id: "components", label: "Components", href: "#" },
    { id: "studio", label: "Studio", href: "#" },
  ],
  footer,
  collapsed = false,
  className = "",
  ...props
}: AnuimeSidebarProps) {
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "sidebar");
  const system = resolved.structureSystem;
  const at = items.findIndex((item) => item.active);
  return (
    <>
      <AnuimeFormStyle name="sidebar" css={css} />
      <aside
        {...props}
        {...anuimePart(resolved)}
        aria-label={props["aria-label"] ?? "Application sidebar"}
        data-anuime-component="sidebar"
        data-collapsed={collapsed}
        className={`anuime-part anuime-side ${className}`}
      >
        {title && !collapsed ? (
          <div data-character={system} className="anuime-side__title">
            {title}
          </div>
        ) : null}
        <nav
          aria-label="Pages"
          data-character={system}
          className="anuime-side__nav"
          style={{ "--at": at } as CSSProperties}
        >
          {at >= 0 ? (
            <span aria-hidden="true" data-character={system} className="anuime-side__here">
              {system === "mochi" ? <AnuimePearl size={16} /> : null}
            </span>
          ) : null}
          {items.map((item) => (
            <a
              key={item.id}
              href={item.href}
              aria-current={item.active ? "page" : undefined}
              title={collapsed ? item.label : undefined}
              data-character={system}
              className="anuime-side__link"
            >
              {item.icon}
              {collapsed ? (
                <>
                  {item.icon ? null : <span aria-hidden="true">{item.label.slice(0, 1)}</span>}
                  <span className="sr-only">{item.label}</span>
                </>
              ) : (
                <>
                  {item.label}
                  {item.note === undefined ? null : <small>{item.note}</small>}
                </>
              )}
            </a>
          ))}
        </nav>
        {footer && !collapsed ? <div className="anuime-side__foot">{footer}</div> : null}
      </aside>
    </>
  );
}
