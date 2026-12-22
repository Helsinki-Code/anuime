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

/** The same list in the shape Nitro's `routeRules` expects. */
export const retiredPathRules: Record<string, { redirect: { to: string; status: 308 } }> =
  Object.fromEntries(
    Object.entries(retiredPaths).map(([from, to]) => [from, { redirect: { to, status: 308 } }]),
  );

/** Pages that are away for now. The redirect is temporary (307), because they come back. */
export const pausedPageRules: Record<string, { redirect: { to: string; status: 307 } }> = {
  "/motion": { redirect: { to: "/characters", status: 307 } },
};
