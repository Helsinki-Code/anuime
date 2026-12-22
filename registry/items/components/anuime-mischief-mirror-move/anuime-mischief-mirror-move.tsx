"use client";

import { AnuimePower, type AnuimeMove, type AnuimePowerProps } from "@/lib/anuime-power";
import {
  anuimeInks,
  clamp,
  span,
  mix,
  easeOut,
  easeIn,
  overshoot,
  hump,
} from "@/lib/anuime-power-pen";

const words = {
  title: "Party list",
  first: "The first one",
  second: "Definitely real",
  third: "Also real",
};

/** The move itself: how it is drawn at any moment, and what it sounds like. */
export const mischiefMirrorMove: AnuimeMove<typeof words> = {
  name: "Mischief Mirror",
  character: "mochi",
  job: "Duplicate. The copies are quite pleased about it.",
  seconds: 2.2,
  pace: 2.32,

  pictures: ["luminelle", "grin"],
  words,
  caption: "A tap on glass and a giggle",
  ending: "There are three cards now, and somebody is peeking over each one.",
  draw({ ctx, color, fade, place, box, text, wash, sprite, pearl, twinkle }, t, w, h, words) {
    wash(w, h);
    const W = Math.min(188, w * 0.29),
      H = 128,
      y = h * 0.6,
      tap = 0.42,
      G = [-1, 0, 1];
    const card = (n: string, i: number, a: number, g: number) =>
      fade(a, () => {
        if (g > 0)
          fade(g, () => {
            ctx.save();
            ctx.beginPath();
            ctx.rect(-W, -H * 2, W * 2, H * 1.52);
            ctx.clip();
            sprite("grin", 0, -H / 2 + 76 - easeOut(g) * 96, 140, {});
            ctx.restore();
          });
        box(-W / 2, -H / 2, W, H, 26, color.panel);
        text(words.title, 0, -26, 23, color.ink, { align: "center", face: "mochi", weight: 700 });
        text(n, 0, 4, 19, color.mute, { align: "center", face: "mochi", weight: 500 });
        for (let j = 0; j < 3; j++) pearl(-24 + j * 24, 36, 8, j + i);
      });
    G.forEach((s, j) => {
      const d = tap + 0.06 + (j === 1 ? 0 : 0.14 * (j ? 2 : 1)),
        k = overshoot(span(t, d, d + 0.5)),
        pk = overshoot(span(t, d + 0.5 + j * 0.09, d + 0.85 + j * 0.09)),
        wob = Math.sin((t - d) * 17) * 0.05 * (1 - span(t, 1.5, 2.1)) * (pk > 0.1 ? 1 : 0);
      if (!s)
        return place(
          w / 2,
          y,
          () => card(words.first, j, 1, pk),
          wob,
          1 - 0.1 * hump(span(t, tap, tap + 0.2)),
        );
      if (k <= 0) return;
      [2, 1].forEach((e) =>
        place(mix(w / 2, w / 2 + s * (W + 18), k * (1 - e * 0.12)), y, () =>
          fade(0.35 * (1 - span(t, d + 0.3, d + 0.6)), () =>
            box(-W / 2, -H / 2, W, H, 26, e > 1 ? anuimeInks.lavender : anuimeInks.pink),
          ),
        ),
      );
      place(
        mix(w / 2, w / 2 + s * (W + 18), k),
        y - hump(clamp(k)) * 30,
        () => card(s < 0 ? words.second : words.third, j, 1, pk),
        wob,
        clamp(0.6 + k * 0.4, 0, 1.2),
      );
    });
    const z = span(t, 0.08, tap);
    sprite(
      "luminelle",
      w / 2 + 6,
      y - H / 2 - 4 - (1 - easeIn(z)) * 80 - easeOut(span(t, tap, tap + 0.35)) * 210,
      62,
      { r: Math.PI / 2 + 0.2, ax: 0.95, a: span(t, 0, 0.12) * (1 - span(t, tap + 0.1, tap + 0.4)) },
    );
    for (let i = 0; i < 10; i++)
      twinkle(
        w / 2 + Math.cos(i * 0.63) * easeOut(span(t, tap, tap + 0.6)) * 170,
        y - H / 2 + Math.sin(i * 0.63) * easeOut(span(t, tap, tap + 0.6)) * 70,
        12,
        t > tap ? 1 - span(t, tap + 0.2, tap + 0.7) : 0,
      );
  },
  score: (voice) => {
    voice.chime(0.42, 1046, 0.2);
    [0.62, 0.92, 1.0, 1.09, 1.18].forEach((q, i) =>
      voice.chime(q, [1318, 1568, 1760, 2093, 1760][i], 0.12),
    );
    [1.3, 1.37, 1.44, 1.51].forEach((q, i) =>
      voice.tone(q, 900 + (i % 2) * 260, { d: 0.07, v: 0.07, to: 1300, wet: 0.2 }),
    );
  },
};

export type AnuimeMischiefMirrorMoveProps = AnuimePowerProps<typeof words>;

/** Duplicate. One tap of the staff and the copies slide out, quite pleased about it. */
export function AnuimeMischiefMirrorMove(props: AnuimeMischiefMirrorMoveProps) {
  return <AnuimePower move={mischiefMirrorMove} {...props} />;
}
