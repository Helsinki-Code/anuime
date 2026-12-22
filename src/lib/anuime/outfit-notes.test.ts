import { describe, expect, it } from "vitest";

import { conceptArt } from "./concept-art";
import { bibleOutfit } from "./outfit-notes";

const captions = {
  kira: {
    Formal: "Flashbacks and scenes with Sei",
    "Signal Guard": "Default and in combat",
    "Off Duty": "Slice-of-life scenes",
    "Signal Stitch": "End of the arc",
  },
  mochi: {
    Weaver: "Default and in magic scenes",
    Pyjamas: "Slice-of-life scenes",
    "Night Market": "Scenes in Signal District",
    "Everyone’s Dream": "End of the arc",
  },
  atlas: {
    Rig: "Default and in combat",
    "Hangar Shift": "Slice-of-life scenes",
    "Lattice Era": "Flashbacks with Sei",
    "Three Keys": "End of the arc",
  },
} as const;

describe("outfit captions", () => {
  it.each(["kira", "mochi", "atlas"] as const)("%s's four outfits show their own note", (id) => {
    const shown = Object.fromEntries(
      conceptArt[id].outfits.map(({ label }, index) => [
        label,
        bibleOutfit(id, label, index)?.when,
      ]),
    );
    expect(shown).toEqual(captions[id]);
  });
});
