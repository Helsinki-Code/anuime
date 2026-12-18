"use client";

import { useLayoutEffect, useRef, useState } from "react";

export type AnuimeMochiOrbitNavigationItem = { value: string; label: string; href?: string };

export type AnuimeMochiOrbitNavigationProps = {
  items: AnuimeMochiOrbitNavigationItem[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  "aria-label"?: string;
  className?: string;
};

/** A floating pearl marker drifts to the active item. */
export function AnuimeMochiOrbitNavigation({
  items,
  value,
  defaultValue,
  onValueChange,
  "aria-label": ariaLabel = "Primary",
  className = "",
}: AnuimeMochiOrbitNavigationProps) {
  const [internal, setInternal] = useState(defaultValue ?? items[0]?.value);
  const active = value ?? internal;
  const list = useRef<HTMLUListElement>(null);
  const [marker, setMarker] = useState<{ left: number; width: number } | null>(null);

  useLayoutEffect(() => {
    const root = list.current;
    if (!root) return undefined;
    const measure = () => {
      // The link sits inside a relative <li>, so its own offsetLeft is always 0.
      // Measure the list item, which is positioned against the list.
      const target = root
        .querySelector<HTMLElement>("[aria-current=page]")
        ?.closest<HTMLElement>("li");
      setMarker(target ? { left: target.offsetLeft, width: target.offsetWidth } : null);
    };
    measure();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(measure);
    observer?.observe(root);
    return () => observer?.disconnect();
  }, [active, items]);

  const select = (next: string) => {
    setInternal(next);
    onValueChange?.(next);
  };
  return (
    <nav aria-label={ariaLabel} data-character="mochi" className={`mon ${className}`}>
      <ul
        ref={list}
        className="relative inline-flex flex-wrap gap-1 rounded-full bg-[var(--anuime-secondary,var(--muted))] p-1"
      >
        {marker ? (
          <li
            aria-hidden="true"
            className="mon-marker pointer-events-none absolute top-1 bottom-1 rounded-full bg-[var(--anuime-surface,var(--background))] shadow-[0_4px_14px_-6px_var(--anuime-accent,var(--primary))]"
            style={{ left: marker.left, width: marker.width }}
          />
        ) : null}
        {items.map((item) => {
          const current = item.value === active;
          const shared = {
            "aria-current": current ? ("page" as const) : undefined,
            className:
              "relative z-10 inline-flex min-h-10 items-center rounded-full px-4 text-sm font-medium text-muted-foreground hover:text-foreground aria-[current=page]:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--anuime-accent,var(--ring))]",
            onClick: () => select(item.value),
          };
          return (
            <li key={item.value} className="relative">
              {item.href ? (
                <a href={item.href} {...shared}>
                  {item.label}
                </a>
              ) : (
                <button type="button" {...shared}>
                  {item.label}
                </button>
              )}
            </li>
          );
        })}
      </ul>
      <style>{`.mon-marker{transition:left 420ms cubic-bezier(.34,1.56,.64,1),width 420ms cubic-bezier(.34,1.56,.64,1)}@media (prefers-reduced-motion:reduce){.mon-marker{transition:none}}`}</style>
    </nav>
  );
}
