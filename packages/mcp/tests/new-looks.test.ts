import { readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vite-plus/test";

import { reviewCode } from "../src/review.js";

// One component per character, ported from the approved designs. They use the shapes and speeds the
// earlier rules refused: the 17° cut, Mochi's springs, and Atlas's bolts and clipped corners.
const example = (name: string) => readFileSync(join(import.meta.dirname, "examples", name), "utf8");
const good = {
  kira: example("kira-cut.tsx.txt"),
  mochi: example("mochi-button.tsx.txt"),
  atlas: example("atlas-failsafe.tsx.txt"),
};
const reducedMotion = /@media \(prefers-reduced-motion: reduce\)\{.*\}\}/u;

type Character = keyof typeof good;

function ruleIds(character: Character, code: string) {
  return reviewCode(character, code).violations.map((violation) => violation.ruleId);
}

/** Break one thing in a good example. Fails loudly if the text to break is no longer there. */
function broken(character: Character, from: string | RegExp, to: string) {
  const code = good[character].replace(from, to);
  expect(code).not.toBe(good[character]);
  return code;
}

describe("the approved designs", () => {
  it.each(["kira", "mochi", "atlas"] as const)("%s passes on its own screen", (character) => {
    expect(reviewCode(character, good[character], "workhorse", character).violations).toEqual([]);
  });

  it.each(["kira", "mochi", "atlas"] as const)("%s passes the review", (character) => {
    expect(reviewCode(character, good[character]).violations).toEqual([]);
  });

  it.each([
    // A wrong angle, a square corner, or a tilted beam.
    ["kira", "wrong angle", "-17deg", "-31deg", "kira.directional-angle"],
    ["kira", "wrong lacquer angle", "170deg", "135deg", "kira.directional-angle"],
    ["mochi", "slanted cut", "translateY(-3px)", "skewX(-12deg)", "mochi.soft-edges"],
    ["mochi", "square corner", "border-radius:99px", "border-radius:0", "mochi.soft-edges"],
    [
      "atlas",
      "wrong beam angle",
      "background:var(--anuime-subtle)",
      "background:linear-gradient(30deg,var(--anuime-subtle),var(--anuime-surface))",
      "atlas.beam-angle",
    ],
    // A wrong speed or curve.
    ["kira", "too slow", ".34s var(--cut-ease)}", ".9s var(--cut-ease)}", "kira.decisive-motion"],
    [
      "kira",
      "slow without her curve",
      ".34s var(--cut-ease)}",
      ".34s ease-out}",
      "kira.decisive-motion",
    ],
    ["mochi", "too brisk", ".32s", ".12s", "mochi.motion-never-brisk"],
    ["mochi", "spring that never settles", ".6s", "1.4s", "mochi.motion-never-brisk"],
    ["atlas", "too slow", ".28s", ".8s", "atlas.deliberate-motion"],
    [
      "atlas",
      "soft organic curve",
      "cubic-bezier(.2,1.45,.5,1)",
      "cubic-bezier(.25,.1,.25,1)",
      "atlas.deliberate-motion",
    ],
    // A colour typed by hand.
    ["kira", "typed colour", "var(--anuime-accent)", "#8b5cf6", "global.token-only-color"],
    ["mochi", "typed colour", "var(--accent)", "#f2afc5", "global.token-only-color"],
    ["atlas", "typed colour", "var(--anuime-accent)", "#215db5", "global.token-only-color"],
    // No reduced-motion version.
    ["kira", "no reduced motion", reducedMotion, "", "global.reduced-motion"],
    ["mochi", "no reduced motion", reducedMotion, "", "global.reduced-motion"],
    ["atlas", "no reduced motion", reducedMotion, "", "global.reduced-motion"],
  ] as const)("%s still fails: %s", (character, _what, from, to, ruleId) => {
    expect(ruleIds(character, broken(character, from, to))).toContain(ruleId);
  });

  it.each([
    ["kira", "mochi"],
    ["kira", "atlas"],
    ["mochi", "kira"],
    ["mochi", "atlas"],
    ["atlas", "kira"],
    ["atlas", "mochi"],
  ] as const)("a %s screen still refuses %s's component", (character, other) => {
    const result = reviewCode(other, good[other], "workhorse", character);
    expect(result.violations.map((violation) => violation.ruleId)).toContain(
      `cross-contamination.${other}-in-${character}`,
    );
  });

  it.each([
    ["kira", "kira-cut__seam", "mochi-pearl", "cross-contamination.mochi-in-kira"],
    ["mochi", "mochi-puff__pearl", "atlas-bolt", "cross-contamination.atlas-in-mochi"],
    ["atlas", "atlas-lock__joint", "kira-seam", "cross-contamination.kira-in-atlas"],
  ] as const)("%s still fails with a borrowed motif", (character, from, to, ruleId) => {
    const code = broken(character, new RegExp(from, "gu"), to);
    const result = reviewCode(character, code, "workhorse", character);
    expect(result.violations.map((violation) => violation.ruleId)).toContain(ruleId);
  });

  it("does not let the new curves excuse the old limits", () => {
    expect(ruleIds("kira", ".a{transition:left 300ms ease-out}")).toContain("kira.decisive-motion");
    expect(ruleIds("atlas", ".a{transition:left 480ms linear}")).toContain(
      "atlas.deliberate-motion",
    );
    expect(ruleIds("mochi", ".a{transition:left 200ms ease-in-out}")).toContain(
      "mochi.motion-never-brisk",
    );
  });
});
