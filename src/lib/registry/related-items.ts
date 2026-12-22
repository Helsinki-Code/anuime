const characterPrefix = /^anuime-(kira|mochi|atlas)-/;

/** The character a native item belongs to, if any. */
export function itemCharacter(name: string) {
  return characterPrefix.exec(name)?.[1];
}

/** The role an item plays, with the namespace and character removed: "blade-button" -> "button". */
export function itemRole(name: string) {
  const bare = name.replace(characterPrefix, "").replace(/^anuime-/, "");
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
  const sameRole = candidates.filter((other) => itemRole(other.name) === role);
  const sameCharacter = character
    ? candidates.filter(
        (other) => itemCharacter(other.name) === character && !sameRole.includes(other),
      )
    : [];
  return [...sameRole, ...sameCharacter].slice(0, limit);
}
