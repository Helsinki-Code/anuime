"use client";

import { useMemo, useState, type HTMLAttributes, type ReactNode } from "react";

import {
  AnuimeTable,
  AnuimeTableBody,
  AnuimeTableCell,
  AnuimeTableHead,
  AnuimeTableHeader,
  AnuimeTableRow,
} from "@/components/ui/anuime-table";
import { anuimeCharacter, type AnuimeCharacter, type AnuimeRecipeV2 } from "@/lib/anuime-recipe";

export type AnuimeColumn<Row> = {
  key: keyof Row;
  header: string;
  render?: (value: Row[keyof Row], row: Row) => ReactNode;
  /** Every column sorts unless you turn it off. */
  sortable?: boolean;
};
type AnuimeDataTableOwnProps<Row extends { id: string }> = {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  caption: string;
  columns: AnuimeColumn<Row>[];
  rows: Row[];
  emptyMessage?: string;
  /** The order it starts in. Without it, rows stay as you gave them. */
  defaultSort?: { key: keyof Row; direction: "ascending" | "descending" };
  /** Added to the root element's classes. */
  className?: string;
};
export type AnuimeDataTableProps<Row extends { id: string }> = AnuimeDataTableOwnProps<Row> &
  Omit<HTMLAttributes<HTMLDivElement>, keyof AnuimeDataTableOwnProps<Row>>;

function compare(first: unknown, second: unknown) {
  if (typeof first === "number" && typeof second === "number") return first - second;
  return String(first).localeCompare(String(second), undefined, { numeric: true });
}

/** A table you hand rows and columns. Press a heading to sort by it, and again to turn it round. */
export function AnuimeDataTable<Row extends { id: string }>({
  character = anuimeCharacter("atlas"),
  recipe,
  caption,
  columns,
  rows,
  emptyMessage = "No records found.",
  defaultSort,
  className = "",
  ...props
}: AnuimeDataTableProps<Row>) {
  const [sort, setSort] = useState(defaultSort);
  const shown = useMemo(() => {
    if (!sort) return rows;
    const way = sort.direction === "ascending" ? 1 : -1;
    return rows.toSorted((first, second) => compare(first[sort.key], second[sort.key]) * way);
  }, [rows, sort]);
  return (
    <div {...props} data-anuime-component="data-table" className={`w-full ${className}`}>
      <AnuimeTable character={character} recipe={recipe}>
        <caption className="sr-only">{caption}</caption>
        <AnuimeTableHeader>
          <AnuimeTableRow>
            {columns.map((column) => {
              const current = sort?.key === column.key ? sort.direction : "none";
              return (
                <AnuimeTableHead
                  key={String(column.key)}
                  sort={current}
                  onSort={
                    column.sortable === false
                      ? undefined
                      : () =>
                          setSort({
                            key: column.key,
                            direction: current === "ascending" ? "descending" : "ascending",
                          })
                  }
                >
                  {column.header}
                </AnuimeTableHead>
              );
            })}
          </AnuimeTableRow>
        </AnuimeTableHeader>
        <AnuimeTableBody>
          {shown.map((row) => (
            <AnuimeTableRow key={row.id}>
              {columns.map((column) => (
                <AnuimeTableCell key={String(column.key)}>
                  {column.render ? column.render(row[column.key], row) : String(row[column.key])}
                </AnuimeTableCell>
              ))}
            </AnuimeTableRow>
          ))}
          {rows.length === 0 ? (
            <AnuimeTableRow>
              <td colSpan={columns.length} className="py-10 text-center text-muted-foreground">
                {emptyMessage}
              </td>
            </AnuimeTableRow>
          ) : null}
        </AnuimeTableBody>
      </AnuimeTable>
    </div>
  );
}
