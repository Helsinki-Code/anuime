import { getRegistryItem } from "./repository.js";
import type { CharacterId, ReviewResult, ReviewViolation } from "./schema.js";
import { ReviewResultSchema } from "./schema.js";

// workhorse: everyday components. expressive: loaders, reveals, success and empty
// states, where a character's power may animate. waiting: generic waiting
// indicators (spinner, skeleton, loading button) that must animate to do their
// job but otherwise follow every workhorse rule.
type ReviewContext = "workhorse" | "expressive" | "waiting";

// Tailwind's built-in palette (bg-pink-300, text-white, hover:border-sky-500/40, ...).
// Every character forbids off-token colors, so these are as raw as a hex value.
const tailwindPaletteColor =
  /(?<![\w-])(?:bg|text|border(?:-[xytrblse])?|ring(?:-offset)?|outline|fill|stroke|from|via|to|decoration|shadow|divide|accent|caret|placeholder)-(?:(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(?:50|[1-9]00|950)|white|black)(?:\/\d+)?(?![\w-])/gu;

// Transition durations: Tailwind duration-300 / duration-[450ms], and CSS
// transition / transition-duration declarations.
const transitionDuration =
  /(?<![\w-])duration-(?:(\d+)|\[(\d*\.?\d+)(ms|s)\])(?![\w-])|(?<![\w-])transition(?:-duration)?\s*:([^;\n}]*?\d(?:ms|s)\b[^;\n}]*)/giu;

type Step = { ms: number; curve: string | undefined };

const toMs = (value: string, unit: string): number =>
  unit.toLowerCase() === "s" ? Number(value) * 1000 : Number(value);

const bezier = /cubic-bezier\(\s*([^)]+)\)/iu;

/** `cubic-bezier(.2, .8, .20, 1)` and `cubic-bezier(0.2,0.8,0.2,1)` are the same curve. */
function curveKey(value: string): string | undefined {
  const points = bezier.exec(value)?.[1];
  return points
    ?.split(/[,_]/u)
    .filter((point) => point.trim())
    .map(Number)
    .join(",");
}

/** Follow `var(--name)` to a value the same code declares, so a curve may be named once. */
function resolveLocalVariables(code: string, value: string): string {
  return value.replace(
    /var\(\s*(--[\w-]+)[^()]*(?:\([^()]*\)[^()]*)*\)/gu,
    (whole, name: string) => {
      const declared = new RegExp(
        `${name}["'\`]?\\s*:\\s*["'\`]?(cubic-bezier\\([^)]*\\))`,
        "iu",
      ).exec(code);
      return declared?.[1] ?? whole;
    },
  );
}

/** The class string or CSS block a match sits in. */
function scopeAround(code: string, index: number): string {
  const line = lineBefore(code, index);
  const quote = /["'`](?=[^"'`]*$)/u.exec(line)?.[0];
  if (quote) {
    const start = code.lastIndexOf(quote, index - 1);
    const end = code.indexOf(quote, index);
    if (end > index) return code.slice(start + 1, end);
  }
  const start = Math.max(code.lastIndexOf("{", index), code.lastIndexOf("}", index)) + 1;
  const end = code.indexOf("}", index);
  return code.slice(start, end < 0 ? undefined : end);
}

/** Every time in a transition, each with the custom curve it runs on (if any). */
function transitionSteps(code: string, match: RegExpExecArray): Step[] {
  const [, named, arbitrary, unit, declaration] = match;
  const scopeCurve = () => curveKey(resolveLocalVariables(code, scopeAround(code, match.index)));
  if (named) return [{ ms: Number(named), curve: scopeCurve() }];
  if (arbitrary) return [{ ms: toMs(arbitrary, unit ?? "ms"), curve: scopeCurve() }];
  // `opacity 200ms ease-out, transform 400ms cubic-bezier(...)`: each part keeps its own curve.
  const curveOf = (part: string) =>
    curveKey(part) ??
    (/(?<![\w-])(?:linear|ease(?:-in)?(?:-out)?|steps\()/iu.test(part) ? undefined : scopeCurve());
  return resolveLocalVariables(code, declaration ?? "")
    .split(/,(?![^(]*\))/u)
    .flatMap((part) => {
      const time = /(?<![\w.-])(\d*\.?\d+)(ms|s)\b/iu.exec(part);
      if (!time) return [];
      return [{ ms: toMs(time[1] ?? "0", time[2] ?? "ms"), curve: curveOf(part) }];
    });
}

function lineBefore(code: string, index: number): string {
  return code.slice(code.lastIndexOf("\n", index - 1) + 1, index);
}

// Multi-world components keep per-character values side by side
// (`mochi: "duration-[250ms]"`, `system === "atlas" ? ...`). A value on a line
// that names another character belongs to that character, not this one.
function scopedToOtherCharacter(code: string, index: number, character: CharacterId): boolean {
  const others = (["kira", "mochi", "atlas"] as const).filter((id) => id !== character);
  const prefix = lineBefore(code, index);
  return others.some((id) => new RegExp(`\\b${id}\\b`, "iu").test(prefix));
}

// Top of each character's radius ladder (design-spec/themes.json radiusLadderPx).
// Mochi's puffed panels reach 30px and her controls may be full pills.
const RADIUS_MAX_PX: Record<CharacterId, number> = { kira: 8, mochi: 30, atlas: 9 };

// Tailwind radius utilities scale with the character's --radius token
// (kira 5px, mochi 10px, atlas 7px). rounded-2xl (x1.8) and above overshoot every
// ladder; rounded-full is a pill unless the element is a true circle.
const radiusValue =
  /(?<![\w-])rounded(?:-[trblsexy]{1,2})?-(?:(full|2xl|3xl|4xl)|\[(\d+(?:\.\d+)?)(px|rem)\])(?![\w-])|(?:border(?:-[a-z]+)*-radius|border(?:[A-Z][a-z]+)*Radius)\s*:\s*["'`]?(\d+(?:\.\d+)?)(px|rem|%)?/giu;

/** `width:18px;height:18px` with a 50% radius is a circle, not a pill. */
function hasEqualSides(scope: string): boolean {
  const width = /(?<![\w-])width\s*:\s*([^;}]+)/iu.exec(scope)?.[1]?.trim();
  const height = /(?<![\w-])height\s*:\s*([^;}]+)/iu.exec(scope)?.[1]?.trim();
  return Boolean(width) && width === height;
}

function radiusLadderRule(character: CharacterId): Rule {
  const max = RADIUS_MAX_PX[character];
  return {
    ruleId: `${character}.radius-ladder`,
    pattern: radiusValue,
    message: `This radius is beyond ${capitalize(character)}'s radius ladder, which tops out at ${max}px for surfaces.`,
    fix: `Use a step from ${capitalize(character)}'s radius ladder (rounded-sm/md/lg/xl follow the character's --radius token, max ${max}px); keep rounded-full for true circles such as dots, avatars, or nodes.`,
    when: (code, match) => {
      const nearby = code.slice(Math.max(0, match.index - 80), match.index + match[0].length + 80);
      const isTrueCircle =
        /(?:aspect-square|\bsize-(?:\d|\[)|\bcircle\b|\bdot\b|\bnode\b|avatar|pearl|collar|circuit)/iu.test(
          nearby,
        ) || hasEqualSides(scopeAround(code, match.index));
      const [, named, arbitrary, arbitraryUnit, css, cssUnit] = match;
      if (
        named === "full" ||
        (cssUnit === "%" && Number(css) >= 50) ||
        (cssUnit !== "%" && Number(css) >= 99)
      ) {
        // Kira already reports pills through kira.no-pills. Pills are Mochi's own shape.
        return character === "atlas" && !isTrueCircle;
      }
      // Tailwind's 2xl to 4xl are 18 to 26px on Mochi's 10px --radius: inside her ladder.
      if (named) return character !== "mochi";
      const value = Number(arbitrary ?? css);
      const unit = arbitraryUnit ?? cssUnit ?? "px";
      if (unit === "%") return false;
      return (unit === "rem" ? value * 16 : value) > max;
    },
  };
}

// Kira: small controls answer in 120 to 240ms. Buttons and panels that part along the cut take
// 250 to 500ms, but only on her own curve: still, then instant, then settled.
const KIRA_MAX_TRANSITION_MS = 240;
const KIRA_CUT_MAX_MS = 500;
const KIRA_CUT_CURVE = "0.2,0.8,0.2,1";
const KIRA_CUT_ANGLE = 17;
const KIRA_LACQUER_ANGLES = new Set([165, 170]);
// Atlas: docks in 180ms (360ms at most). Parts that drop and lock take 280 to 500ms, on his curves.
const ATLAS_MAX_TRANSITION_MS = 360;
const ATLAS_LOCK_MAX_MS = 500;
const ATLAS_LOCK_CURVES = ["0.2,1.45,0.5,1", "0.6,0,0.9,0.5"];
// The structural curve the first Atlas loaders and reveals were built on.
const ATLAS_DOCK_CURVE = "0.6,0,0.2,1";
// Mochi: never brisk. A spring that overshoots needs 320 to 600ms to go past and settle.
const MOCHI_MIN_TRANSITION_MS = 250;
const MOCHI_SPRING_MIN_MS = 320;
const MOCHI_SPRING_MAX_MS = 600;

function overshoots(curve: string | undefined): boolean {
  const points = curve?.split(",").map(Number) ?? [];
  return points.length === 4 && [points[1], points[3]].some((y) => y > 1 || y < 0);
}

const kiraStepIsWrong = ({ ms, curve }: Step): boolean =>
  overshoots(curve) ||
  (ms > KIRA_MAX_TRANSITION_MS && !(curve === KIRA_CUT_CURVE && ms <= KIRA_CUT_MAX_MS));

const mochiStepIsWrong = ({ ms, curve }: Step): boolean =>
  overshoots(curve)
    ? ms < MOCHI_SPRING_MIN_MS || ms > MOCHI_SPRING_MAX_MS
    : ms < MOCHI_MIN_TRANSITION_MS;

const atlasStepIsWrong = ({ ms, curve }: Step): boolean => {
  if (curve && ATLAS_LOCK_CURVES.includes(curve)) return ms > ATLAS_LOCK_MAX_MS;
  if (curve && curve !== ATLAS_DOCK_CURVE) return true;
  return ms > ATLAS_MAX_TRANSITION_MS;
};

/** A seam, rail or hairline: the accent drawn as a line, not as a surface. */
function isThinLine(code: string, index: number): boolean {
  return /(?<![\w-])(?:width|height)\s*:\s*(?:[1-6](?:\.\d+)?|0?\.\d+)px/iu.test(
    scopeAround(code, index),
  );
}

// CSS animations, Tailwind's built-in loops, and arbitrary animate-[...] utilities.
const animatedOutput =
  /@keyframes\b|animation(?:-name)?\s*:|(?<![\w-])animate-(?:spin|pulse|bounce|ping|\[)/giu;

// The CSS named colors people actually reach for. Custom properties and
// keywords such as currentColor, transparent and inherit stay allowed.
const namedCssColor =
  /(?<![\w-])(?:color|background(?:-color|Color)?|border(?:-color|Color)?|outline(?:-color|Color)?|fill|stroke)\s*:\s*["'`]?(?:red|blue|green|yellow|orange|purple|pink|black|white|gray|grey|cyan|magenta|teal|navy|maroon|olive|lime|aqua|fuchsia|silver|gold|indigo|violet|brown|crimson|coral|salmon|tomato|hotpink|deeppink|skyblue|royalblue|slategray|slategrey)\b/giu;

/**
 * Blank out comments and JSX text so prose that mentions a class name
 * ("use rounded-full here") is not reviewed as code. Offsets are preserved,
 * so line and column numbers stay correct.
 */
/** Components built on the shared parts get `--part-*` values and a still version from them. */
const sharedParts = /from\s*["'][^"']*\/anuime-(?:form-|overlay-|special-)?parts["']/u;

function isStill(code: string): boolean {
  return reducedMotionGuard.test(code) || sharedParts.test(code);
}

function maskNonCode(code: string): string {
  const blank = (text: string) => text.replace(/[^\n]/gu, " ");
  return code
    .replace(/\{\s*\/\*[\s\S]*?\*\/\s*\}|\/\*[\s\S]*?\*\//gu, blank)
    .replace(/(^|\s)\/\/[^\n]*/gu, (match, lead: string) => lead + blank(match.slice(lead.length)))
    .replace(
      /(<[A-Za-z](?:[^<>]*[^=<>/])?>)([^<>{}]+)(?=<\/)/gu,
      (_match, tag: string, text: string) => tag + blank(text),
    );
}

type Rule = {
  ruleId: string;
  severity?: ReviewViolation["severity"];
  pattern: RegExp;
  message: string;
  fix: string;
  when?: (code: string, match: RegExpExecArray, context: ReviewContext) => boolean;
};

// Kira's cut, Mochi's two springs, and Atlas's snap and drop.
const signatureCurves = new Set([
  KIRA_CUT_CURVE,
  "0.34,1.7,0.5,1",
  "0.3,1.25,0.5,1",
  ...ATLAS_LOCK_CURVES,
]);

const reducedMotionGuard = /prefers-reduced-motion\s*:\s*reduce|\bmotion-(?:reduce|safe):/iu;

const globalRules: Rule[] = [
  {
    ruleId: "global.token-only-color",
    pattern: /#[\da-f]{3,8}\b|(?:rgb|hsl)a?\s*\(/giu,
    message: "Raw color values bypass the approved character token ladder.",
    fix: "Replace the raw value with a canonical CSS variable such as var(--foreground), var(--anuime-accent), or var(--border).",
  },
  {
    ruleId: "global.token-only-color",
    pattern: tailwindPaletteColor,
    message:
      "Tailwind palette colors are off-token: they bypass the character's approved color ladder.",
    fix: "Use a token utility instead, such as bg-[var(--anuime-surface)], text-[var(--foreground)], border-[var(--border)], or bg-primary / text-primary-foreground.",
  },
  {
    ruleId: "global.token-only-color",
    pattern: namedCssColor,
    message: "Named CSS colors are off-token: they bypass the character's approved color ladder.",
    fix: "Replace the named color with a canonical CSS variable such as var(--foreground) or var(--anuime-accent).",
  },
  {
    ruleId: "global.reduced-motion",
    pattern: animatedOutput,
    message: "Animated output has no reduced-motion guard with a recognizable static state.",
    fix: "Add @media (prefers-reduced-motion: reduce), set animation: none !important, and keep the final geometry visible.",
    when: (code) => !isStill(code),
  },
  {
    ruleId: "global.reduced-motion",
    // The three signature movements are large enough to need a still version, as animations do.
    pattern: new RegExp(bezier.source, "giu"),
    message: "A signature movement has no reduced-motion version.",
    fix: "Add @media (prefers-reduced-motion: reduce) with transition: none, or motion-reduce:transition-none, so the end state appears at once.",
    when: (code, match) => signatureCurves.has(curveKey(match[0]) ?? "") && !isStill(code),
  },
  {
    ruleId: "global.two-tier",
    pattern: animatedOutput,
    message: "Power animation is not allowed on a workhorse component.",
    fix: "Keep the workhorse static except for functional state transitions, or move this effect into an Expressive Moment item.",
    when: (_code, _match, context) => context === "workhorse",
  },
];

const characterRules: Record<CharacterId, Rule[]> = {
  kira: [
    {
      ruleId: "kira.no-pills",
      pattern:
        /rounded-full\b|border-radius\s*:\s*(?:9999?px|50%)|borderRadius\s*:\s*["'`]?(?:9999?(?:px)?|50%)/giu,
      message: "Elongated pill/capsule geometry contradicts Kira's buckle construction.",
      fix: "Use Kira's rectangular radius ladder; reserve true circles for circuit nodes and the collar ring.",
      when: (code, match) => {
        const nearby = code.slice(
          Math.max(0, match.index - 80),
          match.index + match[0].length + 80,
        );
        return !/(?:aspect-square|size-\d+|circuit|collar)/iu.test(nearby);
      },
    },
    {
      ruleId: "kira.directional-angle",
      pattern:
        /(linear-gradient|rotate|skew(?:x|y)?)\(\s*(-?\d+(?:\.\d+)?)deg|(?:(-)?(?:rotate|skew-[xy])-\[\s*(-?\d+(?:\.\d+)?)deg\])|(--[\w-]+)["'`]?\s*:\s*["'`]?(-?\d+(?:\.\d+)?)deg/giu,
      message:
        "This angle is not Kira's. She has one 17° cut, and light falls on her lacquer at 165° and 170°.",
      fix: "Use 17° (skewX(-17deg)) for a cut and 165° or 170° for a lacquer or silver-edge gradient. Components from before the redesign may keep 114°, 45°, −18° and −24°.",
      when: (code, match) => {
        // A named angle (`--cut: -17deg`) counts by the way the code uses it.
        const use = match[5]
          ? new RegExp(
              `(linear-gradient|rotate|skew[xy]?)\\([^)]*var\\(\\s*${match[5]}\\b`,
              "iu",
            ).exec(code)
          : match;
        if (!use) return false;
        const value = Number(match[2] ?? match[4] ?? match[6]);
        const angle = Math.abs(value);
        const signed = match[3] ? -angle : value;
        if (/gradient/iu.test(use[1] ?? "") && KIRA_LACQUER_ANGLES.has(signed)) return false;
        return angle !== KIRA_CUT_ANGLE && ![114, 45, -18, -24].includes(signed);
      },
    },
    {
      ruleId: "kira.light-in-lines",
      pattern:
        /\bbg-(?:cyan|sky|accent)(?:-\d+)?\b|background(?:-color)?\s*:\s*var\(--(?:anuime-)?accent\)/giu,
      message: "Kira's violet accent is being used as a broad fill.",
      fix: "Keep --anuime-accent for a seam, hairline, focus edge or small motif. A filled button uses --primary, which is dark enough for white text.",
      when: (code, match, context) => context !== "expressive" && !isThinLine(code, match.index),
    },
    {
      ruleId: "kira.decisive-motion",
      pattern: transitionDuration,
      message: `This speed or curve is not Kira's. Small controls answer within ${KIRA_MAX_TRANSITION_MS}ms; a cut takes 250 to ${KIRA_CUT_MAX_MS}ms on cubic-bezier(.2,.8,.2,1), and nothing of hers bounces.`,
      fix: "Use duration-[120ms] ease-out on a small control, or 250 to 500ms with cubic-bezier(.2,.8,.2,1) when a button or panel parts along the cut.",
      when: (code, match, context) =>
        context !== "expressive" &&
        transitionSteps(code, match).some(kiraStepIsWrong) &&
        !scopedToOtherCharacter(code, match.index, "kira"),
    },
    {
      ruleId: "kira.decisive-motion",
      pattern:
        /(?<![\w-])ease-(?:in-out|in|linear)(?![\w-])|transition(?:-timing-function)?\s*:[^;\n}]*?\b(?:ease-in-out|ease-in|linear)\b/giu,
      message:
        "Kira's motion eases out: it starts fast and lands decisively. Ease-in, ease-in-out, and linear read as hesitant.",
      fix: "Use ease-out with duration-[120ms], or cubic-bezier(.2,.8,.2,1) for a cut.",
      when: (code, match, context) =>
        context !== "expressive" &&
        !/animation/iu.test(lineBefore(code, match.index)) &&
        !scopedToOtherCharacter(code, match.index, "kira"),
    },
  ],
  mochi: [
    {
      ruleId: "mochi.dark-not-black",
      pattern: /\bbg-black\b|(?:background|background-color)\s*:\s*(?:black|#0{3,8})/giu,
      message: "Mochi's night is an indigo sky, never black.",
      fix: "Use the Mochi background, surface, or elevated token from the dark ladder.",
    },
    {
      ruleId: "mochi.gracious-never-sweet",
      pattern: /\b(?:bg|text|border)-(?:pink|fuchsia)-(?:300|400|500|600)\b|hotpink|deeppink/giu,
      message: "Candy saturation makes Mochi saccharine instead of gracious.",
      fix: "Use her tokens: sakura (--accent) with dark plum text, lavender (--anuime-secondary-accent) beside it, and cream or indigo for mass.",
    },
    {
      ruleId: "mochi.motion-never-brisk",
      pattern:
        /animat(?:ion\s*:|e-\[)[^;\n\]]*?(\d+(?:\.\d+)?)(ms|s)[^;\n\]]*linear|animate-spin\b/giu,
      message: "Mochi motion is brisk or linear instead of settling like fabric.",
      fix: "Use a measured duration (2.6s for shimmer) with ease-in-out, then settle.",
      when: (_code, match) => {
        if (/animate-spin/iu.test(match[0])) return true;
        const duration = Number(match[1]);
        const milliseconds = match[2]?.toLowerCase() === "s" ? duration * 1000 : duration;
        return milliseconds < 2600 || /linear/iu.test(match[0]);
      },
    },
    {
      ruleId: "mochi.motion-never-brisk",
      pattern: transitionDuration,
      message: `This speed is not Mochi's. Nothing of hers is faster than ${MOCHI_MIN_TRANSITION_MS}ms, and a spring needs ${MOCHI_SPRING_MIN_MS} to ${MOCHI_SPRING_MAX_MS}ms to overshoot and settle.`,
      fix: `Use ${MOCHI_SPRING_MIN_MS} to ${MOCHI_SPRING_MAX_MS}ms with cubic-bezier(.34,1.7,.5,1) or cubic-bezier(.3,1.25,.5,1), or duration-[${MOCHI_MIN_TRANSITION_MS}ms] or longer with ease-in-out.`,
      when: (code, match, context) =>
        context !== "expressive" &&
        transitionSteps(code, match).some(mochiStepIsWrong) &&
        !scopedToOtherCharacter(code, match.index, "mochi"),
    },
    {
      ruleId: "mochi.warmth-as-feedback",
      pattern:
        /(?:background|box-shadow)\s*:[^;\n]*(?:radial-gradient|rose|gold)|\bbg-(?:rose|amber|yellow)-\d+\b/giu,
      message: "A full-surface bloom uses warmth as decoration instead of localized feedback.",
      fix: "Keep the glow on a pearl, a moon or the point being touched, and make it settle.",
      // A pearl or a moon is a small round thing that is allowed its own light.
      when: (code, match, context) =>
        context !== "expressive" &&
        !/border-radius\s*:\s*50%|(?<![\w-])rounded-full\b/iu.test(scopeAround(code, match.index)),
    },
    {
      ruleId: "mochi.soft-edges",
      pattern:
        /(?<![\w-])rounded(?:-[trblsexy]{1,2})?-(?:none|xs)(?![\w-])|border(?:-[a-z]+)*-radius\s*:\s*[0-3](?:\.\d+)?(?:px)?\s*(?=[;}"'\n])|(?<![\w-])skew(?:x|y)?\(|(?<![\w-])-?skew-[xy]-/giu,
      message:
        "Hard corners and slanted cuts are not Mochi's. Everything of hers is round and puffed.",
      fix: "Round it: a full pill for a control, 14 to 30px for a panel, and no skew.",
      when: (code, match) => !scopedToOtherCharacter(code, match.index, "mochi"),
    },
    {
      ruleId: "mochi.excess-ornament",
      pattern:
        /\b(?:sparkles?|stars?)\b[\s\S]*\b(?:sparkles?|stars?)\b[\s\S]*\b(?:sparkles?|stars?)\b/giu,
      message: "Repeated sparkles are decoration, not feedback.",
      fix: "Keep a single small star as a state marker or move bloom-magic into an Expressive Moment.",
    },
  ],
  atlas: [
    {
      ruleId: "atlas.beam-angle",
      pattern: /linear-gradient\(\s*(-?\d+(?:\.\d+)?)deg/giu,
      message: "Atlas beam geometry uses an angle other than its deliberate 76° pitch.",
      fix: "Set beam and shimmer direction to 76°; reserve 45° rotation for survey diamonds.",
      when: (_code, match) => Number(match[1]) !== 76,
    },
    {
      ruleId: "atlas.deliberate-motion",
      pattern: transitionDuration,
      message: `This speed or curve is not Atlas's. A part docks in 180ms (at most ${ATLAS_MAX_TRANSITION_MS}ms), or drops and locks in 280 to ${ATLAS_LOCK_MAX_MS}ms on his snap and drop curves.`,
      fix: "Use 180ms linear to dock, or 280 to 500ms with cubic-bezier(.6,0,.9,.5) to drop and cubic-bezier(.2,1.45,.5,1) to lock.",
      when: (code, match, context) =>
        context !== "expressive" &&
        transitionSteps(code, match).some(atlasStepIsWrong) &&
        !scopedToOtherCharacter(code, match.index, "atlas"),
    },
    {
      ruleId: "atlas.deliberate-motion",
      pattern:
        /(?<![\w-])ease-(?:in-out|in|out)(?![\w-])|transition(?:-timing-function)?\s*:[^;\n}]*?\b(?:ease-in-out|ease-in|ease-out|ease)\b/giu,
      message:
        "Atlas's parts dock in a straight line or drop and lock. A soft ease reads as organic, which belongs to the other characters.",
      fix: "Use linear with duration-[180ms], or his snap curve cubic-bezier(.2,1.45,.5,1) and drop curve cubic-bezier(.6,0,.9,.5).",
      when: (code, match, context) =>
        context !== "expressive" &&
        !/animation/iu.test(lineBefore(code, match.index)) &&
        !scopedToOtherCharacter(code, match.index, "atlas"),
    },
    {
      ruleId: "atlas.selection-structural",
      pattern: /focus(?:-visible)?:ring(?:-\d+)?\b|box-shadow\s*:[^;\n]*(?:blue|cobalt|accent)/giu,
      message: "A generic halo is standing in for Atlas's structural docking focus.",
      fix: "Add panel brackets that seat around the control in 180ms, or a solid 2 to 3px outline in --ring.",
      when: (code) => !/(?:bracket|data-(?:anuime-)?dock|anuime-dock|before:|after:)/iu.test(code),
    },
    {
      ruleId: "atlas.dark-emitted-data",
      pattern:
        /\bbg-(?:blue|cobalt|accent)(?:-\d+)?\b|background(?:-color)?\s*:\s*var\(--(?:anuime-)?accent\)/giu,
      message: "Atlas's signal colour is being used as a broad surface.",
      fix: "Keep --anuime-accent for lines, state and small lights. A filled button uses --primary.",
      when: (code, match, context) => context !== "expressive" && !isThinLine(code, match.index),
    },
    {
      ruleId: "atlas.load-bearing",
      pattern: /(?:sparkle|ornament|decoration|floating-dot)/giu,
      message: "Atlas ornament has no visible structural function.",
      fix: "Attach the detail to a frame, segment, inset, survey grid, buckle, or docked carrier.",
      when: (code) => !/(?:frame|segment|inset|grid|buckle|dock|bracket)/iu.test(code),
    },
    {
      ruleId: "atlas.hud-tier",
      pattern: /(?:hologram|hud-glow|scanline)/giu,
      message: "HUD-power appears outside a waiting or transition-state Expressive Moment.",
      fix: "Remove the HUD-power decoration from the workhorse or move it to an Atlas loader, reveal, success, or empty state.",
      when: (_code, _match, context) => context !== "expressive",
    },
  ],
};

const positiveMotifPatterns: Record<CharacterId, RegExp> = {
  kira: /\bkira(?:[.\s_:/-]+)(?:hairpin|earring|circuit|strap|collar|fringe|shard|cut|seam|lacquer|crest)\b|\b(?:hairpin-chevron|circuit-node|collar-ring|light-shard|fringe-diagonal)\b|(?<![\d.])114deg\b|skew(?:x|-x-\[)?\(?\s*-(?:17|18|24)deg/giu,
  mochi:
    /\bmochi(?:[.\s_:/-]+)(?:clasp|pearl|crescent|star|ribbon|drape|veil|puff|moon|bow|petal)\b|\b(?:gold-clasp|pearl-(?:thumb|bead|string)|crescent-moon|ribbon-rule|drape-curve|veil-scrim)\b/giu,
  atlas:
    /\batlas(?:[.\s_:/-]+)(?:buckle|strap|panel|grid|lens|beam|core|bolt|joint|plate|truss|lock)\b|\b(?:survey-diamond|panel-bracket|lens-bezel|strap-band|core-ring|light-beam)\b|linear-gradient\(\s*76deg\b/giu,
};

// Tokens every project has, whatever the character: shadcn's sidebar and chart
// sets and Tailwind's own theme namespaces.
const standardVariable =
  /^--(?:tw-|color-|font-|text-|radius|spacing|shadow-|ease-|default-|container-|breakpoint-|sidebar|chart-|animate-|blur-|leading-|tracking-|inset-shadow-|drop-shadow-|perspective-|aspect-)/u;

const themeTokenCache = new Map<CharacterId, Set<string> | null>();

function themeTokens(character: CharacterId): Set<string> | null {
  if (!themeTokenCache.has(character)) {
    let tokens: Set<string> | null = null;
    try {
      const cssVars = getRegistryItem(`anuime-theme-${character}`)?.cssVars;
      const names = [cssVars?.theme, cssVars?.light, cssVars?.dark].flatMap((set) =>
        Object.keys(set ?? {}),
      );
      if (names.length > 0) tokens = new Set(names.map((name) => `--${name}`));
    } catch {
      tokens = null;
    }
    themeTokenCache.set(character, tokens);
  }
  return themeTokenCache.get(character) ?? null;
}

function unknownTokenRule(character: CharacterId): Rule | undefined {
  const tokens = themeTokens(character);
  if (!tokens) return undefined;
  return {
    ruleId: "global.unknown-token",
    pattern: /var\(\s*(--[\w-]+)/gu,
    message: `This custom property is not a token ${capitalize(character)}'s theme defines, so it resolves to nothing (or only to its fallback).`,
    fix: `Use a token from anuime-theme-${character} (get_component returns the full list), such as var(--anuime-accent), var(--anuime-surface) or var(--muted-foreground).`,
    when: (code, match) => {
      const name = match[1] ?? "";
      if (tokens.has(name) || standardVariable.test(name)) return false;
      if (name.startsWith("--part-") && sharedParts.test(code)) return false;
      // Declared in the same code (CSS `--x: 1` or a style object `"--x": 1`).
      return !new RegExp(`(?:^|[\\s;{"'\`,(])${name}["'\`]?\\s*:`, "u").test(code);
    },
  };
}

export function reviewCode(
  character: CharacterId,
  code: string,
  context: ReviewContext = "workhorse",
  scopeCharacter?: CharacterId,
): ReviewResult {
  const scopedRules = scopeCharacter ? crossContaminationRules(scopeCharacter) : [];
  const reviewable = maskNonCode(code);
  const violations = [
    ...[
      ...globalRules,
      ...characterRules[character],
      radiusLadderRule(character),
      ...[unknownTokenRule(character)].filter((rule) => rule !== undefined),
    ].flatMap((rule) => collectRuleViolations(rule, reviewable, context)),
    // Cast ownership is often declared in comments, so motif checks read the raw code.
    ...scopedRules.flatMap((rule) => collectRuleViolations(rule, code, context)),
  ]
    .filter(
      (violation, index, all) =>
        all.findIndex(
          (candidate) =>
            candidate.ruleId === violation.ruleId &&
            candidate.line === violation.line &&
            candidate.column === violation.column,
        ) === index,
    )
    .toSorted(
      (left, right) =>
        left.line - right.line ||
        left.column - right.column ||
        left.ruleId.localeCompare(right.ruleId),
    );

  return ReviewResultSchema.parse({
    schemaVersion: "anuime.review.v1",
    character,
    ...(scopeCharacter ? { scopeCharacter } : {}),
    context,
    compliant: violations.length === 0,
    violationCount: violations.length,
    violations,
  });
}

function crossContaminationRules(scopeCharacter: CharacterId): Rule[] {
  return (Object.keys(positiveMotifPatterns) as CharacterId[])
    .filter((motifCharacter) => motifCharacter !== scopeCharacter)
    .map((motifCharacter) => ({
      ruleId: `cross-contamination.${motifCharacter}-in-${scopeCharacter}`,
      severity: "cross-contamination" as const,
      pattern: positiveMotifPatterns[motifCharacter],
      message: `${capitalize(motifCharacter)} positive motif geometry appears inside a ${capitalize(scopeCharacter)}-owned scope.`,
      fix: `Remove the ${capitalize(motifCharacter)} motif, rebuild the detail under ${capitalize(scopeCharacter)}'s laws, or change this path's cast assignment before composing it.`,
    }));
}

function collectRuleViolations(
  rule: Rule,
  code: string,
  context: ReviewContext,
): ReviewViolation[] {
  const pattern = new RegExp(rule.pattern.source, rule.pattern.flags);
  const violations: ReviewViolation[] = [];
  let match: RegExpExecArray | null;

  while ((match = pattern.exec(code))) {
    if (!rule.when || rule.when(code, match, context)) {
      const location = getLocation(code, match.index);
      violations.push({
        ruleId: rule.ruleId,
        severity: rule.severity ?? "error",
        message: rule.message,
        ...location,
        evidence: match[0].slice(0, 160),
        fix: rule.fix,
      });
    }

    if (match[0].length === 0) pattern.lastIndex += 1;
  }

  return violations;
}

function getLocation(code: string, index: number): { line: number; column: number } {
  const before = code.slice(0, index);
  const lines = before.split("\n");
  return {
    line: lines.length,
    column: (lines.at(-1)?.length ?? 0) + 1,
  };
}

function capitalize(value: string): string {
  return `${value.slice(0, 1).toUpperCase()}${value.slice(1)}`;
}
