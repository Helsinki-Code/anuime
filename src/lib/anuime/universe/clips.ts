import type {
  AnimationClipSpec,
  CharacterId,
  ClipCategory,
  PerformerState,
  ReviewStatus,
} from "./types";

/**
 * The 30-clip authored inventory per character (2.5 plan, section 4).
 *
 * Each entry is the production brief for one Blender clip. Until the authored clip ships in
 * the GLB, `runtimeClip` points at the closest of the nine shared clips in today's models, so
 * the runtime, Studio's Character Director and tests already work against the final list.
 */
type Brief = readonly [
  category: ClipCategory,
  label: string,
  state: PerformerState,
  runtimeClip: string,
  seconds: number,
  loop?: boolean,
];

/** Category quotas from the plan: 4 + 3 + 5 + 6 + 3 + 3 + 3 + 3 = 30. */
export const clipQuota: Record<ClipCategory, number> = {
  idle: 4,
  greeting: 3,
  reaction: 5,
  ui: 6,
  weapon: 3,
  signature: 3,
  celebration: 3,
  transition: 3,
};

const briefs: Record<CharacterId, readonly Brief[]> = {
  kira: [
    ["idle", "Guard stance breathing", "idle", "idle", 4.2, true],
    ["idle", "Thumb on the katana guard", "idle", "idle", 5, true],
    ["idle", "Scans the skyline", "idle", "attention", 6, true],
    ["idle", "Rain shake-off", "idle", "idle", 3.5, true],
    ["greeting", "Studies, then nods", "greeting", "greeting", 2.2],
    ["greeting", "Rooftop landing entrance", "greeting", "greeting", 2.6],
    ["greeting", "Half-turn acknowledgement", "greeting", "greeting", 1.6],
    ["reaction", "Brief satisfied smile", "success", "confirmation", 1.4],
    ["reaction", "Narrowed focus", "attention", "attention", 1.2],
    ["reaction", "Turns toward movement", "attention", "attention", 0.9],
    ["reaction", "Quiet frustration", "recovery", "recovery", 1.6],
    ["reaction", "Raised brow", "attention", "attention", 1],
    ["ui", "Points to a control", "interaction", "attention", 1.3],
    ["ui", "Traces a focused input", "interaction", "loading", 1.8],
    ["ui", "Confirms a submit", "interaction", "confirmation", 1.1],
    ["ui", "Waits on loading", "interaction", "loading", 2.6, true],
    ["ui", "Reads an error", "recovery", "recovery", 1.9],
    ["ui", "Considers an empty state", "interaction", "empty", 2.8],
    ["weapon", "Draw Hikari", "interaction", "action", 1.1],
    ["weapon", "Inspect the edge", "interaction", "action", 2.4],
    ["weapon", "Sheathe", "interaction", "confirmation", 0.9],
    ["signature", "Signal Cut", "signature", "action", 2.8],
    ["signature", "Signal Cut, quick", "signature", "action", 1.4],
    ["signature", "Signal Cut, finisher", "signature", "action", 3.4],
    ["celebration", "Hair brush after the cut", "success", "confirmation", 1.6],
    ["celebration", "Blade salute", "success", "confirmation", 1.8],
    ["celebration", "Steady recovery breath", "recovery", "recovery", 1.9],
    ["transition", "Step aside for content", "departure", "farewell", 1.2],
    ["transition", "Turn to the next world", "departure", "farewell", 1.5],
    ["transition", "Vanish into rain", "departure", "farewell", 1.65],
  ],
  mochi: [
    ["idle", "Floating sway", "idle", "idle", 4.2, true],
    ["idle", "Plays with orbiting pearls", "idle", "idle", 5, true],
    ["idle", "Head tilt, curious", "idle", "attention", 3, true],
    ["idle", "Staff twirl doodle", "idle", "loading", 4.5, true],
    ["greeting", "Excited wave", "greeting", "greeting", 1.8],
    ["greeting", "Drifts down on a pearl", "greeting", "greeting", 2.6],
    ["greeting", "Peek and giggle", "greeting", "greeting", 1.5],
    ["reaction", "Delighted clap", "success", "confirmation", 1.2],
    ["reaction", "Leans in to inspect", "attention", "attention", 1.4],
    ["reaction", "Pout after a mistake", "recovery", "recovery", 1.6],
    ["reaction", "Surprised hop", "attention", "attention", 0.95],
    ["reaction", "Accessories wobble out of control", "recovery", "recovery", 1.9],
    ["ui", "Offers a pearl to an input", "interaction", "attention", 1.4],
    ["ui", "Blows a bubble cursor", "interaction", "loading", 1.8],
    ["ui", "Celebrates a submit", "interaction", "confirmation", 1.1],
    ["ui", "Juggles pearls while loading", "interaction", "loading", 2.6, true],
    ["ui", "Sweeps up fading sparkles", "recovery", "recovery", 1.9],
    ["ui", "Plants a dream in an empty state", "interaction", "empty", 2.8],
    ["weapon", "Summon Luminelle", "interaction", "action", 1.2],
    ["weapon", "Staff spin showcase", "interaction", "action", 2.2],
    ["weapon", "Stow staff in a sparkle", "interaction", "confirmation", 0.9],
    ["signature", "Dream Cache", "signature", "action", 3],
    ["signature", "Dream Cache, small wish", "signature", "action", 1.5],
    ["signature", "Dream Cache, grand bloom", "signature", "action", 3.6],
    ["celebration", "Twirl and bloom", "success", "confirmation", 1.7],
    ["celebration", "Confetti toss", "success", "confirmation", 1.5],
    ["celebration", "Relieved sigh and smile", "recovery", "recovery", 1.9],
    ["transition", "Floats aside for content", "departure", "farewell", 1.3],
    ["transition", "Waves into another world", "departure", "farewell", 1.6],
    ["transition", "Dissolves into pearls", "departure", "farewell", 1.65],
  ],
  atlas: [
    ["idle", "Weight shift, arms relaxed", "idle", "idle", 4.2, true],
    ["idle", "Adjusts the gauntlet", "idle", "idle", 4.5, true],
    ["idle", "Arms crossed, thinking", "idle", "attention", 5, true],
    ["idle", "Checks a wrist readout", "idle", "loading", 3.6, true],
    ["greeting", "Approving nod", "greeting", "greeting", 1.5],
    ["greeting", "Steps off the lift", "greeting", "greeting", 2.6],
    ["greeting", "Two-finger salute", "greeting", "greeting", 1.4],
    ["reaction", "Subtle approving nod", "success", "confirmation", 1.1],
    ["reaction", "Raised eyebrow at an error", "attention", "attention", 1.2],
    ["reaction", "Inspects from another angle", "attention", "attention", 1.8],
    ["reaction", "Exhale and recalculate", "recovery", "recovery", 1.6],
    ["reaction", "Dry half-smile", "success", "confirmation", 1],
    ["ui", "Projects a blueprint at a control", "interaction", "attention", 1.4],
    ["ui", "Scans a field", "interaction", "loading", 1.8],
    ["ui", "Locks a submit", "interaction", "confirmation", 1.1],
    ["ui", "Assembles while loading", "interaction", "loading", 2.6, true],
    ["ui", "Runs a diagnostic on an error", "recovery", "recovery", 1.9],
    ["ui", "Measures an empty bay", "interaction", "empty", 2.8],
    ["weapon", "Gauntlet unfolds", "interaction", "action", 1.2],
    ["weapon", "Hammer transformation", "interaction", "action", 2.2],
    ["weapon", "Hammer folds back", "interaction", "confirmation", 0.9],
    ["signature", "Gridforge Assembly", "signature", "action", 3.2],
    ["signature", "Gridforge, single panel", "signature", "action", 1.5],
    ["signature", "Gridforge, full dashboard", "signature", "action", 3.8],
    ["celebration", "Hammer rests on shoulder", "success", "confirmation", 1.6],
    ["celebration", "Blueprint stamp of approval", "success", "confirmation", 1.5],
    ["celebration", "Repairs and steps back", "recovery", "recovery", 1.9],
    ["transition", "Steps aside for content", "departure", "farewell", 1.2],
    ["transition", "Boards the lift", "departure", "farewell", 1.6],
    ["transition", "Powers down", "departure", "farewell", 1.65],
  ],
};

const slug = (value: string) =>
  value
    .toLowerCase()
    .replaceAll(/[^a-z0-9]+/g, "-")
    .replaceAll(/^-|-$/g, "");

/** Default phase split; authored clips replace it with their own timings. */
const phasesFor = (category: ClipCategory) =>
  category === "idle"
    ? { anticipation: 0, movement: 1, impact: 1, followThrough: 1 }
    : category === "signature" || category === "weapon"
      ? { anticipation: 0.18, movement: 0.42, impact: 0.55, followThrough: 0.8 }
      : { anticipation: 0.12, movement: 0.45, impact: 0.6, followThrough: 0.82 };

function inventory(character: CharacterId): AnimationClipSpec[] {
  const status: ReviewStatus = "placeholder";
  return briefs[character].map(([category, label, state, runtimeClip, seconds, loop]) => ({
    id: `${character}.${category}.${slug(label)}`,
    character,
    category,
    label,
    state,
    loop: Boolean(loop),
    durationSeconds: seconds,
    phases: phasesFor(category),
    runtimeClip,
    status,
  }));
}

export const clipInventory: Record<CharacterId, readonly AnimationClipSpec[]> = {
  kira: inventory("kira"),
  mochi: inventory("mochi"),
  atlas: inventory("atlas"),
};

/** Pick the clip for a performer state, preferring authored clips over placeholders. */
export function clipForState(
  character: CharacterId,
  state: PerformerState,
  variant = 0,
): AnimationClipSpec | null {
  const matches = clipInventory[character].filter((clip) => clip.state === state);
  if (!matches.length) return null;
  const authored = matches.filter((clip) => clip.status === "approved");
  const pool = authored.length ? authored : matches;
  return pool[Math.abs(variant) % pool.length] ?? null;
}
