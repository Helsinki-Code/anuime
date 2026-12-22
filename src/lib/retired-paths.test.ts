import { existsSync } from "node:fs";

import { describe, expect, it } from "vitest";

import {
  movedPages,
  retiredItemPaths,
  retiredItems,
  retiredPathRules,
  retiredPaths,
} from "./retired-paths";

describe("retired picture addresses", () => {
  const entries = Object.entries(retiredPaths);

  it("covers the 15 portraits and sheets of the first cast and the 3 home paintings", () => {
    const expected = [
      ...["kira", "mochi", "atlas"].flatMap((id) =>
        ["png", "webp"].map((type) => `/characters/${id}-key-art.${type}`),
      ),
      ...["kira-signal-cut", "mochi-dream-cache", "atlas-gridforge"].flatMap((name) =>
        ["avif", "png", "webp"].map((type) => `/characters/${name}-sheet.${type}`),
      ),
      ...["kira", "mochi", "atlas"].map((id) => `/characters/concepts/${id}-hero-scene.webp`),
    ];
    expect(Object.keys(retiredPaths).toSorted()).toEqual(expected.toSorted());
  });

  it.each(entries)("%s is gone and leads to a picture of the same character", (from, to) => {
    expect(existsSync(`public${from}`)).toBe(false);
    expect(existsSync(`public${to}`)).toBe(true);
    // One hop only: a replacement may not be retired itself.
    expect(Object.keys(retiredPaths)).not.toContain(to);
    const character = /kira|mochi|atlas/u.exec(from)?.[0];
    expect(to).toMatch(new RegExp(`/${character}(?:[12]\\.|-)`, "u"));
  });

  it("redirects every address permanently", () => {
    expect(Object.keys(retiredPathRules)).toEqual([
      ...Object.keys(retiredPaths),
      ...Object.keys(movedPages),
      ...Object.keys(retiredItemPaths),
    ]);
    for (const [from, to] of [...entries, ...Object.entries(retiredItemPaths)])
      expect(retiredPathRules[from]).toEqual({ redirect: { to, status: 308 } });
  });

  it("sends /motion to the powers page for good", () => {
    expect(existsSync("src/routes/motion.tsx")).toBe(false);
    expect(existsSync("src/routes/powers.tsx")).toBe(true);
    expect(retiredPathRules["/motion"]).toEqual({ redirect: { to: "/powers", status: 308 } });
  });
});

describe("retired components and blocks", () => {
  it("covers the 36 components made for one character before the specials, and 2 renamed blocks", () => {
    expect(Object.keys(retiredItems.components)).toHaveLength(36);
    expect(Object.keys(retiredItems.blocks)).toHaveLength(2);
  });

  it.each(
    Object.entries(retiredItems).flatMap(([section, items]) =>
      Object.entries(items).map(([from, to]) => [section, from, to as string | null] as const),
    ),
  )("%s: %s is gone and its replacement is in the registry", (section, from, to) => {
    const prefix = section === "components" ? "anuime-" : "";
    expect(existsSync(`registry/items/${section}/${prefix}${from}`)).toBe(false);
    const target = to
      ? `registry/items/${section}/${prefix}${to}/_registry.mdx`
      : `src/routes/${section}[.]md.ts`;
    expect(existsSync(target)).toBe(true);
    expect(retiredItemPaths[`/${section}/${prefix}${from}`]).toBeDefined();
  });
});
