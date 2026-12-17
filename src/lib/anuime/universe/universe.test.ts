import { describe, expect, it } from "vitest";

import {
  audioLedger,
  characterCanon,
  chooseLine,
  cinematics,
  clipCategories,
  clipInventory,
  clipQuota,
  createPerformer,
  dialogue,
  dialogueCooldown,
  performerReducer,
  sfxCatalog,
  statePriority,
} from ".";
import type { CharacterId } from ".";

const ids: CharacterId[] = ["kira", "mochi", "atlas"];

describe("character canon", () => {
  it("defines every attribute for the three characters", () => {
    for (const id of ids) {
      const canon = characterCanon[id];
      expect(canon.id).toBe(id);
      expect(canon.weapon.name.length).toBeGreaterThan(0);
      expect(canon.ability.beats.length).toBeGreaterThanOrEqual(3);
      expect(canon.mannerisms.length).toBeGreaterThanOrEqual(5);
      expect(Object.keys(canon.interaction)).toHaveLength(10);
    }
  });
});

describe("dialogue", () => {
  it("ships 40 lines per character, 240 localized strings in total", () => {
    let strings = 0;
    for (const id of ids) {
      expect(dialogue[id]).toHaveLength(40);
      for (const line of dialogue[id]) {
        expect(line.text.en.trim()).not.toBe("");
        expect(line.text.ja.trim()).not.toBe("");
        expect(line.review.ja).toBe("needs-native-review");
        strings += 2;
      }
      expect(new Set(dialogue[id].map((line) => line.id)).size).toBe(40);
    }
    expect(strings).toBe(240);
  });

  it("keeps the plan's canonical lines", () => {
    expect(dialogue.kira[0].text).toEqual({
      en: "You're here. Let's begin.",
      ja: "来たか。始めよう。",
    });
    expect(dialogue.mochi.find((l) => l.id === "mochi.signature.1")!.text.ja).toBe(
      "あなたの夢を形にしよう！",
    );
    expect(dialogue.atlas.find((l) => l.id === "atlas.error.1")!.text.en).toBe(
      "Found the fault. Let's fix it.",
    );
  });
});

describe("clip inventory", () => {
  it("has 30 clips per character in the planned category split", () => {
    for (const id of ids) {
      expect(clipInventory[id]).toHaveLength(30);
      for (const category of clipCategories) {
        expect(clipInventory[id].filter((clip) => clip.category === category)).toHaveLength(
          clipQuota[category],
        );
      }
      for (const clip of clipInventory[id]) {
        const { anticipation, movement, impact, followThrough } = clip.phases;
        expect(anticipation).toBeLessThanOrEqual(movement);
        expect(movement).toBeLessThanOrEqual(impact);
        expect(impact).toBeLessThanOrEqual(followThrough);
      }
    }
  });
});

describe("performer runtime", () => {
  it("lets higher priorities interrupt and ignores lower ones mid-performance", () => {
    let p = createPerformer("kira", 0);
    p = performerReducer(p, { type: "request", state: "signature", at: 0 });
    expect(p.state).toBe("signature");
    p = performerReducer(p, { type: "request", state: "attention", at: 100 });
    expect(p.state).toBe("signature");
    p = performerReducer(p, { type: "request", state: "departure", at: 200 });
    expect(p.state).toBe("departure");
  });

  it("queues success behind a signature and returns to idle afterwards", () => {
    let p = createPerformer("mochi", 0);
    p = performerReducer(p, { type: "request", state: "signature", at: 0 });
    p = performerReducer(p, { type: "request", state: "success", at: 50 });
    expect(p.queued).toBe("success");
    p = performerReducer(p, { type: "tick", at: p.endsAt! });
    expect(p.state).toBe("success");
    p = performerReducer(p, { type: "tick", at: p.endsAt! });
    expect(p.state).toBe("idle");
    expect(p.endsAt).toBeNull();
  });

  it("idle is always interruptible", () => {
    for (const state of Object.keys(statePriority)) {
      if (state === "speaking" || state === "idle") continue;
      const p = performerReducer(createPerformer("atlas"), {
        type: "request",
        state: state as never,
        at: 1,
      });
      expect(p.state).toBe(state);
    }
  });

  it("plays one line at a time with cooldowns against repetition", () => {
    let p = createPerformer("atlas", 0);
    p = performerReducer(p, { type: "speak", event: "greeting", at: 0 });
    const first = p.voice!.line.id;
    p = performerReducer(p, { type: "speak", event: "success", at: 10 });
    expect(p.voice!.line.id).toBe(first);
    p = performerReducer(p, { type: "tick", at: p.voice!.endsAt });
    expect(p.voice).toBeNull();
    // Same event inside its cooldown stays silent.
    p = performerReducer(p, { type: "speak", event: "greeting", at: 3_000 });
    expect(p.voice).toBeNull();
    // After the event cooldown the other greeting line plays, not the repeated one.
    p = performerReducer(p, { type: "speak", event: "greeting", at: dialogueCooldown.eventMs + 1 });
    expect(p.voice!.line.id).not.toBe(first);
    expect(chooseLine(p, "greeting", dialogueCooldown.eventMs * 3)).toBeNull();
  });
});

describe("audio and cinematics", () => {
  it("records 45+ character effects with separate playback and redistribution rights", () => {
    expect(sfxCatalog.length).toBeGreaterThanOrEqual(45);
    for (const asset of audioLedger) {
      expect(asset.rights).toHaveProperty("websitePlayback");
      expect(asset.rights).toHaveProperty("customerRedistribution");
      expect(asset.license.length).toBeGreaterThan(0);
    }
    expect(audioLedger.filter((a) => a.kind === "music")).toHaveLength(3);
    expect(audioLedger.filter((a) => a.kind === "cinematic-music")).toHaveLength(3);
  });

  it("authors a 12-18 second introduction per character", () => {
    for (const id of ids) {
      expect(cinematics[id].durationSeconds).toBeGreaterThanOrEqual(12);
      expect(cinematics[id].durationSeconds).toBeLessThanOrEqual(18);
    }
  });
});
