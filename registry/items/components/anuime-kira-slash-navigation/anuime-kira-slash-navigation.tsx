"use client";

import { useRef, useState } from "react";

export type AnuimeKiraSlashNavigationItem = { value: string; label: string; href?: string };

export type AnuimeKiraSlashNavigationProps = {
  items: AnuimeKiraSlashNavigationItem[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  "aria-label"?: string;
  className?: string;
};

/** The underline cuts in from the direction you travelled. */
export function AnuimeKiraSlashNavigation({
  items,
  value,
  defaultValue,
  onValueChange,
  "aria-label": ariaLabel = "Primary",
  className = "",
}: AnuimeKiraSlashNavigationProps) {
  const [internal, setInternal] = useState(defaultValue ?? items[0]?.value);
  const active = value ?? internal;
  const previous = useRef(items.findIndex((item) => item.value === active));
  const activeIndex = items.findIndex((item) => item.value === active);
  const direction = activeIndex >= previous.current ? "right" : "left";
  const select = (next: string) => {
    previous.current = activeIndex;
    setInternal(next);
    onValueChange?.(next);
  };
  return (
    <nav aria-label={ariaLabel} data-character="kira" className={`ksn ${className}`}>
      <ul className="flex flex-wrap gap-1">
        {items.map((item) => {
          const current = item.value === active;
          const shared = {
            "aria-current": current ? ("page" as const) : undefined,
            "data-direction": current ? direction : undefined,
            className:
              "ksn-item relative inline-flex min-h-10 items-center px-3 text-sm font-semibold tracking-[0.06em] uppercase text-muted-foreground hover:text-foreground aria-[current=page]:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--anuime-accent,var(--ring))]",
            onClick: () => select(item.value),
          };
          const line = (
            <span
              aria-hidden="true"
              className="ksn-line absolute right-2 bottom-1 left-2 h-0.5 -skew-x-[30deg] bg-[var(--anuime-accent,var(--primary))]"
            />
          );
          return (
            <li key={item.value}>
              {item.href ? (
                <a href={item.href} {...shared}>
                  {item.label}
                  {current ? line : null}
                </a>
              ) : (
                <button type="button" {...shared}>
                  {item.label}
                  {current ? line : null}
                </button>
              )}
            </li>
          );
        })}
      </ul>
      <style>{`.ksn-item[data-direction=right] .ksn-line{animation:ksn-cut-r 160ms cubic-bezier(.2,.9,.1,1)}.ksn-item[data-direction=left] .ksn-line{animation:ksn-cut-l 160ms cubic-bezier(.2,.9,.1,1)}@keyframes ksn-cut-r{from{clip-path:inset(0 100% 0 0)}to{clip-path:inset(0)}}@keyframes ksn-cut-l{from{clip-path:inset(0 0 0 100%)}to{clip-path:inset(0)}}@media (prefers-reduced-motion:reduce){.ksn *{animation:none!important}}`}</style>
    </nav>
  );
}
