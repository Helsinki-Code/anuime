export const registryPreviewPilotItems = [
  "anuime-breadcrumb",
  "anuime-checkbox",
  "anuime-data-table",
] as const;

export const registryPreviewCheckpointItems = [
  "anuime-alert",
  "anuime-badge",
  "anuime-button",
  "anuime-card",
  "anuime-dialog",
  "anuime-dropdown-menu",
  "anuime-input",
  "anuime-progress",
  "anuime-skeleton",
  "anuime-slider",
  "anuime-switch",
  "anuime-tabs",
  "anuime-toast",
  "anuime-toggle",
  "anuime-tooltip",
] as const;

export const registryPreviewExtendedItems = [
  "anuime-radio-group",
  "anuime-select",
  "anuime-combobox",
  "anuime-input-otp",
  "anuime-input-group",
  "anuime-field",
  "anuime-date-control",
  "anuime-calendar",
  "anuime-textarea",
  "anuime-popover",
  "anuime-hover-card",
  "anuime-context-menu",
  "anuime-menubar",
  "anuime-navigation-menu",
  "anuime-sidebar",
  "anuime-drawer",
  "anuime-sheet",
  "anuime-alert-dialog",
  "anuime-command-palette",
  "anuime-accordion",
  "anuime-collapsible",
  "anuime-separator",
  "anuime-aspect-ratio",
  "anuime-scroll-area",
  "anuime-button-group",
  "anuime-toolbar",
  "anuime-spinner",
  "anuime-empty-state",
  "anuime-pagination",
  "anuime-table",
  "anuime-avatar",
  "anuime-kbd",
  "anuime-typography",
] as const;

/** Components added in the 2026 rebuild. Their design notes come from the approved character designs. */
export const registryPreviewAddedItems = [
  "anuime-icon-button",
  "anuime-number-stepper",
  "anuime-file-drop",
  "anuime-tag-input",
  "anuime-rating",
  "anuime-stepper",
  "anuime-bar-chart",
  "anuime-profile-card",
  "anuime-carousel",
] as const;

export const registryPreviewItems = [
  ...registryPreviewPilotItems,
  ...registryPreviewCheckpointItems,
  ...registryPreviewExtendedItems,
  ...registryPreviewAddedItems,
] as const;

export type RegistryPreviewItem = (typeof registryPreviewItems)[number];
export type RegistryPreviewCharacter = "kira" | "mochi" | "atlas";

export const registryPreviewCharacters = {
  kira: {
    label: "Kira",
    adjective: "Incisive",
    transitionMs: 240,
    transitionTiming: "ease-out",
    frameLaw: "kira.fringe",
    frameLabel: "114° fringe sweep",
  },
  mochi: {
    label: "Mochi",
    adjective: "Gracious",
    transitionMs: 250,
    transitionTiming: "ease-in-out",
    frameLaw: "mochi.veil",
    frameLabel: "Veil-soft edge",
  },
  atlas: {
    label: "Atlas",
    adjective: "Monumental",
    transitionMs: 180,
    transitionTiming: "linear",
    frameLaw: "atlas.panel",
    frameLabel: "Panel brackets",
  },
} as const satisfies Record<
  RegistryPreviewCharacter,
  {
    label: string;
    adjective: string;
    transitionMs: number;
    transitionTiming: string;
    frameLaw: string;
    frameLabel: string;
  }
>;

type ConstructionNote = {
  headline: string;
  provenance: string;
  lawIds: readonly string[];
};

/** The rule each character's rebuilt shapes answer to (design-spec/laws.json). */
const rebuiltLaws = {
  kira: "kira.directional-angle",
  mochi: "mochi.soft-edges",
  atlas: "atlas.deliberate-motion",
} as const;

function rebuiltConstruction(item: keyof typeof rebuiltNotes) {
  const note = (character: RegistryPreviewCharacter): ConstructionNote => ({
    headline: rebuiltNotes[item][character].headline,
    provenance: `${rebuiltNotes[item][character].build} Law: ${rebuiltLaws[character]}.`,
    lawIds: [rebuiltLaws[character]],
  });
  return { kira: note("kira"), mochi: note("mochi"), atlas: note("atlas") };
}

export const registryPreviewConstruction = Object.fromEntries(
  registryPreviewItems.map((item) => [item, rebuiltConstruction(item)]),
) as Record<RegistryPreviewItem, Record<RegistryPreviewCharacter, ConstructionNote>>;

export function isRegistryPreviewItem(value: string): value is RegistryPreviewItem {
  return registryPreviewItems.some((item) => item === value);
}
import { rebuiltNotes } from "./rebuilt-notes";
