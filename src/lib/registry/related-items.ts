import { characterItem } from "./character-items";

/** The character an item is made for, if it is one character's own. */
export function itemCharacter(name: string) {
  const owner = characterItem(name)?.character;
  return owner === "all" ? undefined : owner;
}

/** The role an item plays, with the namespace removed: "cut-button" -> "button". */
export function itemRole(name: string) {
  const bare = name.replace(/^anuime-/, "");
  // An icon button is a different control from a button, so it is not "the same role".
  if (bare.endsWith("icon-button")) return "icon-button";
  return bare.split("-").at(-1) ?? bare;
}

type Named = { name: string; type: string; title: string };

/**
 * Related items: the same role in other character systems first (the button for each character),
 * then siblings from the same character system. Generic and native items of a type stay together.
 */
export function relatedItems<T extends Named>(item: Named, items: readonly T[], limit = 6): T[] {
  if (!item.name.startsWith("anuime")) return [];
  const role = itemRole(item.name);
  const character = itemCharacter(item.name);
  const candidates = items.filter(
    (other) =>
      other.name !== item.name && other.type === item.type && other.name.startsWith("anuime-"),
  );
  // One character's own item leads to the other characters' own before the shared ones.
  const sameRole = candidates
    .filter((other) => itemRole(other.name) === role)
    .toSorted((a, b) =>
      character ? Number(!itemCharacter(a.name)) - Number(!itemCharacter(b.name)) : 0,
    );
  const sameCharacter = character
    ? candidates.filter(
        (other) => itemCharacter(other.name) === character && !sameRole.includes(other),
      )
    : [];
  return [...sameRole, ...sameCharacter].slice(0, limit);
}
