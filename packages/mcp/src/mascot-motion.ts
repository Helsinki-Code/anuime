import type { SlotKind } from "./mascot-catalog.js";
import type { MascotSlot } from "./mascot-plan.js";
import { reviewCode } from "./review.js";
import type { CharacterId } from "./schema.js";

export const MOTION_FORMATS = ["css", "motion", "gsap"] as const;
export type MotionFormat = (typeof MOTION_FORMATS)[number];

type Frame = Record<string, string | number>;
type Trigger = "enter" | "loop" | "hover" | "press" | "scroll";

type Move = {
  id: string;
  title: string;
  /** What the move is applied to. */
  target: "mascot" | "section" | "control" | "background";
  /** Slot kinds this move suits; empty means any section. */
  kinds: readonly SlotKind[];
  trigger: Trigger;
  durationMs: number;
  ease: { css: string; gsap: string; motion: string };
  from: Frame;
  to: Frame;
  /** Static CSS the move needs besides its keyframes. Use `&` for the class. */
  baseCss?: string;
  markup: string;
  note: string;
};

const KIRA_EASE = {
  css: "cubic-bezier(0.16, 1, 0.3, 1)",
  gsap: "expo.out",
  motion: "[0.16, 1, 0.3, 1]",
};
const MOCHI_EASE = {
  css: "cubic-bezier(0.45, 0, 0.25, 1)",
  gsap: "sine.inOut",
  motion: "[0.45, 0, 0.25, 1]",
};
const ATLAS_LINEAR = { css: "linear", gsap: "none", motion: '"linear"' };
const ATLAS_STEPS = { css: "steps(4, end)", gsap: "steps(4)", motion: '"linear"' };

const MOVES: Record<CharacterId, readonly Move[]> = {
  kira: [
    {
      id: "slash-reveal",
      title: "Blade-slash reveal",
      target: "section",
      kinds: ["hero", "pricing", "about", "call-to-action"],
      trigger: "scroll",
      durationMs: 120,
      ease: KIRA_EASE,
      from: { "clip-path": "polygon(0 0, 0 0, -44% 100%, -44% 100%)" },
      to: { "clip-path": "polygon(0 0, 144% 0, 100% 100%, -44% 100%)" },
      markup: '<section class="{class}">…</section>',
      note: "The section is cut into view along Kira's 114° axis in one decisive 120 ms stroke.",
    },
    {
      id: "mascot-cut-in",
      title: "Mascot cut-in",
      target: "mascot",
      kinds: ["hero", "onboarding", "pricing", "success", "auth", "about", "call-to-action"],
      trigger: "enter",
      durationMs: 120,
      ease: KIRA_EASE,
      from: { opacity: 0, transform: "translate3d(28px, -12px, 0)" },
      to: { opacity: 1, transform: "translate3d(0, 0, 0)" },
      markup: '<img class="{class}" src="…" alt="…" />',
      note: "The cut-out lands from the upper right, the direction of her draw, and stops dead.",
    },
    {
      id: "light-cut",
      title: "Light cut",
      target: "background",
      kinds: ["loading", "hero"],
      trigger: "loop",
      durationMs: 960,
      ease: KIRA_EASE,
      from: { "background-position": "140% 0" },
      to: { "background-position": "-40% 0" },
      baseCss:
        "& { height: 1px; background-image: linear-gradient(114deg, transparent 40%, var(--anuime-accent) 50%, transparent 60%); background-size: 240% 100%; background-repeat: no-repeat; }",
      markup: '<div class="{class}" aria-hidden="true"></div>',
      note: "A hairline of light crosses the surface; violet stays a line, never a fill.",
    },
    {
      id: "static-glitch",
      title: "Static glitch on hover",
      target: "control",
      kinds: ["not-found", "error", "empty-state"],
      trigger: "hover",
      durationMs: 120,
      ease: { css: "steps(2, end)", gsap: "steps(2)", motion: '"linear"' },
      from: { transform: "translate3d(-2px, 0, 0)", "clip-path": "inset(0 0 58% 0)" },
      to: { transform: "translate3d(0, 0, 0)", "clip-path": "inset(0 0 0 0)" },
      markup: '<a class="{class}" href="/">Back to signal</a>',
      note: "Redacted static flickers once under the pointer, then the element is whole again.",
    },
    {
      id: "page-slash",
      title: "Blade-slash page transition",
      target: "background",
      kinds: [],
      trigger: "enter",
      durationMs: 120,
      ease: KIRA_EASE,
      from: { transform: "translate3d(0, 0, 0) skewX(-24deg)" },
      to: { transform: "translate3d(130%, 0, 0) skewX(-24deg)" },
      baseCss:
        "& { position: fixed; inset: 0 -30%; z-index: 50; pointer-events: none; background: var(--foreground); }",
      markup: '<div class="{class}" aria-hidden="true"></div>',
      note: "Mount on route change: a dark blade plane leaves the screen and uncovers the new page.",
    },
  ],
  mochi: [
    {
      id: "pearl-drift",
      title: "Pearls drifting",
      target: "background",
      kinds: ["hero", "about", "loading"],
      trigger: "loop",
      durationMs: 6400,
      ease: MOCHI_EASE,
      from: { transform: "translate3d(0, 10px, 0)" },
      to: { transform: "translate3d(6px, -14px, 0)" },
      baseCss:
        "& { width: 10px; height: 10px; border-radius: 50%; background: var(--anuime-accent); opacity: 0.5; --i: 0; animation-delay: calc(var(--i) * -900ms); }",
      markup:
        '<span class="{class}" style="--i: 0" aria-hidden="true"></span>\n<span class="{class}" style="--i: 1" aria-hidden="true"></span>',
      note: "Pearl dots float behind the hero; each one starts at a different point with --i.",
    },
    {
      id: "soft-bloom",
      title: "Soft bloom on scroll",
      target: "section",
      kinds: ["hero", "pricing", "about", "onboarding", "call-to-action"],
      trigger: "scroll",
      durationMs: 1200,
      ease: MOCHI_EASE,
      from: { opacity: 0, transform: "translate3d(0, 18px, 0)", filter: "blur(6px)" },
      to: { opacity: 1, transform: "translate3d(0, 0, 0)", filter: "blur(0)" },
      markup: '<section class="{class}">…</section>',
      note: "The section comes into focus like a remembered scene, then settles.",
    },
    {
      id: "memory-fade",
      title: "Memory fragments fading in",
      target: "section",
      kinds: ["empty-state", "not-found", "onboarding"],
      trigger: "enter",
      durationMs: 1600,
      ease: MOCHI_EASE,
      from: { opacity: 0, transform: "scale(0.96)" },
      to: { opacity: 1, transform: "scale(1)" },
      baseCss: "& { --i: 0; animation-delay: calc(var(--i) * 220ms); }",
      markup:
        '<li class="{class}" style="--i: 0">…</li>\n<li class="{class}" style="--i: 1">…</li>',
      note: "Items return one after another, as if she is remembering them.",
    },
    {
      id: "mascot-float",
      title: "Mascot float",
      target: "mascot",
      kinds: ["hero", "loading", "empty-state", "not-found", "auth", "about", "call-to-action"],
      trigger: "loop",
      durationMs: 5200,
      ease: MOCHI_EASE,
      from: { transform: "translate3d(0, 0, 0)" },
      to: { transform: "translate3d(0, -8px, 0)" },
      markup: '<img class="{class}" src="…" alt="…" />',
      note: "The cut-out hovers on her toes; slow enough to read as breathing, not bouncing.",
    },
    {
      id: "pearl-settle",
      title: "Pearl settle",
      target: "mascot",
      kinds: ["success", "pricing", "onboarding", "error"],
      trigger: "enter",
      durationMs: 900,
      ease: MOCHI_EASE,
      from: { opacity: 0, transform: "translate3d(0, 14px, 0) scale(0.94)" },
      to: { opacity: 1, transform: "translate3d(0, 0, 0) scale(1)" },
      markup: '<img class="{class}" src="…" alt="…" />',
      note: "The image rises and settles like fabric coming to rest.",
    },
  ],
  atlas: [
    {
      id: "blueprint-draw",
      title: "Blueprint lines drawing",
      target: "background",
      kinds: ["hero", "about", "empty-state", "not-found"],
      trigger: "scroll",
      durationMs: 360,
      ease: ATLAS_LINEAR,
      from: { "stroke-dashoffset": 1 },
      to: { "stroke-dashoffset": 0 },
      baseCss:
        "& { fill: none; stroke: var(--anuime-accent); stroke-width: 1; stroke-dasharray: 1; stroke-dashoffset: 1; }",
      markup:
        '<svg viewBox="0 0 400 240" aria-hidden="true"><path class="{class}" pathLength="1" d="M8 232V8h384v224z M8 120h384 M200 8v224" /></svg>',
      note: "Frame and grid lines draw themselves at constant speed before content docks into them.",
    },
    {
      id: "grid-snap",
      title: "Grid snap",
      target: "section",
      kinds: ["pricing", "onboarding", "about", "call-to-action", "hero"],
      trigger: "scroll",
      durationMs: 180,
      ease: ATLAS_STEPS,
      from: { opacity: 0, transform: "translate3d(0, 16px, 0)" },
      to: { opacity: 1, transform: "translate3d(0, 0, 0)" },
      markup: '<section class="{class}">…</section>',
      note: "The panel moves in four exact 4 px steps and seats on the grid.",
    },
    {
      id: "hammer-strike",
      title: "Hammer strike on press",
      target: "control",
      kinds: ["success", "pricing", "call-to-action"],
      trigger: "press",
      durationMs: 90,
      ease: ATLAS_LINEAR,
      from: { transform: "translate3d(0, 0, 0)" },
      to: { transform: "translate3d(0, 2px, 0)" },
      markup: '<button class="{class}" type="button">Build</button>',
      note: "The button takes the hit: a 2 px drop with no bounce, like a struck plate.",
    },
    {
      id: "beam-sweep",
      title: "76° beam sweep",
      target: "background",
      kinds: ["loading", "hero"],
      trigger: "loop",
      durationMs: 1440,
      ease: ATLAS_LINEAR,
      from: { "background-position": "120% 0" },
      to: { "background-position": "-20% 0" },
      baseCss:
        "& { height: 2px; background-image: linear-gradient(76deg, transparent 42%, var(--anuime-accent) 50%, transparent 58%); background-size: 220% 100%; background-repeat: no-repeat; }",
      markup: '<div class="{class}" aria-hidden="true"></div>',
      note: "A survey beam at Atlas's 76° pitch crosses the frame while work is in progress.",
    },
    {
      id: "mascot-dock",
      title: "Mascot dock",
      target: "mascot",
      kinds: ["hero", "onboarding", "pricing", "success", "auth", "error", "loading", "about"],
      trigger: "enter",
      durationMs: 180,
      ease: { css: "steps(3, end)", gsap: "steps(3)", motion: '"linear"' },
      from: { opacity: 0, transform: "translate3d(0, 12px, 0)" },
      to: { opacity: 1, transform: "translate3d(0, 0, 0)" },
      markup: '<img class="{class}" src="…" alt="…" />',
      note: "The cut-out is lowered into place in three steps and locks, like a panel being seated.",
    },
  ],
};

const camel = (property: string) =>
  property.replace(/-([a-z])/gu, (_match, letter: string) => letter.toUpperCase());

const cssFrame = (frame: Frame) =>
  Object.entries(frame)
    .map(([property, value]) => `${property}: ${value};`)
    .join(" ");

const jsFrame = (frame: Frame) =>
  `{ ${Object.entries(frame)
    .map(([property, value]) => `${camel(property)}: ${JSON.stringify(value)}`)
    .join(", ")} }`;

function renderCss(move: Move, className: string, delayMs: number): string {
  const selector = `.${className}`;
  const animation = `${className} ${move.durationMs}ms ${move.ease.css}`;
  const delay = delayMs > 0 ? ` animation-delay: ${delayMs}ms;` : "";
  const base = move.baseCss ? `${move.baseCss.replaceAll("&", selector)}\n` : "";
  const rule = {
    enter: `${selector} { animation: ${animation} both;${delay} }`,
    loop: `${selector} { animation: ${animation} infinite alternate; }`,
    hover: `${selector}:hover, ${selector}:focus-visible { animation: ${animation} both; }`,
    press: `${selector}:active { animation: ${animation} both; }`,
    scroll: `${selector} { ${cssFrame(move.from)} }\n${selector}.is-visible { animation: ${animation} both;${delay} }`,
  }[move.trigger];
  // Reduced motion keeps the final geometry on screen: the end frame, not the start.
  return `@keyframes ${className} { from { ${cssFrame(move.from)} } to { ${cssFrame(move.to)} } }
${base}${rule}
@media (prefers-reduced-motion: reduce) {
  ${selector}, ${selector}.is-visible, ${selector}:hover, ${selector}:active { animation: none !important; ${cssFrame(move.trigger === "press" || move.trigger === "loop" ? move.from : move.to)} }
}`;
}

function renderMotion(move: Move, className: string, delayMs: number): string {
  const seconds = move.durationMs / 1000;
  const transition = `{ duration: ${seconds}, ease: ${move.ease.motion}${delayMs > 0 ? `, delay: ${delayMs / 1000}` : ""}${move.trigger === "loop" ? ', repeat: Infinity, repeatType: "mirror"' : ""} }`;
  const props = {
    enter: `initial={reduce ? false : ${jsFrame(move.from)}} animate={${jsFrame(move.to)}}`,
    loop: `animate={reduce ? undefined : ${jsFrame(move.to)}}`,
    hover: `whileHover={reduce ? undefined : ${jsFrame(move.from)}}`,
    press: `whileTap={reduce ? undefined : ${jsFrame(move.to)}}`,
    scroll: `initial={reduce ? false : ${jsFrame(move.from)}} whileInView={${jsFrame(move.to)}} viewport={{ once: true, amount: 0.3 }}`,
  }[move.trigger];
  return `// prefers-reduced-motion: reduce is honoured through useReducedMotion().
import { motion, useReducedMotion } from "motion/react";

export function ${camel(className).replace(/^./u, (letter) => letter.toUpperCase())}(props: React.ComponentProps<typeof motion.div>) {
  const reduce = useReducedMotion();
  return <motion.div className="${className}" ${props} transition={${transition}} {...props} />;
}`;
}

function renderGsap(move: Move, className: string, delayMs: number): string {
  const seconds = move.durationMs / 1000;
  const vars = `duration: ${seconds}, ease: "${move.ease.gsap}"${delayMs > 0 ? `, delay: ${delayMs / 1000}` : ""}`;
  const from = jsFrame(move.from);
  const to = jsFrame(move.to).slice(0, -2);
  const body = {
    enter: `gsap.fromTo(".${className}", ${from}, ${to}, ${vars} });`,
    loop: `gsap.fromTo(".${className}", ${from}, ${to}, ${vars}, repeat: -1, yoyo: true });`,
    hover: `for (const element of document.querySelectorAll(".${className}")) {
    element.addEventListener("pointerenter", () => gsap.fromTo(element, ${from}, ${to}, ${vars} }));
  }`,
    press: `for (const element of document.querySelectorAll(".${className}")) {
    element.addEventListener("pointerdown", () => gsap.fromTo(element, ${from}, ${to}, ${vars}, yoyo: true, repeat: 1 }));
  }`,
    scroll: `gsap.fromTo(".${className}", ${from}, ${to}, ${vars}, scrollTrigger: { trigger: ".${className}", start: "top 75%", once: true } });`,
  }[move.trigger];
  return `import { gsap } from "gsap";${move.trigger === "scroll" ? '\nimport { ScrollTrigger } from "gsap/ScrollTrigger";\n\ngsap.registerPlugin(ScrollTrigger);' : ""}

// Runs only when the visitor has not asked for prefers-reduced-motion: reduce.
gsap.matchMedia().add("(prefers-reduced-motion: no-preference)", () => {
  ${body}
});`;
}

const SCROLL_HELPER = `// Adds .is-visible once, when the element is 30% on screen.
const observer = new IntersectionObserver(
  (entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      entry.target.classList.add("is-visible");
      observer.unobserve(entry.target);
    }
  },
  { threshold: 0.3 },
);
for (const element of document.querySelectorAll("[data-anuime-reveal]")) observer.observe(element);`;

export type MotionSnippet = {
  id: string;
  title: string;
  target: Move["target"];
  trigger: Trigger;
  format: MotionFormat;
  className: string;
  durationMs: number;
  easing: string;
  code: string;
  markup: string;
  reducedMotion: string;
  note: string;
};

function renderMove(
  character: CharacterId,
  move: Move,
  format: MotionFormat,
  suffix = "",
  delayMs = 0,
): MotionSnippet | undefined {
  const className = `anuime-${character}-${move.id}${suffix}`;
  const code =
    format === "css"
      ? renderCss(move, className, delayMs)
      : format === "motion"
        ? renderMotion(move, className, delayMs)
        : renderGsap(move, className, delayMs);
  // Every move must pass the character's own review laws before it is returned.
  const css = format === "css" ? code : `${renderCss(move, className, delayMs)}\n${code}`;
  if (!reviewCode(character, css, "expressive").compliant) return undefined;
  const reveal = move.trigger === "scroll" && format === "css";
  return {
    id: move.id,
    title: move.title,
    target: move.target,
    trigger: move.trigger,
    format,
    className,
    durationMs: move.durationMs,
    easing: move.ease.css,
    code,
    markup: move.markup
      .replaceAll("{class}", className)
      .replace(/^<(\w+) /u, reveal ? "<$1 data-anuime-reveal " : "<$1 "),
    reducedMotion:
      "With prefers-reduced-motion: reduce the animation is removed and the element shows its resting state.",
    note: move.note,
  };
}

const FEEL: Record<CharacterId, { feel: string; timing: string }> = {
  kira: { feel: "Fast, decisive", timing: "About 120 ms, sharp ease-out, along her 114° axis" },
  mochi: { feel: "Dreamy, floaty", timing: "Slow, gentle easing that settles" },
  atlas: { feel: "Precise, engineered", timing: "Linear, exact steps, 76° beams" },
};

export type MotionPresets = {
  character: CharacterId;
  feel: string;
  timing: string;
  format: MotionFormat;
  moves: MotionSnippet[];
  scrollHelper?: string;
};

/** The character's move library. Free: it is the same for every site. */
export function motionPresets(character: CharacterId, format: MotionFormat = "css"): MotionPresets {
  const moves = MOVES[character].flatMap((move) => renderMove(character, move, format) ?? []);
  return {
    character,
    ...FEEL[character],
    format,
    moves,
    ...(format === "css" && moves.some((move) => move.trigger === "scroll")
      ? { scrollHelper: SCROLL_HELPER }
      : {}),
  };
}

export type SectionMotion = {
  slotId: string;
  route: string;
  section: string;
  kind: SlotKind;
  /** Motion for the section that holds the mascot. */
  sectionMove?: MotionSnippet;
  /** How the generated image itself animates. */
  imageMove?: MotionSnippet;
  /** Decorative layer behind the image, if the spot calls for one. */
  backgroundMove?: MotionSnippet;
  imageLayer: "cut-out" | "framed";
  parallax?: string;
};

export type SiteMotionPlan = MotionPresets & {
  sections: SectionMotion[];
  pageTransition?: MotionSnippet;
};

/**
 * The paid plan: one entry per slot, with class names scoped to the slot and
 * the image entrance staggered after its section so the page reads in order.
 */
export function siteMotionPlan(
  character: CharacterId,
  slots: readonly Pick<MascotSlot, "id" | "kind" | "route" | "section" | "transparent">[],
  format: MotionFormat = "css",
): SiteMotionPlan {
  const pick = (target: Move["target"], kind: SlotKind) =>
    MOVES[character].find((move) => move.target === target && move.kinds.includes(kind));
  const presets = motionPresets(character, format);
  const sections = slots.map((slot) => {
    const suffix = `-${slot.id}`;
    const section = pick("section", slot.kind);
    const image = pick("mascot", slot.kind) ?? MOVES[character].find((m) => m.target === "mascot");
    const background = pick("background", slot.kind);
    const sectionMove = section && renderMove(character, section, format, suffix);
    const imageMove =
      image && renderMove(character, image, format, suffix, section ? section.durationMs : 0);
    const backgroundMove = background && renderMove(character, background, format, suffix);
    const entry: SectionMotion = {
      slotId: slot.id,
      route: slot.route,
      section: slot.section,
      kind: slot.kind,
      ...(sectionMove ? { sectionMove } : {}),
      ...(imageMove ? { imageMove } : {}),
      ...(backgroundMove ? { backgroundMove } : {}),
      imageLayer: slot.transparent ? "cut-out" : "framed",
      ...(slot.transparent && slot.kind === "hero"
        ? {
            parallax:
              "Put the cut-out on its own layer above the background move and translate it at 0.85 of scroll speed (translate3d only); skip the parallax under prefers-reduced-motion: reduce.",
          }
        : {}),
    };
    return entry;
  });
  const transition = MOVES[character].find((move) => move.id === "page-slash");
  const pageTransition = transition && renderMove(character, transition, format);
  return { ...presets, sections, ...(pageTransition ? { pageTransition } : {}) };
}
