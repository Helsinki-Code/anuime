"use client";

import { useId, useState, type HTMLAttributes, type ReactNode } from "react";

import { AnuimeIcon, AnuimeStyle, anuimePart } from "@/lib/anuime-parts";
import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";

export type AnuimeNavigationItem = {
  label: string;
  href: string;
  /** This is the page the visitor is on. */
  current?: boolean;
};
type AnuimeNavigationMenuOwnProps = {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  brand?: ReactNode;
  brandHref?: string;
  items: AnuimeNavigationItem[];
  action?: ReactNode;
  /** Added to the root element's classes. */
  className?: string;
};
export type AnuimeNavigationMenuProps = AnuimeNavigationMenuOwnProps &
  Omit<HTMLAttributes<HTMLElement>, keyof AnuimeNavigationMenuOwnProps>;

const css = `
.anuime-nav{width:100%;container-type:inline-size}
.anuime-nav__row{display:flex;min-height:60px;flex-wrap:wrap;align-items:center;gap:0 12px;padding:6px 8px 6px 20px}
.anuime-nav__brand{display:inline-flex;min-height:44px;align-items:center;margin-inline-end:auto;color:var(--foreground);font-family:var(--anuime-heading-font,inherit);font-size:18px;font-weight:700;text-decoration:none}
.anuime-nav__open{display:inline-flex;min-height:44px;align-items:center;gap:8px;border:0;border-radius:var(--part-r-row);padding:0 14px;background:none;color:var(--foreground);font:inherit;font-size:16px;cursor:pointer}
.anuime-nav__links{display:none;width:100%;gap:2px;padding:6px 0;margin:0;list-style:none}
.anuime-nav__links[data-open="true"]{display:grid}
.anuime-nav__link{position:relative;display:flex;min-height:46px;align-items:center;gap:10px;padding:0 14px;color:var(--part-mute);font-size:16px;font-weight:var(--part-weight);text-decoration:none}
.anuime-nav__link:is(:hover,[aria-current]){color:var(--foreground)}
.anuime-part .anuime-nav__link:focus-visible{outline-offset:-3px}
.anuime-nav__action{padding:6px 12px 6px 0}
@container (min-width:640px){.anuime-nav__open{display:none}.anuime-nav__row .anuime-nav__links{display:flex;width:auto;align-items:center;padding:0}.anuime-nav__action{padding:0 0 0 8px}}
.anuime-nav__link[data-character="kira"]::after{content:"";position:absolute;right:14px;bottom:6px;left:14px;height:3px;background:var(--accent);transform:skewX(-17deg) scaleX(0);transform-origin:left;transition:transform .2s var(--part-ease)}
.anuime-nav__link[data-character="kira"]:is(:hover,[aria-current])::after{transform:skewX(-17deg)}
.anuime-nav[data-character="mochi"] .anuime-nav__row{padding:8px 12px 8px 26px}
.anuime-nav__link[data-character="mochi"]{border-radius:24px;padding-inline:18px;transition:background-color var(--part-quick)}
.anuime-nav__link[data-character="mochi"]:is(:hover,[aria-current]){background:var(--part-hover)}
.anuime-nav__link[data-character="mochi"][aria-current]{font-weight:700}
.anuime-nav__link[data-character="atlas"][aria-current]{background:var(--primary);color:var(--primary-foreground)}
.anuime-nav__link[data-character="atlas"]:hover:not([aria-current]){background:var(--anuime-subtle-hover,var(--card))}
`;

/** A site's top bar. Its links fold behind a menu button when the bar itself is narrow. */
export function AnuimeNavigationMenu({
  character = anuimeCharacter("kira"),
  recipe,
  brand = "AnUIme",
  brandHref = "/",
  items,
  action,
  className = "",
  ...props
}: AnuimeNavigationMenuProps) {
  const [open, setOpen] = useState(false);
  const linksId = useId();
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "navigation-menu");
  return (
    <>
      <AnuimeStyle name="navigation-menu" css={css} />
      <nav
        {...props}
        aria-label={props["aria-label"] ?? "Primary navigation"}
        {...anuimePart(resolved)}
        data-anuime-component="navigation-menu"
        className={`anuime-part anuime-panel anuime-nav ${className}`}
      >
        <div className="anuime-nav__row">
          <a href={brandHref} className="anuime-nav__brand">
            {brand}
          </a>
          <button
            type="button"
            className="anuime-nav__open"
            aria-expanded={open}
            aria-controls={linksId}
            onClick={() => setOpen(!open)}
          >
            <AnuimeIcon name={open ? "close" : "menu"} />
            Menu
          </button>
          <ul id={linksId} data-open={open} className="anuime-nav__links">
            {items.map((item) => (
              <li key={item.href}>
                <a
                  href={item.href}
                  aria-current={item.current ? "page" : undefined}
                  data-character={resolved.structureSystem}
                  className="anuime-nav__link"
                >
                  {item.label}
                </a>
              </li>
            ))}
            {action ? <li className="anuime-nav__action">{action}</li> : null}
          </ul>
        </div>
      </nav>
    </>
  );
}
