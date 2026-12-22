/**
 * What each rebuilt component looks like and how it moves, one line per character.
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
  "anuime-tabs": {
    kira: {
      headline: "A cut underlines the open tab.",
      build: "A 4px violet cut leaning 17° that grows out in 200ms.",
    },
    mochi: {
      headline: "The open tab joins its page, and its pearl lights up.",
      build: "58px tabs with 28px tops, on her spring.",
    },
    atlas: {
      headline: "Folder plates. The open one stands 5px higher.",
      build: "An 11px clipped corner that rises in 280ms.",
    },
  },
  "anuime-breadcrumb": {
    kira: {
      headline: "A thin cut between each step.",
      build: "1.5 by 18px violet cuts leaning 17°.",
    },
    mochi: {
      headline: "A crescent moon between each step.",
      build: "20px moons, and the page you are on in bold.",
    },
    atlas: {
      headline: "Plates joined by short pipes.",
      build: "44px plates, 20px pipes, and the last plate in blue.",
    },
  },
  "anuime-pagination": {
    kira: {
      headline: "The page you are on sits on a leaning violet plate.",
      build: "28 by 36px plate leaning 17°.",
    },
    mochi: {
      headline: "The page you are on floats up inside a pearl.",
      build: "A 52px pearl on her spring.",
    },
    atlas: {
      headline: "Square plates. The page you are on is bolted down.",
      build: "46px plates with a bolt in each corner.",
    },
  },
  "anuime-accordion": {
    kira: {
      headline: "One violet line that tilts when the row opens.",
      build: "A 2px line that turns 17° in 240ms.",
    },
    mochi: {
      headline: "Round puffs, each with a pearl that blooms when opened.",
      build: "30px corners and a 34px bloom.",
    },
    atlas: {
      headline: "Stacked plates with a cross that turns to close.",
      build: "A 3px cross that turns 135° in 360ms.",
    },
  },
  "anuime-sidebar": {
    kira: {
      headline: "A violet cut slides to the page you are on.",
      build: "A 3 by 22px cut on a lacquer panel.",
    },
    mochi: {
      headline: "A pearl rolls to the page you are on.",
      build: "A 16px pearl in a 32px puff.",
    },
    atlas: {
      headline: "A bracket locks onto the page you are on.",
      build: "A 4px bracket on 48px plates.",
    },
  },
  "anuime-stepper": {
    kira: {
      headline: "Discs joined by a line that turns violet as you go.",
      build: "38px discs with a tick in each finished one.",
    },
    mochi: {
      headline: "Each finished step blooms.",
      build: "44px blooms joined by a dotted thread.",
    },
    atlas: {
      headline: "Each finished step seats its bolt, and the pipe between fills.",
      build: "36px bolts that turn half way round.",
    },
  },
  "anuime-toast": {
    kira: {
      headline: "A lacquer slip with one leaning cut in the colour of the news.",
      build: "It slides up 14px in 300ms, bottom right.",
    },
    mochi: {
      headline: "A round puff with a pearl that says how it went.",
      build: "It bounces in from the top right in 320ms.",
    },
    atlas: {
      headline: "A plate that docks at the bottom right.",
      build: "A 4px live edge and a 36px bolt.",
    },
  },
  "anuime-spinner": {
    kira: { headline: "A thin ring with one violet arc.", build: "One turn every 0.9s." },
    mochi: { headline: "Five pearls circling, bigger in front.", build: "One turn every 2.6s." },
    atlas: { headline: "A ratchet that clicks round.", build: "12 clicks every 1.5s." },
  },
  "anuime-tooltip": {
    kira: { headline: "A plain slip above the control.", build: "It rises 8px in 300ms." },
    mochi: {
      headline: "A thought bubble with one small bubble under it.",
      build: "28px corners, on her spring.",
    },
    atlas: {
      headline: "A callout on a leader line, like a drawing.",
      build: "A 2px line, 26px out from the part.",
    },
  },
  "anuime-alert": {
    kira: {
      headline: "A tinted row with one leaning cut.",
      build: "A 4 by 24px cut and a 12% tint.",
    },
    mochi: {
      headline: "A round puff with a ringed pearl.",
      build: "A 40px pearl with a 3px ring in the tone's colour.",
    },
    atlas: {
      headline: "A plate with a painted edge and a bolt.",
      build: "A 6px edge. A fault tints the whole plate.",
    },
  },
  "anuime-skeleton": {
    kira: {
      headline: "Static where the words will be.",
      build: "Grain that shifts twice a second.",
    },
    mochi: { headline: "Soft pink static.", build: "Larger grain that drifts over 2.6s." },
    atlas: {
      headline: "A drawing of the part, filling in.",
      build: "Dashed outlines that fill in 1.1s, every 1.8s.",
    },
  },
  "anuime-badge": {
    kira: { headline: "A small plate leaning 17°.", build: "26px tall, tinted 15%." },
    mochi: { headline: "A puff with a coloured dot.", build: "32px tall with an 11px dot." },
    atlas: { headline: "A plate clipped at two corners.", build: "26px tall with 6px clips." },
  },
  "anuime-empty-state": {
    kira: {
      headline: "Her closed eye in a lacquer disc.",
      build: "A 68px disc with a 1.5px silver rim.",
    },
    mochi: { headline: "An empty bowl, waiting for pearls.", build: "160 by 70px." },
    atlas: {
      headline: "A wall that is only drawn so far.",
      build: "Five dashed blocks on a ground line.",
    },
  },
  "anuime-dialog": {
    kira: {
      headline: "The window is cut open along her blade's angle.",
      build: "8px corners, a lacquer edge, and a 240ms cut.",
    },
    mochi: {
      headline: "A soft card springs open, tied with a lavender bow.",
      build: "30px corners, a drawn bow, and a 320ms spring.",
    },
    atlas: {
      headline: "Two steel doors slide shut to make the window.",
      build: "Square plates that meet in the middle, with a blue bar on top.",
    },
  },
  "anuime-alert-dialog": {
    kira: {
      headline: "The question is cut open, and the safe answer has focus.",
      build: "8px corners, a 240ms cut, and a red answer only when it deletes.",
    },
    mochi: {
      headline: "The question springs open under a bow, with the safe answer first.",
      build: "30px corners, round buttons, and a 320ms spring.",
    },
    atlas: {
      headline: "Two doors meet around the question, under an amber bar.",
      build: "Square plates, a warning bar on top, and buttons of the same size.",
    },
  },
  "anuime-sheet": {
    kira: {
      headline: "The panel's edge leans like a drawn blade.",
      build: "A lacquer panel with a sloped edge, in 240ms.",
    },
    mochi: {
      headline: "The panel rolls out like the end of a sleeve, with a pink hem.",
      build: "A round leading edge and a 14px hem.",
    },
    atlas: {
      headline: "The panel pulls out like a workshop drawer.",
      build: "A square steel panel with a 14px side plate.",
    },
  },
  "anuime-drawer": {
    kira: {
      headline: "A lacquer panel rises with a thin bright edge.",
      build: "A straight top edge, in 240ms. The side ones lean.",
    },
    mochi: {
      headline: "A soft panel rises with round shoulders and a pink hem.",
      build: "30px top corners and a 14px hem.",
    },
    atlas: {
      headline: "A steel drawer pulls out from the edge.",
      build: "A square panel with a 14px plate along the front.",
    },
  },
  "anuime-command-palette": {
    kira: {
      headline: "A cut opens a lacquer bar, with violet under the row you are on.",
      build: "46px rows, 8px corners, and a thin line under the search.",
    },
    mochi: {
      headline: "A pillow opens with a round search bar and soft rows.",
      build: "30px corners and round rows, with a pink wash on the one you are on.",
    },
    atlas: {
      headline: "A stack of plates, and the row you are on turns blue.",
      build: "Square 46px plates, 2px apart, under a steel search bar.",
    },
  },
  "anuime-table": {
    kira: {
      headline: "A lacquer panel ruled with hairlines.",
      build: "8px corners and a flat line beside each level.",
    },
    mochi: {
      headline: "A soft card ruled with dots, and levels counted in pearls.",
      build: "30px corners and five pearls a row.",
    },
    atlas: {
      headline: "Rows are steel plates, stacked with a gap.",
      build: "Square plates 3px apart, with a wear bar beside each level.",
    },
  },
  "anuime-data-table": {
    kira: {
      headline: "A lacquer panel ruled with hairlines, sorted from its headings.",
      build: "8px corners and 48px headings you can press.",
    },
    mochi: {
      headline: "A soft card ruled with dots, sorted from its headings.",
      build: "30px corners and 48px headings you can press.",
    },
    atlas: {
      headline: "Steel plates that restack when you sort.",
      build: "Square plates 3px apart and 48px headings.",
    },
  },
  "anuime-progress": {
    kira: {
      headline: "The line is a cut, with a slanted end.",
      build: "A 6px line, or a dial of 40 marks.",
    },
    mochi: {
      headline: "Pearls light up one by one, or the moon fills.",
      build: "Ten pearls in two colors, or a drawn moon.",
    },
    atlas: {
      headline: "Ten plates lock in, or a needle climbs a gauge.",
      build: "Plates 3px apart, or a gauge with 21 ticks.",
    },
  },
  "anuime-avatar": {
    kira: {
      headline: "A round picture with a bright metal edge.",
      build: "A circle with a 2px edge, overlapping in groups.",
    },
    mochi: {
      headline: "A round picture set in a soft white ring.",
      build: "A circle with a 4px ring, overlapping in groups.",
    },
    atlas: {
      headline: "A square picture, bolted side by side.",
      build: "Square plates 3px apart. They never overlap.",
    },
  },
  "anuime-bar-chart": {
    kira: {
      headline: "Bars with slanted tops, and violet on the one you are on.",
      build: "A clean cut across each bar.",
    },
    mochi: {
      headline: "Stacks of pearls, pink on the day you are on.",
      build: "Up to eight pearls a stack.",
    },
    atlas: {
      headline: "Stacks of blocks, with a dashed limit to stay under.",
      build: "Ten blocks a stack, amber above the limit.",
    },
  },
  "anuime-profile-card": {
    kira: {
      headline: "A lacquer card with a bright metal edge.",
      build: "8px corners and a full-width button.",
    },
    mochi: {
      headline: "A pillow card with a round button.",
      build: "30px corners on a pink wash.",
    },
    atlas: {
      headline: "A steel plate with a large condensed name.",
      build: "Square corners and a plate button.",
    },
  },
  "anuime-carousel": {
    kira: {
      headline: "Each card has a cut near its edge that opens when you point at it.",
      build: "8px corners and a 17 degree cut.",
    },
    mochi: {
      headline: "Pillow cards, each with a pearl that hops when you point at it.",
      build: "30px corners and one pearl a card.",
    },
    atlas: {
      headline: "Steel plates in a row, with a bar that lights when you point at one.",
      build: "Square plates 3px apart.",
    },
  },
  "anuime-metric-card": {
    kira: {
      headline: "A lacquer card with a sharp line along the bottom.",
      build: "8px corners and one 2px line.",
    },
    mochi: {
      headline: "A pillow card, with the days strung like pearls.",
      build: "30px corners and a soft curve with a pearl for each number.",
    },
    atlas: {
      headline: "A steel plate with a big number over a row of blocks.",
      build: "A 58px condensed number, and the newest block lit.",
    },
  },
  "anuime-timeline-flow": {
    kira: {
      headline: "Each step is a short cut on a thin line.",
      build: "17 degree marks, violet once they are done.",
    },
    mochi: {
      headline: "A page from a notebook, with a pearl for each line.",
      build: "Ruled lines, a lavender spine, and round pearls.",
    },
    atlas: {
      headline: "Bolts on a rail, turned once they are done.",
      build: "A 6px rail with a bolt for each step.",
    },
  },
  "anuime-aspect-ratio": {
    kira: {
      headline: "A thin silver frame around the picture.",
      build: "A 1.5px drawn rim, 8px corners, and the picture filling it.",
    },
    mochi: {
      headline: "A soft mount, like a photo in an album.",
      build: "A 10px mount with 28px corners outside and 20px inside.",
    },
    atlas: {
      headline: "The picture sits in a plate, held at two corners.",
      build: "An 8px plate edge and two 26px brackets, 3px thick.",
    },
  },
  "anuime-card": {
    kira: {
      headline: "A lacquer plate with a silver rim. One violet cut marks the small line on top.",
      build: "8px corners, a 1.5px rim, and a 3px cut leaning 17°.",
    },
    mochi: {
      headline: "A soft pillow with a pearl beside the small line on top.",
      build: "28px corners, a soft shadow, and a 14px pearl.",
    },
    atlas: {
      headline: "A bolted plate with one clipped corner and a cyan tab.",
      build: "A 14px clip, three bolts, and a 12 by 4px tab.",
    },
  },
  "anuime-collapsible": {
    kira: {
      headline: "A short violet line tips into a cut as it opens.",
      build: "A 14 by 2px line that leans 17° in 240ms.",
    },
    mochi: {
      headline: "A pearl swells as it opens.",
      build: "A 16px pearl that grows by 40% on her spring.",
    },
    atlas: {
      headline: "A blue pointer drops and locks as it opens.",
      build: "A 7px pointer that turns 90° in 320ms.",
    },
  },
  "anuime-context-menu": {
    kira: {
      headline: "A sharp sheet drops where you right-click.",
      build: "It opens at the pointer in 240ms, with rows 44px tall.",
    },
    mochi: {
      headline: "A soft sheet springs open where you press.",
      build: "28px corners and rows 50px tall.",
    },
    atlas: {
      headline: "Steel rows stack up where you right-click.",
      build: "Rows 46px tall with a 2px seam between them.",
    },
  },
  "anuime-field": {
    kira: {
      headline: "A quiet label over the control, with the note under it.",
      build: "A 15px label, an 8px gap, and a note at 14px.",
    },
    mochi: {
      headline: "The label and note tuck in a little, in line with her round boxes.",
      build: "Both move in by 6px.",
    },
    atlas: { headline: "A strong label over a bolted well.", build: "A 15px label at weight 600." },
  },
  "anuime-hover-card": {
    kira: {
      headline: "A sharp sheet with a violet cut on its top edge.",
      build: "272px wide, 8px corners, opening in 240ms.",
    },
    mochi: {
      headline: "A soft cloud with one pearl under it, pointing at the button.",
      build: "A 12px pearl and 28px corners.",
    },
    atlas: {
      headline: "A steel sheet with a cyan rail down one side.",
      build: "Square corners and a 4px rail.",
    },
  },
  "anuime-input-group": {
    kira: {
      headline: "The icon sits inside her thin silver box.",
      build: "A 1.5px rim that turns violet while you type.",
    },
    mochi: {
      headline: "The icon floats in her round box.",
      build: "A 28px round box with 20px of space before the icon.",
    },
    atlas: {
      headline: "The icon or unit has its own steel block, welded to the box.",
      build: "The block runs the full height of the box.",
    },
  },
  "anuime-kbd": {
    kira: {
      headline: "A small lacquer key with a heavier lower edge.",
      build: "28px tall, 5px corners, and a 3px lower rim.",
    },
    mochi: {
      headline: "A round key with lavender under it.",
      build: "30px tall, fully round, on a 3px lavender step.",
    },
    atlas: { headline: "A square steel key.", build: "30px tall with a 3px lower edge." },
  },
  "anuime-menubar": {
    kira: {
      headline: "A lacquer bar. The menu you point at takes a violet tint.",
      build: "52px tall, with names 44px tall.",
    },
    mochi: {
      headline: "A soft pill of a bar with pink under the open menu.",
      build: "28px corners outside and 22px inside.",
    },
    atlas: {
      headline: "A steel bar. The open menu turns blue.",
      build: "Square, with 3px between the bar and its keys.",
    },
  },
  "anuime-navigation-menu": {
    kira: {
      headline: "A violet cut draws itself under the link.",
      build: "A 3px line leaning 17° that draws in 200ms.",
    },
    mochi: {
      headline: "A pink cushion sits under the link.",
      build: "24px corners, filling in 250ms.",
    },
    atlas: {
      headline: "The page you are on is a solid blue plate.",
      build: "Square plates 46px tall.",
    },
  },
  "anuime-popover": {
    kira: {
      headline: "A sharp sheet opens under its button.",
      build: "304px wide, 8px corners, opening in 240ms.",
    },
    mochi: {
      headline: "A soft sheet springs open under its button.",
      build: "28px corners and 24px of space inside.",
    },
    atlas: {
      headline: "A steel sheet with a cyan rail along its top.",
      build: "Square corners and a 4px rail.",
    },
  },
  "anuime-scroll-area": {
    kira: {
      headline: "A hairline scroll handle.",
      build: "A handle 4px wide that turns violet when you point at it.",
    },
    mochi: {
      headline: "A round pink scroll handle.",
      build: "A handle 12px wide that stops short of the round corners.",
    },
    atlas: {
      headline: "A steel handle in its own channel.",
      build: "A square handle 8px wide in a 16px channel.",
    },
  },
  "anuime-separator": {
    kira: {
      headline: "One line, cut once.",
      build: "A 1px line and a 3px violet cut leaning 17°.",
    },
    mochi: { headline: "A fine line carrying one pearl.", build: "A 1px line and a 12px pearl." },
    atlas: {
      headline: "A steel seam held by one bolt.",
      build: "A 3px seam and a 16px six-sided bolt.",
    },
  },
  "anuime-toggle": {
    kira: {
      headline: "The cut beside the word turns violet, and so does the rim.",
      build: "44px tall with a 3px cut leaning 17°.",
    },
    mochi: {
      headline: "A pearl lights up and a rose ring closes round it.",
      build: "50px tall, fully round, with a 2.5px ring.",
    },
    atlas: {
      headline: "A bolt turns half way round and a cyan light comes on.",
      build: "46px tall with a 3px light along the bottom.",
    },
  },
  "anuime-toolbar": {
    kira: {
      headline: "A lacquer bar with keys that tint violet.",
      build: "52px tall, with keys 44px tall.",
    },
    mochi: {
      headline: "A pillow full of soft keys.",
      build: "28px corners outside and 22px inside.",
    },
    atlas: { headline: "Steel keys set in a plate.", build: "Square keys with a 3px gap." },
  },
  "anuime-typography": {
    kira: {
      headline: "Tight, sharp headings over quiet grey text.",
      build: "Headings at weight 650, drawn in by 0.025em.",
    },
    mochi: {
      headline: "Round, warm headings with room between the lines.",
      build: "Headings at weight 700 and text at 1.75 line height.",
    },
    atlas: {
      headline: "Tall, narrow headings, like lettering on a hull.",
      build: "Barlow Condensed at weight 700, up to 44px.",
    },
  },
  "anuime-switch": {
    kira: {
      headline: "Her eye opens as the violet line pulls tight.",
      build: "An 88 by 44px track. The disc crosses in 240ms.",
    },
    mochi: {
      headline: "Slide the sun across and it becomes a moon.",
      build: "An 88 by 44px pill. The sky darkens while the sun crosses in 500ms.",
    },
    atlas: {
      headline: "A steel bolt slides home into its socket.",
      build: "A 92 by 44px housing. The bolt travels 30px in 280ms.",
    },
  },
} as const satisfies Record<string, Record<"kira" | "mochi" | "atlas", Note>>;
