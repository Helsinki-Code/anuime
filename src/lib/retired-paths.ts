/**
 * Picture addresses that were removed from the site, and the picture that replaced each one.
 *
 * Installed projects and shared links can still ask for the old addresses, so the server answers
 * them with a permanent redirect (see `routeRules` in vite.config.ts). Keep this list complete:
 * an address may only leave `public/` when it is added here.
 */
const kira = "/characters/cast/kira1.webp";
const mochi = "/characters/cast/mochi1.webp";
const atlas = "/characters/cast/atlas1.webp";
const hikari = "/characters/concepts/kira-weapon-sheet.webp";
const luminelle = "/characters/concepts/mochi-weapon-sheet.webp";
const gridforge = "/characters/concepts/atlas-weapon-sheet.webp";

export const retiredPaths = {
  "/characters/kira-key-art.png": kira,
  "/characters/kira-key-art.webp": kira,
  "/characters/mochi-key-art.png": mochi,
  "/characters/mochi-key-art.webp": mochi,
  "/characters/atlas-key-art.png": atlas,
  "/characters/atlas-key-art.webp": atlas,
  "/characters/kira-signal-cut-sheet.avif": hikari,
  "/characters/kira-signal-cut-sheet.png": hikari,
  "/characters/kira-signal-cut-sheet.webp": hikari,
  "/characters/mochi-dream-cache-sheet.avif": luminelle,
  "/characters/mochi-dream-cache-sheet.png": luminelle,
  "/characters/mochi-dream-cache-sheet.webp": luminelle,
  "/characters/atlas-gridforge-sheet.avif": gridforge,
  "/characters/atlas-gridforge-sheet.png": gridforge,
  "/characters/atlas-gridforge-sheet.webp": gridforge,
  // Home hero paintings that drew the wrong arm, a staff without its moon and a missing hand.
  "/characters/concepts/kira-hero-scene.webp": "/characters/cast/kira2.webp",
  "/characters/concepts/mochi-hero-scene.webp": "/characters/cast/mochi2.webp",
  "/characters/concepts/atlas-hero-scene.webp": "/characters/cast/atlas2.webp",
} as const satisfies Record<`/${string}`, `/${string}`>;

/**
 * Components (without the `anuime-` prefix) and blocks that were retired or renamed, and the one to
 * use now. `null` means nothing replaces it one for one, so its page leads to the whole list.
 */
export const retiredItems = {
  components: {
    "kira-blade-button": "cut-button",
    "kira-blade-reveal": "signal-cut-move",
    "kira-combat-hud": "cuts-meter",
    "kira-empty-state": "empty-state",
    "kira-energy-loader": "cut-loader",
    "kira-katana-divider": null,
    "kira-loader": "cut-loader",
    "kira-signal-input": "closed-eye-field",
    "kira-signal-toast": "toast",
    "kira-slash-navigation": "afterimage-step-move",
    "kira-success": "zero-frame-move",
    "kira-text-reveal": null,
    "mochi-bloom-input": "whisper-field",
    "mochi-dream-journal": "pearl-shelf",
    "mochi-dream-loader": "orbit-loader",
    "mochi-empty-state": "empty-state",
    "mochi-loader": "orbit-loader",
    "mochi-magical-reveal": "dream-cache-move",
    "mochi-orbit-navigation": "sidebar",
    "mochi-pearl-button": "wish-button",
    "mochi-petal-divider": null,
    "mochi-success": "wishbloom-move",
    "mochi-text-reveal": null,
    "mochi-wish-toast": "toast",
    "atlas-assembly-button": "build-button",
    "atlas-assembly-reveal": "gridforge-assembly-move",
    "atlas-diagnostic-input": "bolted-field",
    "atlas-dock-navigation": "sidebar",
    "atlas-empty-state": "empty-state",
    "atlas-engineering-hud": "heat-gauge",
    "atlas-grid-loader": "bridge-loader",
    "atlas-loader": "bridge-loader",
    "atlas-structural-divider": null,
    "atlas-success": "toast",
    "atlas-system-toast": "toast",
    "atlas-text-reveal": null,
  },
  blocks: {
    "mochi-dream-cache": "mochi-onboarding",
    "atlas-gridforge": "atlas-panel-set",
  },
} as const satisfies Record<string, Record<string, string | null>>;

/** Every address a retired item had: its page, its Markdown, its registry page and its JSON. */
export const retiredItemPaths: Record<string, string> = Object.fromEntries(
  Object.entries(retiredItems).flatMap(([section, items]) =>
    Object.entries(items as Record<string, string | null>).flatMap(([from, to]) => {
      const prefix = section === "components" ? "anuime-" : "";
      const was = `${prefix}${from}`;
      if (!to) {
        return [`/${section}/${was}`, `/${section}/${was}.md`, `/registry/${was}`].map((path) => [
          path,
          `/${section}`,
        ]);
      }
      const now = `${prefix}${to}`;
      return [
        [`/${section}/${was}`, `/${section}/${now}`],
        [`/${section}/${was}.md`, `/${section}/${now}.md`],
        [`/registry/${was}`, `/${section}/${now}`],
        [`/r/${was}.json`, `/r/${now}.json`],
      ];
    }),
  ),
);

/** Pages that moved for good. */
export const movedPages = {
  "/motion": "/powers",
} as const satisfies Record<`/${string}`, `/${string}`>;

/** All three lists in the shape Nitro's `routeRules` expects. */
export const retiredPathRules: Record<string, { redirect: { to: string; status: 308 } }> =
  Object.fromEntries(
    Object.entries({ ...retiredPaths, ...movedPages, ...retiredItemPaths }).map(([from, to]) => [
      from,
      { redirect: { to, status: 308 } },
    ]),
  );
