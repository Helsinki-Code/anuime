import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { proScreens, screensFor } from "@/lib/anuime/pro-screens";
import { collections } from "@/shop/catalog";

import { ProCollection, proVariantCount } from "./pro-collection";
import { ProScreenView } from "./pro-screen";

describe("Pro collection", () => {
  it("defines exactly the 40 catalog screens, in catalog order", () => {
    expect(proScreens).toHaveLength(40);
    for (const [collection, titles] of Object.entries(collections))
      expect(screensFor(collection).map((s) => s.title)).toEqual(titles);
    expect(proVariantCount).toBe(120);
  });

  it("renders all 120 variants with only that character's system and unique ids", () => {
    for (const screen of proScreens)
      for (const character of ["kira", "mochi", "atlas"] as const) {
        const markup = renderToStaticMarkup(
          <ProScreenView screen={screen} character={character} />,
        );
        expect(markup.length).toBeGreaterThan(200);
        const systems = new Set(
          Array.from(markup.matchAll(/data-character-theme="([^"]+)"/g), (m) => m[1]),
        );
        expect(systems).toEqual(new Set([character]));
        const ids = Array.from(markup.matchAll(/ id="([^"]+)"/g), (m) => m[1]);
        expect(new Set(ids).size).toBe(ids.length);
      }
  });

  it("compares a screen across all three systems by default", () => {
    const markup = renderToStaticMarkup(<ProCollection collection="billing" />);
    for (const name of ["Kira", "Mochi", "Atlas"])
      expect(markup).toContain(`<figcaption>${name}</figcaption>`);
    expect(renderToStaticMarkup(<ProCollection collection="missing" />)).toBe("");
  });
});
