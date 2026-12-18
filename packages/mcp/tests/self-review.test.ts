import { describe, expect, it } from "vitest";

import { listRegistryItems } from "../src/repository.js";
import { reviewCode } from "../src/review.js";
import type { CharacterId } from "../src/schema.js";

// Waiting and transition states are the only places a character's power may
// animate (design-spec/laws.json, global.two-tier). Everything else is a workhorse.
const expressiveName = /(?:loader|reveal|success|empty-state)/u;
const characterName = /(?:^|-)(kira|mochi|atlas)(?:-|$)/u;

const characterItems = listRegistryItems().flatMap((item) => {
  const character = characterName.exec(item.name)?.[1] as CharacterId | undefined;
  return character && item.type !== "registry:theme" ? [{ item, character }] : [];
});

describe("AnUIme's own character components pass anuime_review", () => {
  it("finds the character-native set", () => {
    expect(characterItems.length).toBeGreaterThanOrEqual(45);
  });

  it.each(characterItems.map(({ item, character }) => [item.name, item, character] as const))(
    "%s",
    (_name, item, character) => {
      const context = expressiveName.test(item.name) ? "expressive" : "workhorse";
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
