"use client";

import { useState } from "react";

export type AnuimeAtlasDockNavigationItem = { value: string; label: string; href?: string };

export type AnuimeAtlasDockNavigationProps = {
  items: AnuimeAtlasDockNavigationItem[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  "aria-label"?: string;
  className?: string;
};

/** Docking brackets clamp around the active item. */
export function AnuimeAtlasDockNavigation({
  items,
  value,
  defaultValue,
  onValueChange,
  "aria-label": ariaLabel = "Primary",
  className = "",
}: AnuimeAtlasDockNavigationProps) {
  const [internal, setInternal] = useState(defaultValue ?? items[0]?.value);
  const active = value ?? internal;
  const select = (next: string) => {
    setInternal(next);
    onValueChange?.(next);
  };
  return (
    <nav aria-label={ariaLabel} data-character="atlas" className={`adn ${className}`}>
      <ul className="flex flex-wrap gap-3 border-b border-[var(--anuime-border-strong,var(--border))] pb-1">
        {items.map((item, index) => {
          const current = item.value === active;
          const shared = {
            "aria-current": current ? ("page" as const) : undefined,
            className:
              "adn-item relative inline-flex min-h-10 items-center gap-2 px-3 font-mono text-xs tracking-[0.12em] uppercase text-muted-foreground hover:text-foreground aria-[current=page]:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--anuime-accent,var(--ring))]",
            onClick: () => select(item.value),
          };
          const body = (
            <>
              <span aria-hidden="true" className="text-[10px] opacity-60">
                {String(index + 1).padStart(2, "0")}
              </span>
              {item.label}
              {current ? (
                <>
                  <span
                    aria-hidden="true"
                    className="adn-b adn-bl absolute top-0 left-0 size-2.5 border-t-2 border-l-2 border-[var(--anuime-accent,var(--primary))]"
                  />
                  <span
                    aria-hidden="true"
                    className="adn-b adn-br absolute right-0 bottom-0 size-2.5 border-r-2 border-b-2 border-[var(--anuime-accent,var(--primary))]"
                  />
                </>
              ) : null}
            </>
          );
          return (
            <li key={item.value}>
              {item.href ? (
                <a href={item.href} {...shared}>
                  {body}
                </a>
              ) : (
                <button type="button" {...shared}>
                  {body}
                </button>
              )}
            </li>
          );
        })}
      </ul>
      <style>{`.adn-bl{animation:adn-dock-a 320ms cubic-bezier(.6,0,.2,1)}.adn-br{animation:adn-dock-b 320ms cubic-bezier(.6,0,.2,1)}@keyframes adn-dock-a{from{transform:translate(-6px,-6px);opacity:0}}@keyframes adn-dock-b{from{transform:translate(6px,6px);opacity:0}}@media (prefers-reduced-motion:reduce){.adn *{animation:none!important}}`}</style>
    </nav>
  );
}
