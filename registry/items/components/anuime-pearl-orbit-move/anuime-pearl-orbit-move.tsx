"use client";

import { AnuimePower, type AnuimeMove, type AnuimePowerProps } from "@/lib/anuime-power";
import { anuimeInks, span, mix, easeOut, overshoot, hump } from "@/lib/anuime-power-pen";

const words = { title: "Your photos", safe: "Safe and round", open: "Open" };

/** The move itself: how it is drawn at any moment, and what it sounds like. */
export const pearlOrbitMove: AnuimeMove<typeof words> = {
  name: "Pearl Orbit",
  character: "mochi",
  job: "Protection on. Trouble bounces off.",
  seconds: 3,
  pace: 3.16,

  pictures: [],
  words,
  caption: "Two chimes, then three boings",
  ending: "A ring of pearls circles the card, and three grumpy visitors have bounced off it.",
  draw({ ctx, night, color, fade, place, box, dot, text, wash, ring, pearl }, t, w, h, words) {
    wash(w, h);
    const x = w / 2,
      y = h * 0.5,
      rx = Math.min(215, w * 0.34),
      ry = 118,
      H = [0.95, 1.5, 2.05],
      A = [-0.5, 3.5, 0.9],
      open = overshoot(span(t, 0.1, 0.6));
    let nudge = 0;
    H.forEach((q) => {
      if (t > q) nudge += Math.exp(-(t - q) * 9) * Math.sin((t - q) * 40) * 5;
    });
    const B = Array.from({ length: 9 }, (_, i) => {
      const a = (i / 9) * 6.28 + t * 1.9;
      let sq = 0;
      H.forEach((q, j) => {
        const d = Math.cos(a - A[j] - 0);
        if (d > 0.5 && t > q) sq += Math.exp(-(t - q) * 7) * d;
      });
      const r = 1 - sq * 0.24;
      return [
        x + Math.cos(a) * rx * open * r,
        y + Math.sin(a) * ry * open * r,
        17 + Math.sin(a) * 5,
        i,
        Math.sin(a),
        sq,
      ];
    });
    const P1 = (b: number[]) =>
      place(b[0], b[1], () => pearl(0, 0, b[2] * open, b[3]), 0, 1 + b[5] * 0.45, 1 - b[5] * 0.3);
    fade(0.55 * open, () => ring(x, y, rx * open, 1, color.gold, 2, ry / rx));
    B.filter((b) => b[4] < 0).forEach(P1);
    place(x + nudge, y, () => {
      box(-105, -58, 210, 116, 30, color.panel);
      text(words.title, 0, -14, 25, color.ink, { align: "center", face: "mochi", weight: 700 });
      text(t > 0.6 ? words.safe : words.open, 0, 20, 20, color.mute, {
        align: "center",
        face: "mochi",
        weight: 500,
      });
    });
    B.filter((b) => b[4] >= 0).forEach(P1);
    H.forEach((q, j) => {
      const a = A[j],
        ex = x + Math.cos(a) * (rx + 26),
        ey = y + Math.sin(a) * (ry + 24),
        i = span(t, q - 0.7, q) ** 2,
        o = span(t, q, q + 0.85),
        D = 330;
      if (t < q - 0.7 || o >= 1) return;
      const X = o > 0 ? ex + Math.cos(a) * D * easeOut(o) : mix(ex + Math.cos(a) * D, ex, i),
        Y =
          o > 0
            ? ey + Math.sin(a) * D * 0.6 * easeOut(o) - hump(o) * 80
            : mix(ey + Math.sin(a) * D * 0.6, ey, i),
        z = o > 0 ? 1 - 0.45 * Math.exp(-o * 14) : 1;
      fade(1 - o * o, () =>
        place(
          X,
          Y,
          () => {
            ctx.beginPath();
            for (let k = 0; k < 18; k++) {
              const u = (k / 18) * 6.283,
                r = k % 2 ? 19 : 32;
              ctx.lineTo(Math.cos(u) * r, Math.sin(u) * r);
            }
            ctx.closePath();
            ctx.fillStyle = !night ? anuimeInks.plum : anuimeInks.midnight;
            ctx.fill();
            ctx.strokeStyle = color.accent;
            ctx.lineWidth = 2.5;
            ctx.stroke();
            dot(-7, -3, 3.5, anuimeInks.white);
            dot(7, -3, 3.5, anuimeInks.white);
            ctx.beginPath();
            ctx.arc(0, o > 0 ? 11 : 6, 5, o > 0 ? 3.3 : 0, o > 0 ? 6.1 : 3.1);
            ctx.strokeStyle = anuimeInks.white;
            ctx.lineWidth = 2.5;
            ctx.stroke();
          },
          o * 8 * (j % 2 ? 1 : -1),
          z,
          2 - z,
        ),
      );
      if (o > 0) ring(ex, ey, 12 + o * 60, 1 - o * 1.6, color.accent, 4);
    });
  },
  score: (voice) => {
    voice.chime(0.12, 784, 0.14);
    voice.chime(0.28, 988, 0.14);
    [0.95, 1.5, 2.05].forEach((q) => voice.boing(q, 0.32));
  },
};

export type AnuimePearlOrbitMoveProps = AnuimePowerProps<typeof words>;

/** Protection on. A ring of pearls closes around the card and trouble bounces off. */
export function AnuimePearlOrbitMove(props: AnuimePearlOrbitMoveProps) {
  return <AnuimePower move={pearlOrbitMove} {...props} />;
}
