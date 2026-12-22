export const characterIds = ["kira", "mochi", "atlas"] as const;

export type CharacterId = (typeof characterIds)[number];
export type Density = "compact" | "comfortable" | "spacious";
export type MotionLevel = "still" | "calm" | "expressive";

export type CharacterSystem = {
  id: CharacterId;
  name: string;
  adjective: string;
  themeName: string;
  role: string;
  tagline: string;
  description: string;
  bestFor: string[];
  accent: string;
  glow: string;
  story: string;
  silhouette: string;
  keyArt: { webp: string; alt: string };
  tokens: { surface: string; radius: string; motion: string };
  motifLaws: {
    artifact: string;
    geometry: string;
    carrier: string;
  }[];
  boardCaption: string;
  specialty: {
    name: string;
    invocation: string;
    promise: string;
    mechanics: string[];
    signatureComponent: "checkbox" | "switch" | "progress";
    designBible?: { webp: string };
  };
};

export const characterSystems: Record<CharacterId, CharacterSystem> = {
  kira: {
    id: "kira",
    name: "Kira",
    adjective: "Incisive",
    themeName: "Black lacquer / White and silver",
    role: "Blade-light system",
    tagline: "Light lives in lines.",
    description: "Black lacquer, silver edges, one violet light, and a single 17° cut.",
    bestFor: ["Decisive action", "Keyboard flows", "High-signal states"],
    accent: "#8b5cf6",
    glow: "#a78bfa",
    story:
      "Kira converts seven artifacts from the board into repeatable geometry. Workhorse controls stay abstract; blade-light appears only while the system waits, transitions, or confirms.",
    silhouette:
      "Chevron, kite, circuit node, strap-buckle, collar ring, fringe diagonal, and light shard.",
    keyArt: {
      webp: "/characters/cast/kira1.webp",
      alt: "Kira, a swordswoman with black hair tied back, kneeling in a black coat with violet and silver edges, her sheathed katana Hikari at her side and her cybernetic right arm raised.",
    },
    tokens: {
      surface: "White and silver / black lacquer",
      radius: "3–8px hard-soft ladder",
      motion: "250–500ms cut; 120ms on small controls",
    },
    motifLaws: [
      { artifact: "Hairpin", geometry: "Open chevron", carrier: "Checkbox check" },
      { artifact: "Earring", geometry: "Outlined kite", carrier: "Slider thumb" },
      { artifact: "Circuit", geometry: "Node line", carrier: "Progress and status" },
      { artifact: "Strap", geometry: "Buckle frame", carrier: "Switch and toggle" },
      { artifact: "Collar", geometry: "Ring + stem", carrier: "Focus trace" },
      { artifact: "Fringe", geometry: "114° diagonal", carrier: "Skeleton sweep" },
      { artifact: "Light shard", geometry: "−18° fragment", carrier: "Toast and error" },
    ],
    boardCaption:
      "Violet is kept for lines, focus and state. The same geometry sits on white by day and on black lacquer at night.",
    specialty: {
      name: "Blade Trace",
      invocation: "A perimeter trace settles into the collar ring and stem.",
      promise:
        "Focus is precise and visible without turning the workhorse control into character illustration.",
      mechanics: [
        "Keyboard-first command paths",
        "One visually dominant next action",
        "Fast focus transitions without decorative delay",
      ],
      signatureComponent: "checkbox",
      designBible: { webp: "/characters/concepts/kira-weapon-sheet.webp" },
    },
  },
  mochi: {
    id: "mochi",
    name: "Mochi",
    adjective: "Gracious",
    themeName: "Cream and sakura / Indigo sky",
    role: "Bloom-orbit system",
    tagline: "Warmth is feedback.",
    description:
      "Cream or indigo, sakura and lavender, round puffed shapes, and springs that settle.",
    bestFor: ["Guided flows", "Gentle recovery", "Considered feedback"],
    accent: "#c05c86",
    glow: "#c7b8ea",
    story:
      "Mochi translates atelier artifacts into a restrained system that is gracious, never sweet. Ornament always carries state, structure, or feedback.",
    silhouette: "Clasp, pearl, crescent, star, ribbon, drape, and veil.",
    keyArt: {
      webp: "/characters/cast/mochi1.webp",
      alt: "Mochi, a dream mage with pink-to-lavender hair in two buns, walking with her eyes closed in a sakura and cream robe, holding the crescent-moon staff Luminelle.",
    },
    tokens: {
      surface: "Cream and sakura / indigo sky",
      radius: "5–14px measured curves",
      motion: "320–600ms spring; 2.6s ambient bloom",
    },
    motifLaws: [
      { artifact: "Clasp", geometry: "Gold bar frame", carrier: "Switch and toggle" },
      { artifact: "Pearl", geometry: "Strung bead", carrier: "Progress and status" },
      { artifact: "Crescent", geometry: "Subtractive moon", carrier: "Menu marker" },
      { artifact: "Star", geometry: "Four-point sparkle", carrier: "Toast and error" },
      { artifact: "Ribbon", geometry: "Parallel lavender rules", carrier: "Table and separator" },
      { artifact: "Drape", geometry: "Settling curve", carrier: "Surface radius" },
      { artifact: "Veil", geometry: "Localized radial wash", carrier: "Focus bloom" },
    ],
    boardCaption:
      "Sakura carries dark plum text and lavender supports it. Night is an indigo sky, never black.",
    specialty: {
      name: "Pearl Clasp",
      invocation: "A lavender-rimmed pearl seats inside a soft rectangular clasp.",
      promise:
        "The switch carries two board artifacts with no mascot styling or decorative excess.",
      mechanics: [
        "Contextual help beside the active task",
        "Friendly error recovery and empty states",
        "Optional micro-rewards that respect reduced motion",
      ],
      signatureComponent: "switch",
      designBible: { webp: "/characters/concepts/mochi-weapon-sheet.webp" },
    },
  },
  atlas: {
    id: "atlas",
    name: "Atlas",
    adjective: "Engineered",
    themeName: "Pale steel / Graphite",
    role: "HUD-assembly system",
    tagline: "Selection is a structural event.",
    description:
      "Graphite or pale steel plates, a blue fill, a cyan signal, and joints that drop and lock.",
    bestFor: ["Dense systems", "Structured data", "Inspectable hierarchy"],
    accent: "#215db5",
    glow: "#5ad1e6",
    story:
      "Atlas turns the board’s mechanical artifacts into structural carriers. Every line must dock, measure, frame, segment, or survey.",
    silhouette:
      "Buckle, strap band, panel bracket, survey diamond, lens bezel, beam, and core ring.",
    keyArt: {
      webp: "/characters/cast/atlas1.webp",
      alt: "Atlas, a broad-shouldered engineer with a short beard and a glowing mechanical arm, swinging the Gridforge hammer over his shoulder.",
    },
    tokens: {
      surface: "Pale steel / graphite",
      radius: "2–9px structural ladder",
      motion: "280–500ms drop and lock; 180ms dock",
    },
    motifLaws: [
      { artifact: "Buckle", geometry: "Pronged frame", carrier: "Switch and toggle" },
      { artifact: "Strap", geometry: "Segmented band", carrier: "Progress and tabs" },
      { artifact: "Panel", geometry: "Corner brackets", carrier: "Focus and dialog" },
      { artifact: "Grid", geometry: "Survey diamond", carrier: "Status and menus" },
      { artifact: "Lens", geometry: "Double-frame bezel", carrier: "Input and tooltip" },
      { artifact: "Beam", geometry: "76° paired ray", carrier: "Skeleton sweep" },
      { artifact: "Core", geometry: "Ring + powered point", carrier: "Slider and badge" },
    ],
    boardCaption:
      "Blue is drawn on pale steel, and cyan lights graphite plates at night. Ornament without a load-bearing job is forbidden.",
    specialty: {
      name: "Segmented Strap",
      invocation: "Ten measured segments expose progress as structure.",
      promise:
        "The progress component translates the strap band directly into an inspectable, accessible status.",
      mechanics: [
        "Inspectable hierarchy and progressive disclosure",
        "Dense data that preserves scanning rhythm",
        "Composable layout modules with predictable alignment",
      ],
      signatureComponent: "progress",
      designBible: { webp: "/characters/concepts/atlas-weapon-sheet.webp" },
    },
  },
};

export function isCharacterId(value: string): value is CharacterId {
  return characterIds.some((id) => id === value);
}
