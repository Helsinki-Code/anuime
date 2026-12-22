"use client";

import { type AnchorHTMLAttributes, type HTMLAttributes } from "react";

import { AnuimeFormStyle, AnuimeMoon } from "@/lib/anuime-form-parts";
import { anuimePart } from "@/lib/anuime-parts";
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

const css = `
.anuime-crumbs{color:var(--foreground);font-size:15px}
.anuime-crumbs__list{display:flex;flex-wrap:wrap;align-items:center;gap:4px;margin:0;padding:0;list-style:none}
.anuime-crumbs__item{display:flex;align-items:center;gap:4px}
.anuime-crumbs__step{display:inline-flex;min-height:44px;align-items:center;padding:0 8px;color:var(--part-mute);text-decoration:none}
.anuime-crumbs__step:hover,.anuime-crumbs__step[aria-current]{color:var(--foreground)}
.anuime-crumbs__cut[data-character="kira"]{width:1.5px;height:18px;background:var(--accent);transform:skewX(-17deg)}
.anuime-crumbs__step[data-character="mochi"][aria-current]{font-weight:700}
.anuime-crumbs__step[data-character="mochi"]:is(a):hover{color:var(--part-ink)}
.anuime-crumbs__list[data-character="atlas"]{gap:8px 0}
.anuime-crumbs__item[data-character="atlas"]{gap:0}
.anuime-crumbs__step[data-character="atlas"]{padding:0 15px;background:var(--part-face);color:var(--foreground);font-weight:600}
.anuime-crumbs__step[data-character="atlas"]:is(a):hover{background:var(--anuime-subtle-hover,var(--part-face))}
.anuime-crumbs__step[data-character="atlas"][aria-current]{background:var(--primary);color:var(--primary-foreground)}
.anuime-crumbs__pipe{width:20px;height:12px;background:var(--input);box-shadow:inset 4px 0 color-mix(in oklab,var(--input) 70%,var(--foreground)),inset -4px 0 color-mix(in oklab,var(--input) 70%,var(--foreground))}
`;

/** The path to this page. A cut, a crescent moon or a pipe joins each step to the next. */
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
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "breadcrumb");
  const system = resolved.structureSystem;
  const joint = {
    kira: <span aria-hidden="true" data-character="kira" className="anuime-crumbs__cut" />,
    mochi: <AnuimeMoon phase={0.17} size={20} />,
    atlas: <span aria-hidden="true" className="anuime-crumbs__pipe" />,
  }[system];
  return (
    <>
      <AnuimeFormStyle name="breadcrumb" css={css} />
      <nav
        {...props}
        {...anuimePart(resolved)}
        aria-label={props["aria-label"] ?? "Breadcrumb"}
        data-anuime-component="breadcrumb"
        className={`anuime-part anuime-crumbs ${className}`}
      >
        <ol data-character={system} className="anuime-crumbs__list">
          {items.map((item, index) => {
            const last = index === items.length - 1;
            return (
              <li
                key={`${item.href ?? ""}-${item.label}`}
                data-character={system}
                className="anuime-crumbs__item"
              >
                {index ? joint : null}
                {item.href && !last ? (
                  <a
                    {...linkProps}
                    href={item.href}
                    data-character={system}
                    className={`anuime-crumbs__step ${linkProps?.className ?? ""}`}
                  >
                    {item.label}
                  </a>
                ) : (
                  <span
                    aria-current={last ? "page" : undefined}
                    data-character={system}
                    className="anuime-crumbs__step"
                  >
                    {item.label}
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      </nav>
    </>
  );
}
