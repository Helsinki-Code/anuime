import type { AnchorHTMLAttributes, HTMLAttributes } from "react";

import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";

export type AnuimeBreadcrumbItem = { label: string; href?: string };
type AnuimeBreadcrumbOwnProps = {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  items?: AnuimeBreadcrumbItem[];
  linkProps?: Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href">;
  /** Added to the root element's classes. */
  className?: string;
};
export type AnuimeBreadcrumbProps = AnuimeBreadcrumbOwnProps &
  Omit<HTMLAttributes<HTMLElement>, keyof AnuimeBreadcrumbOwnProps>;

export function AnuimeBreadcrumb({
  character = anuimeCharacter("kira"),
  recipe,
  items = [
    { label: "Registry", href: "#" },
    { label: "Components", href: "#" },
    { label: "Breadcrumb" },
  ],
  linkProps,
  className = "",
  ...props
}: AnuimeBreadcrumbProps) {
  const styles = resolveAnuimeRecipe(recipe, character, "breadcrumb");
  return (
    <nav
      {...props}
      aria-label={props["aria-label"] ?? "Breadcrumb"}
      data-character={styles.recipe.structureSystem}
      data-anuime-component="breadcrumb"
      className={className || undefined}
    >
      <ol className={`flex flex-wrap items-center gap-2 text-sm ${styles.typography}`}>
        {items.map((item, index) => (
          <li key={`${index}-${item.label}`} className="flex items-center gap-2">
            {index ? <span aria-hidden="true" className={`${styles.marker} opacity-60`} /> : null}
            {item.href && index < items.length - 1 ? (
              <a
                href={item.href}
                className={`${styles.accent} underline-offset-4 hover:underline`}
                {...linkProps}
              >
                {item.label}
              </a>
            ) : (
              <span
                aria-current={index === items.length - 1 ? "page" : undefined}
                className="font-medium"
              >
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}
