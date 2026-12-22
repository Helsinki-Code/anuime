import type { AnuimeCharacter } from "@/lib/anuime-recipe";

import characterItems from "../../../design-spec/character-items.json";

export type CharacterItemKind = keyof typeof characterItems;

const owners = new Map<string, { kind: CharacterItemKind; character: AnuimeCharacter | "all" }>();
for (const kind of Object.keys(characterItems) as CharacterItemKind[]) {
  for (const [character, names] of Object.entries(characterItems[kind])) {
    for (const name of names) {
      owners.set(name, { kind, character: character as AnuimeCharacter | "all" });
    }
  }
}

/** Whose component it is, for the ones made for one character or for all three together. */
export function characterItem(name: string) {
  return owners.get(name);
}

/** Every special or signature component, in the order they are listed. */
export function characterItemNames(kind: CharacterItemKind) {
  return Object.values(characterItems[kind]).flat();
}
