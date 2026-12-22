import { describe, expect, it } from "vitest";

import { listRegistryItems, readDesignSpec } from "../src/repository.js";
import { reviewCode } from "../src/review.js";
import type { CharacterId } from "../src/schema.js";

// The items made for one character, by their names in design-spec/character-items.json, plus the
// blocks and helpers that carry a character's name.
const own =
  readDesignSpec<Record<"specials" | "signature" | "powers", Record<string, string[]>>>(
    "character-items.json",
  );
const owners = new Map(
  Object.values(own).flatMap((group) =>
    Object.entries(group).flatMap(([owner, names]) => names.map((name) => [name, owner] as const)),
  ),
);
const characterName = /(?:^|-)(kira|mochi|atlas)(?:-|$)/u;

const characterItems = listRegistryItems().flatMap((item) => {
  const character = owners.get(item.name) ?? characterName.exec(item.name)?.[1];
  return character && character !== "all" && item.type !== "registry:theme"
    ? [{ item, character: character as CharacterId }]
    : [];
});

describe("AnUIme's own character components pass anuime_review", () => {
  it("finds the 66 made for one character, and more", () => {
    expect(characterItems.length).toBeGreaterThanOrEqual(75);
  });

  it.each(characterItems.map(({ item, character }) => [item.name, item, character] as const))(
    "%s",
    (_name, item, character) => {
      const context = owners.has(item.name) ? "expressive" : "workhorse";
      const violations = item.files.flatMap((file) =>
        reviewCode(character, file.content, context, character).violations.map(
          (violation) =>
            `${file.path}:${violation.line} [${violation.ruleId}] ${violation.evidence}`,
        ),
      );
      expect(violations).toEqual([]);
    },
  );
});
