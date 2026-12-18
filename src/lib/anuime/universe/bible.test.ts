import { describe, expect, it } from "vitest";

import { characterBibles, characterCanon, dialogue, sharedStory } from ".";
import type { CharacterId } from ".";

const ids: CharacterId[] = ["kira", "mochi", "atlas"];

describe("character bibles", () => {
  it.each(ids)("%s has a complete bible", (id) => {
    const bible = characterBibles[id];
    expect(bible.id).toBe(id);
    expect(bible.origin.chapters.length).toBeGreaterThanOrEqual(3);
    expect(bible.personality.traits).toHaveLength(7);
    expect(bible.speech.rules).toHaveLength(6);
    expect(bible.speech.catchphrases.length).toBeGreaterThanOrEqual(3);
    expect(bible.speech.sampleLines).toHaveLength(7);
    expect(bible.weapon.rules).toHaveLength(4);
    expect(bible.arc.beats).toHaveLength(7);
    expect(bible.look.outfits).toHaveLength(4);
    expect(bible.age - bible.ageAtFracture).toBe(9);
  });

  it.each(ids)("%s has exactly one signature move and one ultimate", (id) => {
    const moves = characterBibles[id].combat.moves;
    expect(moves.filter((move) => move.signature).map((move) => move.name)).toEqual([
      characterCanon[id].ability.name,
    ]);
    expect(moves.filter((move) => move.ultimate)).toHaveLength(1);
  });

  it("links each character to the other two and to the Redactor", () => {
    for (const id of ids) {
      const linked = characterBibles[id].relationships.flatMap((person) =>
        person.character ? [person.character] : [],
      );
      expect(linked.toSorted()).toEqual(ids.filter((other) => other !== id).toSorted());
      expect(
        characterBibles[id].relationships.some((person) =>
          person.name.includes(sharedStory.villain.name),
        ),
      ).toBe(true);
    }
  });

  it("gives the team loop one step per character", () => {
    expect(sharedStory.teamLoop.map((step) => step.character)).toEqual(ids);
    expect(sharedStory.worlds.map((world) => world.name)).toEqual(
      ids.map((id) => characterCanon[id].world),
    );
  });

  it("uses each character's catchphrase in their voice lines", () => {
    const text = (id: CharacterId) => dialogue[id].map((line) => line.text.en).join(" ");
    expect(text("kira")).toContain("One clean cut.");
    expect(text("mochi")).toContain("New Friend");
    expect(text("atlas")).toContain("System locked.");
  });
});
