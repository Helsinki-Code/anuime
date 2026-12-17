import type { HTMLAttributes } from "react";

export type AnuimeMochiMagicalRevealProps = HTMLAttributes<HTMLDivElement> & { open?: boolean };

/** Gentle expansion from a soft point of light: Mochi's dialog and panel entrance. */
export function AnuimeMochiMagicalReveal({
  open = true,
  className = "",
  children,
  ...props
}: AnuimeMochiMagicalRevealProps) {
  if (!open) return null;
  return (
    <div
      data-character="mochi"
      data-state="open"
      className={`mmr relative ${className}`}
      {...props}
    >
      {children}
      <style>{`.mmr{animation:mmr-expand 520ms cubic-bezier(.34,1.56,.64,1)}@keyframes mmr-expand{0%{clip-path:circle(0% at 50% 50%);opacity:.4;transform:scale(.96)}100%{clip-path:circle(150% at 50% 50%);opacity:1;transform:scale(1)}}@media (prefers-reduced-motion:reduce){.mmr{animation:none}}`}</style>
    </div>
  );
}
