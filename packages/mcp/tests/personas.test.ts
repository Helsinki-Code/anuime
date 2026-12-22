import { describe, expect, it } from "vitest";

import { castCharacters, getPersonaPack, listCharacters } from "../src/personas.js";
import { CastResultSchema, PersonaPackSchema } from "../src/schema.js";

describe("AnUIme persona packs", () => {
  it.each(["kira", "mochi", "atlas"] as const)(
    "%s is schema-valid, compact, and complete",
    (character) => {
      const pack = getPersonaPack(character);

      expect(PersonaPackSchema.parse(pack)).toEqual(pack);
      expect(pack.estimatedTokens).toBeLessThanOrEqual(1500);
      expect(pack.motifLaws).toHaveLength(7);
      expect(pack.componentCli.workhorseItems).toHaveLength(60);
      expect(pack.componentCli.expressiveItems).toHaveLength(8);
      expect(pack.componentCli.signatureItems).toHaveLength(11);
      expect(pack.componentCli.powerItems).toHaveLength(9);
      expect(pack.tokenLadders.light["--background"]).toMatch(/^#/u);
      expect(pack.tokenLadders.dark["--background"]).toMatch(/^#/u);
      expect(pack.goldenDirective).toBe(
        "Install what exists in the registry; hand-write only what doesn't, under these laws.",
      );
    },
  );

  it("lists exactly the three canonical characters", () => {
    expect(listCharacters().map((character) => character.id)).toEqual(["kira", "mochi", "atlas"]);
  });

  it("casts path assignments without averaging their systems", () => {
    const assignments = {
      "/dashboard": "kira",
      "/dashboard/settings": "kira",
      "/marketing": "atlas",
    } as const;
    const result = castCharacters(assignments, "Build a settings page");

    expect(CastResultSchema.parse(result)).toEqual(result);
    expect(result.assignments).toEqual(assignments);
    expect(result.assignments["/dashboard/settings"]).toBe("kira");
    expect(result.personaPacks.map((pack) => pack.character)).toEqual(["kira", "atlas"]);
    expect(result.compositionRules.join(" ")).toContain("structural owner");
    expect(result.compositionRules.join(" ")).toContain("do not average");
    expect(result.compositionRules).toHaveLength(5);
  });

  it("rejects a cast whose assignments resolve to one distinct character", () => {
    expect(() =>
      castCharacters({
        "/dashboard": "kira",
        "/settings": "kira",
      }),
    ).toThrow("cast requires at least two distinct characters.");
  });

  it("publishes token ladders under the names the theme installs", () => {
    const pack = getPersonaPack("mochi");
    expect(Object.keys(pack.tokenLadders.light)).toEqual(Object.keys(pack.tokenLadders.dark));
    expect(pack.tokenLadders.light["--anuime-accent"]).toMatch(/^#/u);
    expect(pack.tokenLadders.light["--muted-foreground"]).toMatch(/^#/u);
    expect(pack.tokenLadders.light).not.toHaveProperty("--rose");
    expect(pack.tokenLadders.light).not.toHaveProperty("--muted-fg");
  });

  it("treats /app and /app/ as one scope", () => {
    const merged = castCharacters({ "/app": "kira", "/app/": "kira", "/blog": "mochi" });
    expect(Object.keys(merged.assignments)).toEqual(["/app", "/blog"]);
    expect(merged.warnings.join(" ")).toContain("same scope");
    expect(merged.personaPacks.map((pack) => pack.character)).toEqual(["kira", "mochi"]);

    expect(() => castCharacters({ "/app": "kira", "/app/": "mochi" })).toThrow("same scope");
  });

  it("flags a nested scope with a different owner and gives per-scope guidance", () => {
    const result = castCharacters({ "/app": "kira", "/app/help": "mochi" });
    expect(result.warnings.join(" ")).toContain("nested scope wins");
    expect(result.scopes.find((scope) => scope.path === "/app/help")).toMatchObject({
      character: "mochi",
      themeItem: "anuime-theme-mochi",
    });
  });
});
