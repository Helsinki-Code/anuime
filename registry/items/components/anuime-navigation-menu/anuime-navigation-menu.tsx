"use client";

import type { HTMLAttributes } from "react";
import { useState } from "react";

import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";

export type AnuimeNavigationItem = { label: string; href: string };
type AnuimeNavigationMenuOwnProps = {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  brand?: string;
  brandHref?: string;
  items: AnuimeNavigationItem[];
  action?: React.ReactNode;
  /** Added to the root element's classes. */
  className?: string;
};
export type AnuimeNavigationMenuProps = AnuimeNavigationMenuOwnProps &
  Omit<HTMLAttributes<HTMLElement>, keyof AnuimeNavigationMenuOwnProps>;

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
  const styles = resolveAnuimeRecipe(recipe, character, "navigation-menu");
  return (
    <nav
      {...props}
      aria-label={props["aria-label"] ?? "Primary navigation"}
      data-character={styles.recipe.structureSystem}
      data-anuime-component="navigation-menu"
      className={`w-full ${styles.surface} ${styles.surfacePadding} ${className}`}
    >
      <div className="flex items-center justify-between gap-4">
        <a href={brandHref} className={`font-bold ${styles.accent}`}>
          {brand}
        </a>
        <button
          type="button"
          className={`px-3 py-2 text-sm md:hidden ${styles.secondary}`}
          aria-expanded={open}
          aria-controls="anuime-mobile-navigation"
          onClick={() => setOpen((current) => !current)}
        >
          Menu
        </button>
        <div className="hidden items-center gap-1 md:flex">
          {items.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="flex items-center gap-2 rounded-[var(--anuime-control-radius,6px)] px-3 py-2 text-sm font-medium text-muted-foreground transition hover:bg-secondary hover:text-foreground"
            >
              <span aria-hidden="true" className={styles.marker} />
              {item.label}
            </a>
          ))}
          {action}
        </div>
      </div>
      <div
        id="anuime-mobile-navigation"
        hidden={!open}
        className="mt-3 grid border-t pt-3 md:hidden"
      >
        {items.map((item) => (
          <a key={item.href} href={item.href} className="px-3 py-2 text-sm font-medium">
            {item.label}
          </a>
        ))}
        {action}
      </div>
    </nav>
  );
}
