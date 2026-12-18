import { sfxCatalog } from "./sfx";
import type { AudioAssetRecord, CharacterId } from "./types";

/**
 * License ledger for every audio asset (2.5 plan, section 6).
 *
 * Website playback rights and customer redistribution rights are recorded separately. Entries
 * with `src: null` are planned assets that still need recording or licensing; the runtime never
 * tries to play them.
 */
const characters: readonly CharacterId[] = ["kira", "mochi", "atlas"];

const procedural = (id: string, character: CharacterId, caption: string): AudioAssetRecord => ({
  id,
  kind: "sfx",
  character,
  src: null,
  provider: "AnUIme (procedural Web Audio recipe)",
  license: "Original work, project-owned",
  source: "src/lib/anuime/universe/sfx.ts",
  permittedUsage: "Website playback and inclusion in customer packages",
  rights: { websitePlayback: true, customerRedistribution: true },
  caption,
  status: "approved",
  version: "1",
});

const planned = (
  id: string,
  kind: AudioAssetRecord["kind"],
  character: CharacterId,
  permittedUsage: string,
): AudioAssetRecord => ({
  id,
  kind,
  character,
  src: null,
  provider: "To be contracted",
  license: "Pending: commercially licensed synthetic voice or composer agreement",
  source: "Not yet recorded",
  permittedUsage,
  rights: { websitePlayback: false, customerRedistribution: false },
  status: "placeholder",
  version: "0",
});

export const audioLedger: readonly AudioAssetRecord[] = [
  ...sfxCatalog.map((recipe) =>
    procedural(`sfx.${recipe.character}.${recipe.id}`, recipe.character, recipe.caption),
  ),
  ...characters.flatMap((character) => [
    planned(`music.${character}.environment`, "music", character, "Website playback (loop)"),
    planned(`music.${character}.cinematic`, "cinematic-music", character, "Website playback"),
    planned(`voice.${character}.en`, "voice", character, "Website playback of 40 lines"),
    planned(`voice.${character}.ja`, "voice", character, "Website playback of 40 lines"),
  ]),
];

/** Assets that may be played on the website right now. */
export function playableAssets() {
  return audioLedger.filter((asset) => asset.rights.websitePlayback && asset.status === "approved");
}
