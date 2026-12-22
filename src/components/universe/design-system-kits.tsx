import type { ReactNode } from "react";

import type { CharacterId } from "@/lib/anuime/universe";

import { AnuimeBuildButton } from "../../../registry/items/components/anuime-build-button/anuime-build-button";
import { AnuimeCutButton } from "../../../registry/items/components/anuime-cut-button/anuime-cut-button";
import { AnuimeWishButton } from "../../../registry/items/components/anuime-wish-button/anuime-wish-button";

/** The main action of each world: the button only that character has. */
export function WorldButton({
  character,
  children,
}: {
  character: CharacterId;
  children: ReactNode;
}) {
  if (character === "kira") return <AnuimeCutButton>{children}</AnuimeCutButton>;
  if (character === "mochi") return <AnuimeWishButton>{children}</AnuimeWishButton>;
  return <AnuimeBuildButton>{children}</AnuimeBuildButton>;
}

/** The §7 element table, verbatim from the plan, so the /themes page and docs stay in sync. */
export const designSystemElements = [
  {
    element: "Buttons",
    kira: "One cut parts the plate",
    mochi: "A pearl hops and blooms",
    atlas: "Six panels lock home",
  },
  {
    element: "Cards",
    kira: "Cut corners and fine lines",
    mochi: "Layered soft surfaces",
    atlas: "Modular panels",
  },
  {
    element: "Inputs",
    kira: "Luminous focus trace",
    mochi: "Pearl focus animation",
    atlas: "Scanning indicator",
  },
  {
    element: "Navigation",
    kira: "Underlined with a cut",
    mochi: "A pearl lights up",
    atlas: "The open plate rises",
  },
  {
    element: "Loading",
    kira: "A number out of the static",
    mochi: "Fourteen pearls light up",
    atlas: "A bridge goes up",
  },
  { element: "Success", kira: "Precision slash", mochi: "Magical bloom", atlas: "System lock" },
  {
    element: "Error",
    kira: "Interrupted signal",
    mochi: "Fading sparkles",
    atlas: "Diagnostic warning",
  },
  {
    element: "Dialogs",
    kira: "Cut open",
    mochi: "Tied with a bow",
    atlas: "Two doors close",
  },
  {
    element: "Typography",
    kira: "Sharp editorial",
    mochi: "Expressive and elegant",
    atlas: "Technical and structured",
  },
  {
    element: "Motion",
    kira: "Rapid and decisive",
    mochi: "Elastic and playful",
    atlas: "Weighted and deliberate",
  },
] as const;

export type DesignSystemElement = (typeof designSystemElements)[number]["element"];

export const cardShape: Record<CharacterId, string> = {
  kira: "[clip-path:polygon(14px_0,100%_0,100%_calc(100%-14px),calc(100%-14px)_100%,0_100%,0_14px)] border border-[var(--anuime-border-strong,var(--border))]",
  mochi:
    "rounded-3xl border border-[var(--anuime-border-strong,var(--border))] shadow-[0_14px_0_-8px_var(--anuime-subtle,var(--muted)),0_24px_40px_-24px_var(--anuime-accent,var(--primary))]",
  atlas:
    "rounded-[2px] border border-[var(--anuime-border-strong,var(--border))] bg-[linear-gradient(var(--anuime-border-strong,var(--border)),var(--anuime-border-strong,var(--border)))_0_2.5rem/100%_1px_no-repeat]",
};

export const typeSample: Record<CharacterId, { className: string; text: string }> = {
  kira: {
    className: "text-3xl font-black uppercase italic tracking-[-0.02em]",
    text: "Cut to the signal.",
  },
  mochi: {
    className: "text-3xl font-semibold tracking-tight [font-family:ui-serif,Georgia,serif] italic",
    text: "Softly, then all at once.",
  },
  atlas: {
    className: "font-mono text-2xl font-semibold uppercase tracking-[0.06em]",
    text: "SYS/READY · 0x2A",
  },
};

export const motionSpec: Record<
  CharacterId,
  { duration: string; easing: string; easingCss: string }
> = {
  kira: { duration: "120–180ms", easing: "Sharp out", easingCss: "cubic-bezier(.2,.9,.1,1)" },
  mochi: {
    duration: "320–520ms",
    easing: "Elastic overshoot",
    easingCss: "cubic-bezier(.34,1.56,.64,1)",
  },
  atlas: { duration: "260–560ms", easing: "Weighted in-out", easingCss: "cubic-bezier(.6,0,.2,1)" },
};
