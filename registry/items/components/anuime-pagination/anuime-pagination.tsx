"use client";

import type { HTMLAttributes } from "react";

import { AnuimeIcon, AnuimeStyle, anuimePart } from "@/lib/anuime-parts";
import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";

type AnuimePaginationOwnProps = {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  page: number;
  pageCount: number;
  onPageChange?: (page: number) => void;
  /** Added to the root element's classes. */
  className?: string;
};
export type AnuimePaginationProps = AnuimePaginationOwnProps &
  Omit<HTMLAttributes<HTMLElement>, keyof AnuimePaginationOwnProps>;

const css = `
.anuime-pages{color:var(--part-mute);font-size:16px}
.anuime-pages__list{display:flex;flex-wrap:wrap;align-items:center;margin:0;padding:0;list-style:none}
.anuime-pages__key{position:relative;isolation:isolate;display:grid;width:44px;height:46px;place-items:center;border:0;padding:0;background:none;color:inherit;font:inherit;cursor:pointer}
.anuime-pages__key:hover:not(:disabled){color:var(--foreground)}
.anuime-pages__key:disabled{opacity:.4;cursor:not-allowed}
.anuime-part .anuime-pages__key:focus-visible{outline-offset:-1px}
.anuime-pages__gap{display:grid;width:32px;place-items:center}
.anuime-pages__key[data-character="kira"]::before{content:"";position:absolute;z-index:-1;inset:5px 8px;border-radius:3px;transform:skewX(-17deg)}
.anuime-pages__key[data-character="kira"]:hover:not(:disabled)::before{background:var(--border)}
.anuime-pages__key[data-character="kira"][aria-current]::before,.anuime-pages__key[data-character="kira"][aria-current]:hover::before{background:var(--primary)}
.anuime-pages__key[data-character="kira"][aria-current],.anuime-pages__key[data-character="kira"][aria-current]:hover{color:var(--primary-foreground)}
.anuime-pages__key[data-character="mochi"]{height:60px;font-weight:700}
.anuime-pages__key[data-character="mochi"]::before{content:"";position:absolute;z-index:-1;inset:4px -4px;border-radius:50%;transform:scale(0);transition:transform .35s var(--part-ease)}
.anuime-pages__key[data-character="mochi"][aria-current]::before{border-radius:50%;background:radial-gradient(circle at 38% 32%,white,var(--accent) 62%);box-shadow:0 7px 14px color-mix(in oklab,var(--accent) 34%,transparent);transform:none}
.anuime-pages__key[data-character="mochi"][aria-current],.anuime-pages__key[data-character="mochi"][aria-current]:hover{color:var(--accent-foreground);font-size:20px}
.anuime-pages__list[data-character="atlas"]{gap:3px}
.anuime-pages__key[data-character="atlas"]{width:46px;background:var(--part-face);color:var(--foreground);font-weight:600}
.anuime-pages__key[data-character="atlas"]:hover:not(:disabled){background:var(--anuime-subtle-hover,var(--part-face))}
.anuime-pages__key[data-character="atlas"][aria-current],.anuime-pages__key[data-character="atlas"][aria-current]:hover:not(:disabled){--bolt:color-mix(in oklab,var(--primary-foreground) 62%,transparent);background:radial-gradient(circle at 6px 6px,var(--bolt) 1.6px,transparent 2.2px),radial-gradient(circle at calc(100% - 6px) 6px,var(--bolt) 1.6px,transparent 2.2px),radial-gradient(circle at 6px calc(100% - 6px),var(--bolt) 1.6px,transparent 2.2px),radial-gradient(circle at calc(100% - 6px) calc(100% - 6px),var(--bolt) 1.6px,transparent 2.2px),var(--primary);color:var(--primary-foreground)}
`;

/** At most seven places: the first, the last, and the ones around the page you are on. */
function places(page: number, count: number): (number | "before" | "after")[] {
  if (count <= 7) return Array.from({ length: count }, (_, index) => index + 1);
  const from = Math.min(Math.max(page - 1, 3), count - 4);
  const near =
    page <= 4
      ? [2, 3, 4, 5]
      : page >= count - 3
        ? [count - 4, count - 3, count - 2, count - 1]
        : [from, from + 1, from + 2];
  return [
    1,
    ...(near[0] > 2 ? (["before"] as const) : []),
    ...near,
    ...(near[near.length - 1] < count - 1 ? (["after"] as const) : []),
    count,
  ];
}

/** Page numbers. Kira cuts a plate behind the current one, Mochi floats it, and Atlas bolts it down. */
export function AnuimePagination({
  character = anuimeCharacter("kira"),
  recipe,
  page,
  pageCount,
  onPageChange,
  className = "",
  ...props
}: AnuimePaginationProps) {
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "pagination");
  const system = resolved.structureSystem;
  const key = { type: "button", "data-character": system, className: "anuime-pages__key" } as const;
  return (
    <>
      <AnuimeStyle name="pagination" css={css} />
      <nav
        {...props}
        {...anuimePart(resolved)}
        aria-label={props["aria-label"] ?? "Pagination"}
        data-anuime-component="pagination"
        className={`anuime-part anuime-pages ${className}`}
      >
        <ul data-character={system} className="anuime-pages__list">
          <li>
            <button
              {...key}
              disabled={page <= 1}
              aria-label="Previous page"
              onClick={() => onPageChange?.(page - 1)}
            >
              <AnuimeIcon name="left" />
            </button>
          </li>
          {places(page, pageCount).map((item) => (
            <li key={item}>
              {typeof item === "number" ? (
                <button
                  {...key}
                  aria-label={`Page ${item}`}
                  aria-current={item === page ? "page" : undefined}
                  onClick={() => onPageChange?.(item)}
                >
                  {item}
                </button>
              ) : (
                <span aria-hidden="true" className="anuime-pages__gap">
                  …
                </span>
              )}
            </li>
          ))}
          <li>
            <button
              {...key}
              disabled={page >= pageCount}
              aria-label="Next page"
              onClick={() => onPageChange?.(page + 1)}
            >
              <AnuimeIcon name="right" />
            </button>
          </li>
        </ul>
      </nav>
    </>
  );
}
