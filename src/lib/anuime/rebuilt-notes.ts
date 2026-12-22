/**
 * What each rebuilt component looks like and how it moves, one line per character. These replace the
 * older notes in registry-preview-pilot.ts, which describe the shapes from before the rebuild.
 */
type Note = { headline: string; build: string };

export const rebuiltNotes = {
  "anuime-button": {
    kira: {
      headline: "A lacquer plate. A violet seam crosses it when you point at it.",
      build: "44px tall, 7px corners, and a 2px seam leaning 17° that crosses in 300ms.",
    },
    mochi: {
      headline: "A round puff that lifts under your finger and squashes when pressed.",
      build: "50px tall, fully round, on a spring that takes 320ms to settle.",
    },
    atlas: {
      headline: "A bolted plate with one clipped corner. It presses down like a real switch.",
      build: "46px tall, square corners with an 8px clip, two bolts, and a 2px press.",
    },
  },
  "anuime-icon-button": {
    kira: {
      headline: "A lacquer disc whose rim turns violet when it is on.",
      build: "44px across, with a 1.5px drawn rim.",
    },
    mochi: {
      headline: "A round puff that hops when you point at it and swells pink when it is on.",
      build: "50px across, tilting 8° as it hops, on the same spring as her button.",
    },
    atlas: {
      headline: "A bolt head that turns a sixth of the way round and lights up.",
      build: "A 58 by 52px hexagon that turns 60° in 450ms and locks.",
    },
  },
  "anuime-button-group": {
    kira: {
      headline: "A slanted slab slides under your choice.",
      build: "The slab leans 17°, has a 2px violet lower edge, and slides in 300ms.",
    },
    mochi: {
      headline: "A pink pearl rolls under your choice and settles.",
      build: "A round slab in a round track, taking 450ms to roll and settle.",
    },
    atlas: {
      headline: "A bolted block docks under your choice.",
      build: "A square blue block with two bolts, locking in 320ms.",
    },
  },
  "anuime-dropdown-menu": {
    kira: {
      headline: "A lacquer sheet drops open, with violet under the row you are on.",
      build: "8px corners, 44px rows, and a 240ms drop that never bounces.",
    },
    mochi: {
      headline: "A soft pillow plops open, with a pink wash under the row you are on.",
      build: "28px corners, 50px round rows, and a 320ms spring.",
    },
    atlas: {
      headline: "A stack of plates locks open, and the row you are on turns blue.",
      build: "Square 46px plates, 2px apart, locking open in 320ms.",
    },
  },
} as const satisfies Record<string, Record<"kira" | "mochi" | "atlas", Note>>;

export function isRebuilt(item: string): item is keyof typeof rebuiltNotes {
  return Object.hasOwn(rebuiltNotes, item);
}
