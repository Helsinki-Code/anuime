import type { ComponentType } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";

import { characterItem, characterItemNames } from "../registry/character-items";

const previews = import.meta.glob<{ Preview: ComponentType }>(
  "../../../registry/items/components/*/_preview.tsx",
  { eager: true },
);
const sources = import.meta.glob<string>("../../../registry/items/components/*/anuime-*.tsx", {
  eager: true,
  query: "?raw",
  import: "default",
});
const folder = (name: string) => `../../../registry/items/components/${name}`;
const names = [
  ...characterItemNames("specials"),
  ...characterItemNames("signature"),
  ...characterItemNames("powers"),
];

describe("the specials, signature components and powers", () => {
  it("lists 24 specials, 27 signature components and 21 powers, each once", () => {
    expect(characterItemNames("specials")).toHaveLength(24);
    expect(characterItemNames("signature")).toHaveLength(27);
    expect(characterItemNames("powers")).toHaveLength(21);
    expect(new Set(names).size).toBe(72);
  });

  it.each(names)("%s draws its preview in its owner's style, with every control named", (name) => {
    const { Preview } = previews[`${folder(name)}/_preview.tsx`];
    const html = renderToStaticMarkup(<Preview />).replace(/<style[\s\S]*?<\/style>/gu, "");
    const owner = characterItem(name)!.character;
    const drawn = new Set([...html.matchAll(/data-character="(\w+)"/gu)].map((match) => match[1]));
    expect(owner === "all" ? drawn.size > 0 : [...drawn].join() === owner).toBe(true);

    for (const [, attributes, inside] of html.matchAll(/<button([^>]*)>([\s\S]*?)<\/button>/gu)) {
      const words = inside
        .replace(/<[^>]*aria-hidden="true"[^>]*>[^<]*/gu, "")
        .replace(/<[^>]*>/gu, "");
      expect(/aria-label(?:ledby)?="[^"]+"/u.test(attributes) || words.trim().length > 0).toBe(
        true,
      );
    }
    for (const [picture] of html.matchAll(/<img[^>]*>/gu)) expect(picture).toMatch(/ alt="/u);
  });

  it.each(names)("%s keeps its styles to itself and points its pictures at anuime.com", (name) => {
    const source = sources[`${folder(name)}/${name}.tsx`];
    const css = /const css = `([\s\S]*?)`;/u.exec(source)?.[1] ?? "";
    const strangers = css
      .split("\n")
      .filter((line) => /^[.#\w[]/u.test(line) && !line.includes(name) && !line.startsWith("@"));
    expect(strangers).toEqual([]);
    // Installed projects don't have this site's public folder.
    expect(source).not.toMatch(/["'`]\/characters\//u);
  });
});
