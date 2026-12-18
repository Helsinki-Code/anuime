import type { ComponentType, HTMLAttributes, ReactNode } from "react";

import type { CharacterId } from "@/lib/anuime/universe";

import { AnuimeAtlasAssemblyButton } from "../../../registry/items/components/anuime-atlas-assembly-button/anuime-atlas-assembly-button";
import { AnuimeAtlasAssemblyReveal } from "../../../registry/items/components/anuime-atlas-assembly-reveal/anuime-atlas-assembly-reveal";
import { AnuimeAtlasDiagnosticInput } from "../../../registry/items/components/anuime-atlas-diagnostic-input/anuime-atlas-diagnostic-input";
import { AnuimeAtlasDockNavigation } from "../../../registry/items/components/anuime-atlas-dock-navigation/anuime-atlas-dock-navigation";
import { AnuimeAtlasEngineeringHud } from "../../../registry/items/components/anuime-atlas-engineering-hud/anuime-atlas-engineering-hud";
import { AnuimeAtlasGridLoader } from "../../../registry/items/components/anuime-atlas-grid-loader/anuime-atlas-grid-loader";
import { AnuimeAtlasStructuralDivider } from "../../../registry/items/components/anuime-atlas-structural-divider/anuime-atlas-structural-divider";
import { AnuimeAtlasSystemToast } from "../../../registry/items/components/anuime-atlas-system-toast/anuime-atlas-system-toast";
import { AnuimeKiraBladeButton } from "../../../registry/items/components/anuime-kira-blade-button/anuime-kira-blade-button";
import { AnuimeKiraBladeReveal } from "../../../registry/items/components/anuime-kira-blade-reveal/anuime-kira-blade-reveal";
import { AnuimeKiraCombatHud } from "../../../registry/items/components/anuime-kira-combat-hud/anuime-kira-combat-hud";
import { AnuimeKiraEnergyLoader } from "../../../registry/items/components/anuime-kira-energy-loader/anuime-kira-energy-loader";
import { AnuimeKiraKatanaDivider } from "../../../registry/items/components/anuime-kira-katana-divider/anuime-kira-katana-divider";
import { AnuimeKiraSignalInput } from "../../../registry/items/components/anuime-kira-signal-input/anuime-kira-signal-input";
import { AnuimeKiraSignalToast } from "../../../registry/items/components/anuime-kira-signal-toast/anuime-kira-signal-toast";
import { AnuimeKiraSlashNavigation } from "../../../registry/items/components/anuime-kira-slash-navigation/anuime-kira-slash-navigation";
import { AnuimeMochiBloomInput } from "../../../registry/items/components/anuime-mochi-bloom-input/anuime-mochi-bloom-input";
import { AnuimeMochiDreamJournal } from "../../../registry/items/components/anuime-mochi-dream-journal/anuime-mochi-dream-journal";
import { AnuimeMochiDreamLoader } from "../../../registry/items/components/anuime-mochi-dream-loader/anuime-mochi-dream-loader";
import { AnuimeMochiMagicalReveal } from "../../../registry/items/components/anuime-mochi-magical-reveal/anuime-mochi-magical-reveal";
import { AnuimeMochiOrbitNavigation } from "../../../registry/items/components/anuime-mochi-orbit-navigation/anuime-mochi-orbit-navigation";
import { AnuimeMochiPearlButton } from "../../../registry/items/components/anuime-mochi-pearl-button/anuime-mochi-pearl-button";
import { AnuimeMochiPetalDivider } from "../../../registry/items/components/anuime-mochi-petal-divider/anuime-mochi-petal-divider";
import { AnuimeMochiWishToast } from "../../../registry/items/components/anuime-mochi-wish-toast/anuime-mochi-wish-toast";

type NavProps = {
  items: { value: string; label: string; href?: string }[];
  defaultValue?: string;
  "aria-label"?: string;
};
type ToastProps = { title: string; description?: string; tone?: "info" | "success" | "error" };
type InputProps = { label: string; placeholder?: string; hint?: string; error?: string };

/** The character-native set for each world: one component per design-system element (2.5 §7, §8). */
export interface DesignSystemKit {
  Button: ComponentType<{ children?: ReactNode; loading?: boolean }>;
  Input: ComponentType<InputProps>;
  Navigation: ComponentType<NavProps>;
  Loader: ComponentType<{ label?: string }>;
  Divider: ComponentType<{ label?: string }>;
  Toast: ComponentType<ToastProps>;
  Reveal: ComponentType<HTMLAttributes<HTMLDivElement>>;
  Signature: ComponentType;
}

export const designSystemKits: Record<CharacterId, DesignSystemKit> = {
  kira: {
    Button: AnuimeKiraBladeButton,
    Input: AnuimeKiraSignalInput,
    Navigation: AnuimeKiraSlashNavigation,
    Loader: AnuimeKiraEnergyLoader,
    Divider: AnuimeKiraKatanaDivider,
    Toast: AnuimeKiraSignalToast,
    Reveal: AnuimeKiraBladeReveal,
    Signature: AnuimeKiraCombatHud,
  },
  mochi: {
    Button: AnuimeMochiPearlButton,
    Input: AnuimeMochiBloomInput,
    Navigation: AnuimeMochiOrbitNavigation,
    Loader: AnuimeMochiDreamLoader,
    Divider: AnuimeMochiPetalDivider,
    Toast: AnuimeMochiWishToast,
    Reveal: AnuimeMochiMagicalReveal,
    Signature: AnuimeMochiDreamJournal,
  },
  atlas: {
    Button: AnuimeAtlasAssemblyButton,
    Input: AnuimeAtlasDiagnosticInput,
    Navigation: AnuimeAtlasDockNavigation,
    Loader: AnuimeAtlasGridLoader,
    Divider: AnuimeAtlasStructuralDivider,
    Toast: AnuimeAtlasSystemToast,
    Reveal: AnuimeAtlasAssemblyReveal,
    Signature: AnuimeAtlasEngineeringHud,
  },
};

/** The §7 element table, verbatim from the plan, so the /themes page and docs stay in sync. */
export const designSystemElements = [
  {
    element: "Buttons",
    kira: "Angled blade edges",
    mochi: "Soft tactile shapes",
    atlas: "Mechanical controls",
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
    kira: "Directional underline",
    mochi: "Floating active marker",
    atlas: "Docking brackets",
  },
  {
    element: "Loading",
    kira: "Blade energy charge",
    mochi: "Orbiting pearls",
    atlas: "Assembly sequence",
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
    kira: "Split reveal",
    mochi: "Gentle expansion",
    atlas: "Mechanical unfolding",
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
    "rounded-3xl border border-[var(--anuime-border-strong,var(--border))] shadow-[0_14px_0_-8px_var(--anuime-secondary,var(--muted)),0_24px_40px_-24px_var(--anuime-accent,var(--primary))]",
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
