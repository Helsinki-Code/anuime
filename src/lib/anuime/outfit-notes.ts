import type { CharacterId } from "./characters";
import { characterBibles } from "./universe/bible";

const plain = (text: string) => text.toLowerCase().replaceAll("’", "'").replaceAll("-", " ");

/**
 * The bible's note for an outfit picture. The whole label is matched before its first word,
 * because "Signal Guard" and "Signal Stitch" start the same way.
 */
export function bibleOutfit(character: CharacterId, label: string, index: number) {
  const outfits = characterBibles[character].look.outfits;
  const whole = plain(label);
  const firstWord = whole.split(/[\s']/u)[0] ?? "";
  return (
    outfits.find((outfit) => plain(outfit.name).includes(whole)) ??
    outfits.find((outfit) => plain(outfit.name).includes(firstWord)) ??
    outfits[index]
  );
}
