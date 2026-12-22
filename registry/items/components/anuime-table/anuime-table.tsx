"use client";

import type { CSSProperties, HTMLAttributes, TableHTMLAttributes, ThHTMLAttributes } from "react";

import { AnuimeFormStyle, AnuimePearl } from "@/lib/anuime-form-parts";
import { anuimePart, type AnuimeTone } from "@/lib/anuime-parts";
import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";

type RecipeProps = { character?: AnuimeCharacter; recipe?: AnuimeRecipeV2 };

const css = `
.anuime-table{width:100%;overflow-x:auto;color:var(--foreground);font-size:15px}
.anuime-table table{width:100%;border-collapse:collapse}
.anuime-table caption{padding:0 0 10px;color:var(--part-mute);font-size:14px;text-align:start}
.anuime-table th{padding:14px clamp(10px,2.4vw,20px);color:var(--part-mute);font-weight:500;text-align:start;white-space:nowrap}
.anuime-table th:has(button){padding:0}
.anuime-table th button{display:flex;width:100%;min-height:48px;align-items:center;gap:6px;border:0;padding:0 clamp(10px,2.4vw,20px);background:none;color:inherit;font:inherit;cursor:pointer}
.anuime-table th button:focus-visible{outline-offset:-3px}
.anuime-table th svg{width:15px;height:15px;flex:none;fill:none;stroke:currentColor;stroke-width:2;opacity:.55}
.anuime-table th:is([aria-sort="ascending"],[aria-sort="descending"]){color:var(--foreground)}
.anuime-table th:is([aria-sort="ascending"],[aria-sort="descending"]) svg{color:var(--part-ink);opacity:1}
.anuime-table td{padding:12px clamp(10px,2.4vw,20px);white-space:nowrap}
.anuime-table[data-character="kira"]{border:1px solid transparent;border-radius:8px;background:var(--part-face) padding-box,var(--part-pipe) border-box}
.anuime-table[data-character="kira"] td{border-top:1px solid var(--border)}
.anuime-table[data-character="kira"] tbody tr:hover{background:color-mix(in oklab,var(--accent) 9%,transparent)}
.anuime-table[data-character="mochi"]{border-radius:30px;padding:8px 14px 12px;background:var(--part-face);box-shadow:var(--part-soft)}
.anuime-table[data-character="mochi"] th{font-weight:700}
.anuime-table[data-character="mochi"] td{border-top:2px dotted var(--border)}
.anuime-table[data-character="mochi"] td:first-child{font-weight:700}
.anuime-table[data-character="mochi"] tbody tr:hover{background:color-mix(in oklab,var(--accent) 14%,transparent)}
.anuime-table[data-character="atlas"] table{border-collapse:separate;border-spacing:0 3px}
.anuime-table[data-character="atlas"] :is(th,td){font-weight:600}
.anuime-table[data-character="atlas"] td{background:var(--card)}
.anuime-table[data-character="atlas"] tbody tr:hover td{background:var(--part-face)}
.anuime-level{display:inline-flex;align-items:center;gap:12px}
.anuime-level__bar{display:inline-block;width:clamp(48px,9vw,100px);height:5px;background:color-mix(in oklab,var(--foreground) 18%,transparent)}
.anuime-level__bar i{display:block;width:var(--fill);height:100%;background:var(--level)}
.anuime-level[data-character="kira"]{--level:var(--anuime-accent,var(--accent))}
.anuime-level[data-character="atlas"]{--level:var(--anuime-border-strong,var(--foreground))}
.anuime-level[data-character="atlas"] .anuime-level__bar{height:9px}
.anuime-level[data-tone="warning"]{--level:var(--part-warn)}
.anuime-level[data-tone="error"]{--level:var(--part-bad)}
.anuime-level__pearls{display:inline-flex;gap:4px}
`;

/** Rows and columns. Kira rules them with a hairline, Mochi with dots, and Atlas stacks plates. */
export function AnuimeTable({
  character = anuimeCharacter("atlas"),
  recipe,
  className = "",
  ...props
}: TableHTMLAttributes<HTMLTableElement> & RecipeProps) {
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "table");
  return (
    <>
      <AnuimeFormStyle name="table" css={css} />
      <div
        {...anuimePart(resolved)}
        data-anuime-component="table"
        className="anuime-part anuime-table"
      >
        <table className={className} {...props} />
      </div>
    </>
  );
}
export function AnuimeTableHeader(props: HTMLAttributes<HTMLTableSectionElement>) {
  return <thead {...props} />;
}
export function AnuimeTableBody(props: HTMLAttributes<HTMLTableSectionElement>) {
  return <tbody {...props} />;
}
export function AnuimeTableRow(props: HTMLAttributes<HTMLTableRowElement>) {
  return <tr {...props} />;
}

export type AnuimeSort = "ascending" | "descending" | "none";

const arrows = {
  none: "m8 9 4-4 4 4M8 15l4 4 4-4",
  ascending: "M12 19V5M6 11l6-6 6 6",
  descending: "M12 5v14M6 13l6 6 6-6",
} as const;

/** A column heading. Give it `onSort` and it becomes a button that says which way it is sorted. */
export function AnuimeTableHead({
  sort = "none",
  onSort,
  children,
  ...props
}: ThHTMLAttributes<HTMLTableCellElement> & { sort?: AnuimeSort; onSort?: () => void }) {
  if (!onSort) {
    return (
      <th scope="col" {...props}>
        {children}
      </th>
    );
  }
  return (
    <th scope="col" aria-sort={sort} {...props}>
      <button type="button" onClick={onSort}>
        {children}
        <svg aria-hidden="true" viewBox="0 0 24 24">
          <path d={arrows[sort]} />
        </svg>
      </button>
    </th>
  );
}
export function AnuimeTableCell(props: HTMLAttributes<HTMLTableCellElement>) {
  return <td {...props} />;
}

/** A number from 0 to 100 with its size drawn beside it: a line, five pearls, or a wear plate. */
export function AnuimeTableLevel({
  character = anuimeCharacter("atlas"),
  recipe,
  value,
  tone,
}: RecipeProps & { value: number; tone?: AnuimeTone }) {
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "table");
  const level = Math.max(0, Math.min(100, value));
  return (
    <span {...anuimePart(resolved)} data-tone={tone} className="anuime-part anuime-level">
      <AnuimeFormStyle name="table" css={css} />
      {resolved.structureSystem === "mochi" ? (
        <span aria-hidden="true" className="anuime-level__pearls">
          {[1, 2, 3, 4, 5].map((pearl) => (
            <AnuimePearl key={pearl} size={15} lit={pearl <= Math.round(level / 20)} />
          ))}
        </span>
      ) : (
        <span aria-hidden="true" className="anuime-level__bar">
          <i style={{ "--fill": `${level}%` } as CSSProperties} />
        </span>
      )}
      {value}%
    </span>
  );
}
