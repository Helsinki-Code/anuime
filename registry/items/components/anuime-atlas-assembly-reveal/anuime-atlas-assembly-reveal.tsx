import type { HTMLAttributes } from "react";

export type AnuimeAtlasAssemblyRevealProps = HTMLAttributes<HTMLDivElement> & { open?: boolean };

/** Mechanical unfolding: the panel hinges open from its top edge in weighted steps. */
export function AnuimeAtlasAssemblyReveal({
  open = true,
  className = "",
  children,
  ...props
}: AnuimeAtlasAssemblyRevealProps) {
  if (!open) return null;
  return (
    <div
      data-character="atlas"
      data-state="open"
      className={`aar relative ${className}`}
      {...props}
    >
      {children}
      <style>{`.aar{transform-origin:top center;animation:aar-unfold 560ms cubic-bezier(.6,0,.2,1)}@keyframes aar-unfold{0%{transform:perspective(800px) rotateX(-80deg);opacity:0;clip-path:inset(0 0 100% 0)}50%{transform:perspective(800px) rotateX(-20deg);opacity:1;clip-path:inset(0 0 40% 0)}100%{transform:none;clip-path:inset(0)}}@media (prefers-reduced-motion:reduce){.aar{animation:none}}`}</style>
    </div>
  );
}
