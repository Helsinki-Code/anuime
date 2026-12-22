"use client";

import { AnuimePower, type AnuimeMove, type AnuimePowerProps } from "@/lib/anuime-power";
import {
  anuimeInks,
  span,
  mix,
  easeOut,
  overshoot,
  hump,
  random,
  thin,
} from "@/lib/anuime-power-pen";

const words = {
  hot: "Too many builds at once",
  building: "Building",
  locked: "Locked. Back in ten minutes.",
};

/** The move itself: how it is drawn at any moment, and what it sounds like. */
export const overheatMove: AnuimeMove<typeof words> = {
  name: "Overheat",
  character: "atlas",
  job: "Limit reached. It glows, vents and locks itself shut.",
  seconds: 3.4,
  pace: 3.58,
  wide: true,
  pictures: ["fist"],
  words,
  caption: "Knocks getting faster, one strike and a long hiss of steam",
  ending: "The gauntlet is clamped shut and cooling. The line says when it opens again.",
  draw(
    { ctx, night, color, keep, fade, place, plate, dot, text, wash, veil, shake, sprite, bolt },
    t,
    w,
    h,
    words,
  ) {
    const heat = span(t, 0.1, 1.5),
      cool = span(t, 1.75, 3.1),
      H = heat * (1 - cool * 0.75),
      lock = 1.62,
      sh =
        t > 1.1 && t < lock ? 4 * span(t, 1.1, lock) : t > lock ? 9 * Math.exp(-(t - lock) * 9) : 0;
    wash(w, h);
    veil(w, h, H * 0.2, anuimeInks.furnace);
    const x = w * 0.46,
      y = h * 0.42;
    keep(() => {
      shake(t, sh);
      fade(H * 0.8, () => {
        const g = ctx.createRadialGradient(x, y, 20, x, y, 260);
        g.addColorStop(0, anuimeInks.orange);
        g.addColorStop(1, thin(anuimeInks.orange, 0));
        ctx.fillStyle = g;
        ctx.fillRect(x - 280, y - 280, 560, 560);
      });
      const kick = t < 1.5 ? 12 * Math.pow(1 - ((t * 5.2) % 1), 3) : 0,
        W = 158;
      sprite("fist", x + kick, y, W);
      sprite("fist", x + kick, y, W, { tint: anuimeInks.flame, a: H * 0.62 });
      const cl0 = overshoot(span(t, lock - 0.12, lock + 0.02));
      [-1, 1].forEach((s) =>
        fade(span(t, lock - 0.14, lock - 0.08), () =>
          place(x + s * 62 + 10, y + mix(-190, 0, cl0) * (s < 0 ? 1 : -1), () => {
            plate(-17, -98, 34, 196, 6, color.steel, color.bg, 3);
            bolt(0, -78, 9, 0, anuimeInks.steel);
            bolt(0, 78, 9, 0, anuimeInks.steel);
          }),
        ),
      );
    });
    for (let i = 0; i < 46; i++) {
      const d = lock + 0.12 + random(i) * 0.95,
        u = span(t, d, d + 0.8),
        s = i % 2 ? 1 : -1;
      if (u > 0 && u < 1)
        fade(0.5 * hump(u), () =>
          dot(
            x + s * (54 + easeOut(u) * 150 * (0.5 + random(i + 4))),
            y - 64 - easeOut(u) * 130 * random(i + 7) - u * 24,
            8 + u * 36,
            !night ? anuimeInks.cold : anuimeInks.iron,
          ),
        );
    }
    const n = 8,
      on = Math.round((t < lock ? heat : 1 - cool * 0.6) * 8),
      bw = (w - 96) / n;
    for (let i = 0; i < n; i++)
      plate(
        48 + i * bw + 2,
        h - 84,
        bw - 4,
        26,
        6,
        i < on ? (i > 4 ? color.hot : color.steel) : color.panel2,
      );
    text(
      t < lock ? (heat > 0.6 ? words.hot : words.building) : words.locked,
      48,
      h - 30,
      23,
      color.ink,
      { face: "atlas" },
    );
    text(on + " of 8", w - 48, h - 30, 23, on > 5 ? color.no : color.mute, {
      face: "atlas",
      align: "right",
    });
  },
  score: (voice) => {
    [0.05, 0.24, 0.43, 0.62, 0.82, 1.01, 1.2, 1.4].forEach((q, i) =>
      voice.thud(q, 96 + i * 12, 0.2 + i * 0.025),
    );
    voice.hum(0.6, 1, 0.1);
    voice.strike(1.62, 0.5);
    voice.ratchet(1.74, 0.26);
    voice.steam(1.8, 1.4, 0.2);
  },
};

export type AnuimeOverheatMoveProps = AnuimePowerProps<typeof words>;

/** Limit reached. It glows, vents and locks itself shut. */
export function AnuimeOverheatMove(props: AnuimeOverheatMoveProps) {
  return <AnuimePower move={overheatMove} {...props} />;
}
