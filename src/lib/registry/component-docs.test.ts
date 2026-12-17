import { describe, expect, it } from "vitest";

import {
  playgroundComponentId,
  playgroundScene,
  studioLink,
} from "../../components/docs/component-playground";
import { sceneCatalog, supportsCharacter } from "../anuime/scene-catalog";
import { importScene } from "../anuime/scenes";
import { accessibilityNotes } from "./accessibility-notes";
import { registryNavigationItems } from "./catalog-navigation";
import { itemRole, relatedItems } from "./related-items";

describe("component docs", () => {
  it("derives accessibility notes only from what the source does", () => {
    const notes = accessibilityNotes([
      '<p role="status">Saved</p><span aria-hidden="true" /><input aria-invalid aria-describedby="hint" />',
      "@media (prefers-reduced-motion: reduce) {}",
    ]).map((note) => note.id);
    expect(notes).toEqual(["status", "described", "invalid", "decorative", "reduced-motion"]);
    expect(accessibilityNotes(["<div />"])).toEqual([]);
  });

  it("relates the same role across characters, then same-character siblings", () => {
    expect(itemRole("anuime-kira-blade-button")).toBe("button");
    const related = relatedItems(
      registryNavigationItems.find((item) => item.name === "anuime-kira-blade-button")!,
      registryNavigationItems,
    ).map((item) => item.name);
    expect(related).toContain("anuime-button");
    expect(related.some((name) => name.startsWith("anuime-mochi-"))).toBe(true);
    expect(related).not.toContain("anuime-kira-blade-button");
    expect(related.length).toBeLessThanOrEqual(6);
  });

  it("builds a valid one-component scene for every playground component", () => {
    for (const id of Object.keys(sceneCatalog)) {
      const definition = sceneCatalog[id];
      expect(playgroundComponentId(definition.registryName)).toBeDefined();
      const character = (["kira", "mochi", "atlas"] as const).find((value) =>
        supportsCharacter(id, value),
      )!;
      const scene = playgroundScene(id, { character, lighting: "light", motion: "still" });
      const link = studioLink(scene);
      const result = importScene(
        decodeURIComponent(link.slice("/studio#scene=".length)),
        sceneCatalog,
      );
      expect({ id, motion: result.document?.recipe.motionLevel }).toEqual({ id, motion: "still" });
    }
  });
});
