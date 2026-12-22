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
  "anuime-input": {
    kira: {
      headline: "A dark well with a drawn edge. An error cuts through the edge.",
      build: "50px tall, 8px corners, a 1.5px edge, and a 6px error cut leaning 17°.",
    },
    mochi: {
      headline: "A round dish that glows pink while you type.",
      build: "56px tall, 28px corners, and a 6px glow that arrives in 250ms.",
    },
    atlas: {
      headline: "A flat slot on a steel line that lights up.",
      build: "52px tall, square, on a 3px line that lights in 200ms.",
    },
  },
  "anuime-textarea": {
    kira: {
      headline: "A dark well with a violet line that fills as you write.",
      build: "8px corners and a 3px line for the room left.",
    },
    mochi: {
      headline: "A soft page with ten pearls that light up as you write.",
      build: "28px corners and ten 12px pearls.",
    },
    atlas: {
      headline: "A flat slot with a ruler that counts along as you write.",
      build: "Square corners and a 20-mark ruler, 9px tall.",
    },
  },
  "anuime-combobox": {
    kira: {
      headline: "Type and a lacquer sheet drops open with what matches.",
      build: "44px rows with a violet wash under the one you are on.",
    },
    mochi: {
      headline: "Type and a soft pillow opens, with a pearl beside each match.",
      build: "44px round rows, and the pearl lights up on the one you are on.",
    },
    atlas: {
      headline: "Type and a stack of plates opens. The one you are on turns blue.",
      build: "Square 44px plates, 2px apart.",
    },
  },
  "anuime-select": {
    kira: {
      headline: "A dark well that opens a lacquer sheet.",
      build: "8px corners and 44px rows, with a violet tick on your choice.",
    },
    mochi: {
      headline: "A round dish that opens a soft pillow, with a pearl on your choice.",
      build: "28px corners and 44px round rows.",
    },
    atlas: {
      headline: "A steel slot that opens a stack of plates.",
      build: "Square 44px plates, with a tick on your choice.",
    },
  },
  "anuime-checkbox": {
    kira: {
      headline: "One slash through a dark box.",
      build: "A 24px box, and a 5px slash leaning 17° that drops in 200ms.",
    },
    mochi: {
      headline: "A pearl that blooms when you tick it.",
      build: "A 36px dish, and a bloom that opens in 450ms on her spring.",
    },
    atlas: {
      headline: "A bolt that turns until it seats.",
      build: "A 32px plate, and a hexagonal bolt that turns 180° in 450ms.",
    },
  },
  "anuime-radio-group": {
    kira: {
      headline: "An eye opens on your choice.",
      build: "A 32px ring with a drawn eye. The rest stay closed.",
    },
    mochi: {
      headline: "The moon fills on your choice.",
      build: "A 32px moon, a thin crescent until it is chosen.",
    },
    atlas: {
      headline: "A lamp lights on your choice.",
      build: "A 32px steel ring around a 22px lamp.",
    },
  },
  "anuime-slider": {
    kira: {
      headline: "A silver slab on a violet line.",
      build: "A 12 by 32px slab leaning 17°, on a 6px line.",
    },
    mochi: {
      headline: "A pearl that rolls along a string of pearls.",
      build: "A 36px pearl on a string of 8px ones.",
    },
    atlas: {
      headline: "A steel pointer over a ruler.",
      build: "A 22 by 42px pointer, with ten ruled steps under it.",
    },
  },
  "anuime-input-otp": {
    kira: {
      headline: "Six dark cells, each with a small cut where a digit will go.",
      build: "56px cells with 7px corners.",
    },
    mochi: {
      headline: "Round dishes that fill with pearls as you type.",
      build: "58px circles that turn into pearls.",
    },
    atlas: {
      headline: "Steel slots that light up as each digit lands.",
      build: "58px slots on a 3px line.",
    },
  },
  "anuime-calendar": {
    kira: {
      headline: "A lacquer panel. A slanted violet block marks your day.",
      build: "42px days, with a block leaning 17°.",
    },
    mochi: {
      headline: "A soft panel with the real moon for the day you choose.",
      build: "42px round days, and a moon worked out from the lunar cycle.",
    },
    atlas: {
      headline: "A plate of days. Your days turn blue, end to end.",
      build: "Square 42px plates, 3px apart.",
    },
  },
  "anuime-date-control": {
    kira: {
      headline: "A dark well you can type in, with a calendar behind the button.",
      build: "50px tall, opening the calendar in a lacquer sheet.",
    },
    mochi: {
      headline: "A round dish you can type in, with a moonlit calendar behind the button.",
      build: "56px tall, opening the calendar in a soft pillow.",
    },
    atlas: {
      headline: "A steel slot you can type in, with a plate of days behind the button.",
      build: "52px tall, opening the calendar in a square sheet.",
    },
  },
  "anuime-number-stepper": {
    kira: {
      headline: "One lacquer bar with a number in the middle.",
      build: "54px keys and a 1.5px silver edge.",
    },
    mochi: {
      headline: "A round puff, with a pearl for each one you add.",
      build: "50px round keys that squash as you press them.",
    },
    atlas: {
      headline: "A counter whose reels roll to the number.",
      build: "40 by 60px reels that roll and lock in 400ms.",
    },
  },
  "anuime-file-drop": {
    kira: {
      headline: "A dashed frame with a seam that opens when you bring a file.",
      build: "8px corners, and a seam leaning 17° that widens from 1 to 6px.",
    },
    mochi: {
      headline: "A hungry bag that opens its mouth when you bring a file.",
      build: "A drawn bag that swells on her spring in 400ms.",
    },
    atlas: {
      headline: "A crane that lowers its hook, then lifts your crate.",
      build: "A drawn gantry, with a hook and crate that move in 500ms.",
    },
  },
  "anuime-tag-input": {
    kira: {
      headline: "Violet tags set in a dark well.",
      build: "42px tags with 5px corners.",
    },
    mochi: {
      headline: "Round sweets in pink, lavender and cream.",
      build: "42px round tags that pop in on her spring.",
    },
    atlas: {
      headline: "Luggage labels with a punched hole.",
      build: "42px labels with two corners clipped.",
    },
  },
  "anuime-rating": {
    kira: {
      headline: "Five cuts, filled in violet.",
      build: "9 by 42px cuts leaning 17°.",
    },
    mochi: {
      headline: "Five pearls that bloom.",
      build: "36px blooms that hop when you point at them.",
    },
    atlas: {
      headline: "Five girders, lit up as they take the weight.",
      build: "38px girders that rise 3px when you point at them.",
    },
  },
} as const satisfies Record<string, Record<"kira" | "mochi" | "atlas", Note>>;

export function isRebuilt(item: string): item is keyof typeof rebuiltNotes {
  return Object.hasOwn(rebuiltNotes, item);
}
