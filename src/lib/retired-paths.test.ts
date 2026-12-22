import { existsSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { retiredPathRules, retiredPaths } from "./retired-paths";

describe("retired picture addresses", () => {
  const entries = Object.entries(retiredPaths);

  it("covers all 15 portraits and character sheets of the first cast", () => {
    const expected = [
      ...["kira", "mochi", "atlas"].flatMap((id) =>
        ["png", "webp"].map((type) => `/characters/${id}-key-art.${type}`),
      ),
      ...["kira-signal-cut", "mochi-dream-cache", "atlas-gridforge"].flatMap((name) =>
        ["avif", "png", "webp"].map((type) => `/characters/${name}-sheet.${type}`),
      ),
    ];
    expect(Object.keys(retiredPaths).toSorted()).toEqual(expected.toSorted());
  });

  it.each(entries)("%s is gone and leads to a picture of the same character", (from, to) => {
    expect(existsSync(`public${from}`)).toBe(false);
    expect(existsSync(`public${to}`)).toBe(true);
    // One hop only: a replacement may not be retired itself.
    expect(Object.keys(retiredPaths)).not.toContain(to);
    const character = /kira|mochi|atlas/u.exec(from)?.[0];
    expect(to).toMatch(new RegExp(`/${character}(?:1\\.|-)`, "u"));
  });

  it("redirects every address permanently", () => {
    expect(Object.keys(retiredPathRules)).toEqual(Object.keys(retiredPaths));
    for (const [from, to] of entries)
      expect(retiredPathRules[from]).toEqual({ redirect: { to, status: 308 } });
  });
});
