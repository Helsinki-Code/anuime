import { existsSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { pausedPageRules, retiredPathRules, retiredPaths } from "./retired-paths";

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
    expect(Object.keys(retiredPathRules)).toEqual(Object.keys(retiredPaths));
    for (const [from, to] of entries)
      expect(retiredPathRules[from]).toEqual({ redirect: { to, status: 308 } });
  });

  it("sends /motion to the characters for now, not for good", () => {
    expect(existsSync("src/routes/motion.tsx")).toBe(false);
    expect(pausedPageRules).toEqual({
      "/motion": { redirect: { to: "/characters", status: 307 } },
    });
  });
});
