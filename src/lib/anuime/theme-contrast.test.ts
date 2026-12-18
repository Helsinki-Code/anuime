import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

const characters = ["kira", "mochi", "atlas"] as const;
const modes = ["light", "dark"] as const;
const textTokens = [
  "foreground",
  "muted-foreground",
  "anuime-accent-foreground",
  "anuime-secondary-accent-foreground",
];
const surfaceTokens = [
  "background",
  "anuime-canvas",
  "anuime-surface",
  "anuime-elevated",
  "anuime-subtle",
];

function luminance(hex: string): number {
  const channels = [1, 3, 5].map((start) => {
    const value = Number.parseInt(hex.slice(start, start + 2), 16) / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0]! + 0.7152 * channels[1]! + 0.0722 * channels[2]!;
}

function contrast(foreground: string, background: string): number {
  const [light, dark] = [luminance(foreground), luminance(background)].toSorted((a, b) => b - a);
  return (light! + 0.05) / (dark! + 0.05);
}

function readTokens(character: string, mode: string): Record<string, string> {
  const source = readFileSync(
    `registry/items/themes/anuime-theme-${character}/_registry.mdx`,
    "utf8",
  );
  const block = new RegExp(`\\n  ${mode}:\\n([\\s\\S]*?)(?=\\n  [a-z]+:\\n|\\n---)`, "u").exec(
    source,
  );
  return Object.fromEntries(
    [...(block?.[1] ?? "").matchAll(/^\s+([a-z-]+): "(#[\da-f]{6})"/gimu)].map((match) => [
      match[1]!,
      match[2]!,
    ]),
  );
}

describe("theme text contrast", () => {
  it.each(characters.flatMap((character) => modes.map((mode) => [character, mode] as const)))(
    "%s %s text tokens reach WCAG AA (4.5:1) on every theme surface",
    (character, mode) => {
      const tokens = readTokens(character, mode);
      expect(Object.keys(tokens).length).toBeGreaterThan(20);

      const failures = textTokens.flatMap((text) =>
        surfaceTokens
          .filter((surface) => tokens[text] && tokens[surface])
          .filter((surface) => contrast(tokens[text]!, tokens[surface]!) < 4.5)
          .map((surface) => `${text} on ${surface}`),
      );

      expect(failures).toEqual([]);
    },
  );
});
