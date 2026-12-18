import { afterEach, describe, expect, it } from "vitest";

import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  setAnuimeDefaultCharacter,
} from "../../../registry/items/lib/anuime-recipe/anuime-recipe";

describe("project-wide default character", () => {
  afterEach(() => setAnuimeDefaultCharacter(undefined));

  it("keeps each component's own default until one is set", () => {
    expect(anuimeCharacter("atlas")).toBe("atlas");
    expect(resolveAnuimeRecipe().recipe.structureSystem).toBe("kira");
  });

  it("applies one character to every component once set", () => {
    setAnuimeDefaultCharacter("mochi");
    expect(anuimeCharacter("atlas")).toBe("mochi");
    expect(anuimeCharacter("kira")).toBe("mochi");
    expect(resolveAnuimeRecipe().recipe.structureSystem).toBe("mochi");
  });

  it("lets an explicit character win", () => {
    setAnuimeDefaultCharacter("mochi");
    expect(resolveAnuimeRecipe(undefined, "atlas").recipe.structureSystem).toBe("atlas");
  });
});
