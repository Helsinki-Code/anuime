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
  /(?<![\w-])duration-(?:(\d+)|\[(\d+(?:\.\d+)?)(ms|s)\])(?![\w-])|transition(?:-duration)?\s*:[^;\n}]*?(\d+(?:\.\d+)?)(ms|s)\b/giu;

function durationMs(match: RegExpExecArray): number {
  if (match[1]) return Number(match[1]);
  const value = Number(match[2] ?? match[4]);
  const unit = (match[3] ?? match[5] ?? "ms").toLowerCase();
  return unit === "s" ? value * 1000 : value;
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

// Top of each character's radius ladder (design-spec/themes.json radiusLadderPx.surface).
const RADIUS_MAX_PX: Record<CharacterId, number> = { kira: 8, mochi: 14, atlas: 9 };

// Tailwind radius utilities scale with the character's --radius token
// (kira 5px, mochi 10px, atlas 7px). rounded-2xl (x1.8) and above overshoot every
// ladder; rounded-full is a pill unless the element is a true circle.
const radiusValue =
  /(?<![\w-])rounded(?:-[trblsexy]{1,2})?-(?:(full|2xl|3xl|4xl)|\[(\d+(?:\.\d+)?)(px|rem)\])(?![\w-])|(?:border(?:-[a-z]+)*-radius|border(?:[A-Z][a-z]+)*Radius)\s*:\s*["'`]?(\d+(?:\.\d+)?)(px|rem|%)?/giu;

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
        );
      const [, named, arbitrary, arbitraryUnit, css, cssUnit] = match;
      if (named === "full" || (cssUnit === "%" && Number(css) >= 50) || Number(css) >= 999) {
        // Kira already reports pills through kira.no-pills.
        return character !== "kira" && !isTrueCircle;
      }
      if (named) return true;
      const value = Number(arbitrary ?? css);
      const unit = arbitraryUnit ?? cssUnit ?? "px";
      if (unit === "%") return false;
      return (unit === "rem" ? value * 16 : value) > max;
    },
  };
}

// Kira: "fast, decisive, ease-out" at 120ms; the focus trace (240ms) is the slowest allowed.
const KIRA_MAX_TRANSITION_MS = 240;
// Atlas: "deliberate, linear, structural" at 180ms docking.
const ATLAS_MAX_TRANSITION_MS = 360;
// Mochi: "gentle, settling, never brisk" at 250ms.
const MOCHI_MIN_TRANSITION_MS = 250;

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
    when: (code) => !/prefers-reduced-motion\s*:\s*reduce|\bmotion-(?:reduce|safe):/iu.test(code),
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
        /(?:linear-gradient|rotate|skew(?:x|y)?)\(\s*(-?\d+(?:\.\d+)?)deg|(?:rotate|skew-[xy])-\[\s*(-?\d+(?:\.\d+)?)deg\]/giu,
      message:
        "This directional angle is outside Kira's 114° axis and approved construction transforms.",
      fix: "Use 114° for directional systems; only kite 45°, shard −18°, and blade −24° are construction exceptions.",
      when: (_code, match) => {
        const angle = Number(match[1] ?? match[2]);
        return ![114, 45, -18, -24].includes(angle);
      },
    },
    {
      ruleId: "kira.light-in-lines",
      pattern:
        /\bbg-(?:cyan|sky|accent)(?:-\d+)?\b|background(?:-color)?\s*:\s*var\(--(?:anuime-)?accent\)/giu,
      message: "Kira's cyan/accent light is being used as a broad workhorse fill.",
      fix: "Withdraw cyan to a hairline, focus trace, state edge, or small motif; use foreground/surface mass for the carrier.",
      when: (_code, _match, context) => context !== "expressive",
    },
    {
      ruleId: "kira.decisive-motion",
      pattern: transitionDuration,
      message: `This transition is too slow for Kira: her motion is fast and decisive (120ms, at most ${KIRA_MAX_TRANSITION_MS}ms for the focus trace).`,
      fix: "Use duration-[120ms] (or 240ms only for the focus trace) with ease-out.",
      when: (code, match, context) =>
        context !== "expressive" &&
        durationMs(match) > KIRA_MAX_TRANSITION_MS &&
        !scopedToOtherCharacter(code, match.index, "kira"),
    },
    {
      ruleId: "kira.decisive-motion",
      pattern:
        /(?<![\w-])ease-(?:in-out|in|linear)(?![\w-])|transition(?:-timing-function)?\s*:[^;\n}]*?\b(?:ease-in-out|ease-in|linear)\b/giu,
      message:
        "Kira's motion eases out: it starts fast and lands decisively. Ease-in, ease-in-out, and linear read as hesitant.",
      fix: "Use ease-out (Tailwind ease-out) with duration-[120ms].",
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
      message: "Mochi dark surfaces must come from warm plum/mauve, never black.",
      fix: "Use the Mochi background, surface, or elevated token from the dark ladder.",
    },
    {
      ruleId: "mochi.gracious-never-sweet",
      pattern: /\b(?:bg|text|border)-(?:pink|fuchsia)-(?:300|400|500|600)\b|hotpink|deeppink/giu,
      message: "Candy saturation makes Mochi saccharine instead of gracious.",
      fix: "Use restrained rose for state, champagne gold for hairlines, and ivory/plum for mass.",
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
      message: `This transition is brisk for Mochi: her motion is gentle and settling (${MOCHI_MIN_TRANSITION_MS}ms or slower).`,
      fix: `Use duration-[${MOCHI_MIN_TRANSITION_MS}ms] or longer with ease-in-out.`,
      when: (code, match, context) =>
        context !== "expressive" &&
        durationMs(match) < MOCHI_MIN_TRANSITION_MS &&
        !scopedToOtherCharacter(code, match.index, "mochi"),
    },
    {
      ruleId: "mochi.warmth-as-feedback",
      pattern:
        /(?:background|box-shadow)\s*:[^;\n]*(?:radial-gradient|rose|gold)|\bbg-(?:rose|amber|yellow)-\d+\b/giu,
      message: "A full-surface bloom uses warmth as decoration instead of localized feedback.",
      fix: "Localize the rose/gold veil at the interaction point, keep it restrained, and make it settle.",
      when: (_code, _match, context) => context !== "expressive",
    },
    {
      ruleId: "mochi.excess-ornament",
      pattern:
        /\b(?:sparkles?|stars?)\b[\s\S]*\b(?:sparkles?|stars?)\b[\s\S]*\b(?:sparkles?|stars?)\b/giu,
      message: "Repeated sparkle ornament exceeds Mochi's restrained artifact vocabulary.",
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
      message: `This transition drags for Atlas: his motion is deliberate and structural (180ms, at most ${ATLAS_MAX_TRANSITION_MS}ms).`,
      fix: "Use duration-[180ms]; save longer timing for loaders and transition-state Expressive Moments.",
      when: (code, match, context) =>
        context !== "expressive" &&
        durationMs(match) > ATLAS_MAX_TRANSITION_MS &&
        !scopedToOtherCharacter(code, match.index, "atlas"),
    },
    {
      ruleId: "atlas.deliberate-motion",
      pattern:
        /(?<![\w-])ease-(?:in-out|in|out)(?![\w-])|transition(?:-timing-function)?\s*:[^;\n}]*?\b(?:ease-in-out|ease-in|ease-out|ease)\b/giu,
      message:
        "Atlas's motion is linear and structural. Eased curves read as organic, which belongs to the other characters.",
      fix: "Use linear (Tailwind ease-linear) with duration-[180ms].",
      when: (code, match, context) =>
        context !== "expressive" &&
        !/animation/iu.test(lineBefore(code, match.index)) &&
        !scopedToOtherCharacter(code, match.index, "atlas"),
    },
    {
      ruleId: "atlas.selection-structural",
      pattern: /focus(?:-visible)?:ring(?:-\d+)?\b|box-shadow\s*:[^;\n]*(?:blue|cobalt|accent)/giu,
      message: "A generic halo is standing in for Atlas's structural docking focus.",
      fix: "Add four panel brackets that converge and seat around the control in 180ms.",
      when: (code) => !/(?:bracket|data-(?:anuime-)?dock|anuime-dock|before:|after:)/iu.test(code),
    },
    {
      ruleId: "atlas.dark-emitted-data",
      pattern:
        /\bbg-(?:blue|cobalt|accent)(?:-\d+)?\b|background(?:-color)?\s*:\s*var\(--(?:anuime-)?accent\)/giu,
      message: "Cobalt is being used as a broad decorative surface.",
      fix: "Use cobalt as linework, survey state, a focus bracket, or a small emission from a structural carrier.",
      when: (_code, _match, context) => context !== "expressive",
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
  kira: /\bkira(?:[.\s_:/-]+)(?:hairpin|earring|circuit|strap|collar|fringe|shard)\b|\b(?:hairpin-chevron|circuit-node|collar-ring|light-shard|fringe-diagonal)\b|(?<![\d.])114deg\b|skew(?:x|-x-\[)?\(?\s*-(?:18|24)deg/giu,
  mochi:
    /\bmochi(?:[.\s_:/-]+)(?:clasp|pearl|crescent|star|ribbon|drape|veil)\b|\b(?:gold-clasp|pearl-(?:thumb|bead|string)|crescent-moon|ribbon-rule|drape-curve|veil-scrim)\b/giu,
  atlas:
    /\batlas(?:[.\s_:/-]+)(?:buckle|strap|panel|grid|lens|beam|core)\b|\b(?:survey-diamond|panel-bracket|lens-bezel|strap-band|core-ring|light-beam)\b|linear-gradient\(\s*76deg\b/giu,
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
