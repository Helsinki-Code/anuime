import type { HTMLAttributes } from "react";

export type AnuimeKiraBladeRevealProps = HTMLAttributes<HTMLDivElement> & {
  /** Renders and plays the split reveal when true; renders nothing when false. */
  open?: boolean;
};

/** Content is cut open along a diagonal: the split reveal used for Kira dialogs and panels. */
export function AnuimeKiraBladeReveal({
  open = true,
  className = "",
  children,
  ...props
}: AnuimeKiraBladeRevealProps) {
  if (!open) return null;
  return (
    <div data-character="kira" data-state="open" className={`kbr relative ${className}`} {...props}>
      {children}
      <span aria-hidden="true" className="kbr-cut pointer-events-none absolute inset-0" />
      <style>{`.kbr{animation:kbr-split 220ms cubic-bezier(.2,.9,.1,1)}.kbr-cut{background:linear-gradient(115deg,transparent 48%,var(--anuime-accent,var(--primary)) 49.5%,transparent 51%);animation:kbr-flash 260ms ease-out forwards}@keyframes kbr-split{from{clip-path:polygon(48% 0,52% 0,52% 100%,48% 100%)}to{clip-path:polygon(0 0,100% 0,100% 100%,0 100%)}}@keyframes kbr-flash{from{opacity:1}to{opacity:0}}@media (prefers-reduced-motion:reduce){.kbr,.kbr-cut{animation:none!important}.kbr-cut{display:none}}`}</style>
    </div>
  );
}
