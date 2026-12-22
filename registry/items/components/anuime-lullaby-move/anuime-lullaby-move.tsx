"use client";

import { AnuimePower, type AnuimeMove, type AnuimePowerProps } from "@/lib/anuime-power";
import { anuimeInks, span, easeInOut, hump } from "@/lib/anuime-power-pen";
import { anuimeTune } from "@/lib/anuime-power-sound";

const words = {
  shout: "SOMETHING BROKE",
  panic: "Error! Error! Error!",
  calm: "It's okay.",
  line: "Nothing was lost.",
  action: "Try again",
};

/** The move itself: how it is drawn at any moment, and what it sounds like. */
export const lullabyMove: AnuimeMove<typeof words> = {
  name: "Lullaby",
  character: "mochi",
  job: "Calming an error. The panic slows down, and so do you.",
  seconds: 3.4,
  pace: 3.58,

  pictures: ["mochi1"],
  words,
  caption: "A buzz that turns into four soft notes",
  ending: "The shaking has stopped. The card says It's okay. Nothing was lost.",
  draw({ ctx, color, fade, place, box, line, text, wash, veil, ring, mochi }, t, w, h, words) {
    const k = easeInOut(span(t, 0.55, 2.2)),
      amp = (1 - k) * 15 * (t > 0 ? 1 : 0.4);
    wash(w, h, w * 0.5, h * 0.35);
    veil(w, h, (1 - k) * 0.2, anuimeInks.alarm);
    const mx = w * 0.17,
      my = h - 10;
    mochi(1, mx, my, { k: 0.92, r: Math.sin(t * 1.9) * 0.035 * span(t, 0.4, 1) });
    const tp = [mx + 54, my - 218];
    for (let i = 0; i < 5; i++) {
      const u = span(t, 0.55 + i * 0.36, 1.95 + i * 0.36);
      ring(tp[0], tp[1], 24 + u * w * 0.82, hump(u) * 0.75, color.gold, 3);
    }
    const W = Math.min(350, w * 0.54),
      X = w - W - 34,
      Y = h * 0.2,
      H = 206;
    place(
      X + W / 2 + Math.sin(t * 52) * amp,
      Y + H / 2 + Math.cos(t * 43) * amp * 0.5,
      () => {
        box(-W / 2, -H / 2, W, H, 34, color.panel);
        fade(1 - k, () => box(-W / 2, -H / 2, W, H, 34, null, color.no, 5));
        const L = { align: "center" } as const;
        fade(1 - span(k, 0.35, 0.6), () => {
          text(words.shout, 0, -34, 27, color.no, { ...L, weight: 900 });
          text(words.panic, 0, 4, 21, color.ink, { ...L, weight: 500 });
        });
        fade(span(k, 0.5, 0.8), () => {
          text(words.calm, 0, -38, 33, color.ink, { ...L, weight: 900 });
          text(words.line, 0, 0, 21, color.mute, { ...L, weight: 500 });
        });
        box(-78, 34, 156, 48, 24, k > 0.6 ? color.accent : color.panel2);
        text(words.action, 0, 59, 21, k > 0.6 ? color.on : color.ink, { ...L, weight: 700 });
      },
      Math.sin(t * 61) * amp * 0.004,
    );
    anuimeTune.forEach((_, i) => {
      const u = span(t, 0.7 + i * 0.34, 2.4 + i * 0.34),
        a = i * 1.1;
      if (u > 0)
        fade(hump(u), () =>
          place(
            tp[0] + 20 + u * (w * 0.34) + Math.sin(u * 6 + a) * 16,
            tp[1] - 20 - hump(u) * 46 + i * 12,
            () => {
              ctx.fillStyle = color.gold;
              ctx.beginPath();
              ctx.ellipse(0, 0, 10, 7, -0.4, 0, 7);
              ctx.fill();
              line(
                [
                  [8, -2],
                  [8, -34],
                ],
                color.gold,
                3.5,
              );
              ctx.beginPath();
              ctx.moveTo(8, -34);
              ctx.quadraticCurveTo(22, -28, 19, -14);
              ctx.strokeStyle = color.gold;
              ctx.lineWidth = 3.5;
              ctx.stroke();
            },
            Math.sin(u * 5) * 0.2,
          ),
        );
    });
  },
  score: (voice) => {
    voice.buzz(0.02, 0.5, 0.05);
    anuimeTune.forEach((f, i) => voice.chime(0.7 + i * 0.4, f, 0.26));
    voice.chime(2.5, 659.25, 0.16);
    voice.chime(2.5, 493.88, 0.12);
  },
};

export type AnuimeLullabyMoveProps = AnuimePowerProps<typeof words>;

/** Calming an error. The card stops shaking and tells you what is still safe. */
export function AnuimeLullabyMove(props: AnuimeLullabyMoveProps) {
  return <AnuimePower move={lullabyMove} {...props} />;
}
