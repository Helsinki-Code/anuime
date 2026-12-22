import type { HTMLAttributes } from "react";

export type AnuimeMochiDreamLoaderProps = HTMLAttributes<HTMLDivElement> & { label?: string };

/** Three pearls orbit a soft core. */
export function AnuimeMochiDreamLoader({
  label = "Dreaming",
  className = "",
  ...props
}: AnuimeMochiDreamLoaderProps) {
  return (
    <div
      data-character="mochi"
      role="status"
      className={`mdl inline-flex items-center gap-3 ${className}`}
      {...props}
    >
      <span aria-hidden="true" className="relative grid size-12 place-items-center">
        <span className="size-3 rounded-full bg-[var(--anuime-secondary-accent,var(--accent))] opacity-70" />
        <span className="mdl-orbit absolute inset-0">
          {[0, 120, 240].map((deg) => (
            <span
              key={deg}
              className="absolute top-1/2 left-1/2 -mt-1.5 -ml-1.5 size-3 rounded-full bg-[radial-gradient(circle_at_35%_30%,white,var(--anuime-accent,var(--primary)))]"
              style={{ transform: `rotate(${deg}deg) translateX(18px)` }}
            />
          ))}
        </span>
      </span>
      <span className="text-sm text-muted-foreground">{label}…</span>
      <style>{`.mdl-orbit{animation:mdl-spin 1.8s cubic-bezier(.45,.05,.55,.95) infinite}@keyframes mdl-spin{to{transform:rotate(360deg)}}@media (prefers-reduced-motion:reduce){.mdl-orbit{animation:none}}`}</style>
    </div>
  );
}
