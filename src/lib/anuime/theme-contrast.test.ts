import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

const characters = ["kira", "mochi", "atlas"] as const;
const modes = ["light", "dark"] as const;
const textTokens = [
  "foreground",
  "muted-foreground",
  "anuime-accent-foreground",
  "anuime-secondary-accent-foreground",
  "destructive",
];
const surfaceTokens = [
  "background",
  "anuime-canvas",
  "anuime-surface",
  "anuime-elevated",
  "anuime-subtle",
  "anuime-subtle-hover",
];
// Text on a filled control or panel.
const fillPairs = [
  ["primary-foreground", "primary"],
  ["secondary-foreground", "secondary"],
  ["accent-foreground", "accent"],
  ["muted-foreground", "muted"],
  ["card-foreground", "card"],
  ["popover-foreground", "popover"],
  ["destructive-foreground", "destructive"],
  ["destructive-foreground", "anuime-destructive-hover"],
] as const;
// Lines that mark a control, its focus or its state.
const edgeTokens = ["input", "anuime-border-strong", "ring", "anuime-accent"];
const variants = characters.flatMap((character) => modes.map((mode) => [character, mode] as const));

function luminance(hex: string): number {
  const channels = [1, 3, 5].map((start) => {
    const value = Number.parseInt(hex.slice(start, start + 2), 16) / 255;
    return value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
}

function contrast(foreground: string, background: string): number {
  const [light, dark] = [luminance(foreground), luminance(background)].toSorted((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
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
      match[1],
      match[2],
    ]),
  );
}

describe("theme text contrast", () => {
  it.each(variants)(
    "%s %s text tokens reach WCAG AA (4.5:1) on every theme surface",
    (character, mode) => {
      const tokens = readTokens(character, mode);
      expect(Object.keys(tokens).length).toBeGreaterThan(20);

      const failures = textTokens.flatMap((text) =>
        surfaceTokens
          .filter((surface) => tokens[text] && tokens[surface])
          .filter((surface) => contrast(tokens[text], tokens[surface]) < 4.5)
          .map((surface) => `${text} on ${surface}`),
      );

      expect(failures).toEqual([]);
    },
  );

  it.each(variants)("%s %s text reaches 4.5:1 on every filled control", (character, mode) => {
    const tokens = readTokens(character, mode);
    const failures = fillPairs.filter(
      ([text, fill]) => !(contrast(tokens[text], tokens[fill]) >= 4.5),
    );
    expect(failures).toEqual([]);
  });

  it.each(variants)("%s %s control edges reach 3:1 on every surface", (character, mode) => {
    const tokens = readTokens(character, mode);
    const failures = edgeTokens.flatMap((edge) =>
      surfaceTokens
        .filter((surface) => surface !== "anuime-subtle-hover")
        .filter((surface) => !(contrast(tokens[edge], tokens[surface]) >= 3))
        .map((surface) => `${edge} on ${surface}`),
    );
    expect(failures).toEqual([]);
  });

  it.each(variants)("%s %s site and design spec carry the theme's values", (character, mode) => {
    const tokens = readTokens(character, mode);
    const css = readFileSync("src/styles.css", "utf8");
    const selector = `\n.anuime-system-${character}${mode === "dark" ? ".dark" : ""} {\n  --${mode === "dark" ? "background" : "radius"}:`;
    const block = css.slice(css.indexOf(selector), css.indexOf("\n}", css.indexOf(selector)));
    const site = Object.fromEntries(
      [...block.matchAll(/^\s+--([a-z-]+): (#[\da-f]{6});/gimu)].map((m) => [m[1], m[2]]),
    );
    expect(Object.keys(site).length).toBeGreaterThan(20);
    expect(tokens).toMatchObject(site);

    const spec = JSON.parse(readFileSync("design-spec/themes.json", "utf8"));
    expect(spec.characters[character].themes[mode].sourceColorInventory).toEqual(
      [...new Set(Object.values(tokens))].toSorted(),
    );
  });
});

describe("the retired look", () => {
  it("leaves no old character colour or font in the themes, the worlds or the site", () => {
    const old =
      /#(?:4fd8f0|0aa3c2|07718f|c2708a|b08d57|e0899f|d4ad72|2458c5|5b8cff)\b|Space Grotesk|Karla|Archivo|Cormorant/iu;
    const files = [
      ...characters.map((id) => `registry/items/themes/anuime-theme-${id}/_registry.mdx`),
      "registry/items/lib/anuime-world/anuime-world.ts",
      "src/lib/anuime/concept-art.ts",
      "src/styles.css",
      "src/fonts.css",
      "design-spec/themes.json",
      "design-spec/components.json",
      "package.json",
    ];
    expect(files.filter((file) => old.test(readFileSync(file, "utf8")))).toEqual([]);
  });
});
