import type { HTMLAttributes } from "react";

export type AnuimeAtlasGridLoaderProps = HTMLAttributes<HTMLDivElement> & { label?: string };

const order = [0, 1, 2, 5, 8, 7, 6, 3, 4];

/** Nine modules assemble in sequence, then reset. */
export function AnuimeAtlasGridLoader({
  label = "Assembling",
  className = "",
  ...props
}: AnuimeAtlasGridLoaderProps) {
  return (
    <div
      data-character="atlas"
      role="status"
      className={`agl inline-flex items-center gap-3 ${className}`}
      {...props}
    >
      <span aria-hidden="true" className="grid grid-cols-3 gap-[3px]">
        {Array.from({ length: 9 }, (_, cell) => (
          <span
            key={cell}
            className="agl-cell size-3 rounded-[1px] bg-[var(--anuime-accent,var(--primary))]"
            style={{ animationDelay: `${order.indexOf(cell) * 110}ms` }}
          />
        ))}
      </span>
      <span className="font-mono text-xs tracking-[0.14em] uppercase">{label}</span>
      <style>{`.agl-cell{opacity:.15;animation:agl-build 1.4s cubic-bezier(.6,0,.2,1) infinite}@keyframes agl-build{0%{opacity:.15;transform:scale(.6)}25%,70%{opacity:1;transform:scale(1)}100%{opacity:.15;transform:scale(.6)}}@media (prefers-reduced-motion:reduce){.agl-cell{animation:none;opacity:.7}}`}</style>
    </div>
  );
}
