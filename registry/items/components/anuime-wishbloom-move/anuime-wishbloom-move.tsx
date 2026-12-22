"use client";

import { AnuimePower, type AnuimeMove, type AnuimePowerProps } from "@/lib/anuime-power";
import { anuimeInks, clamp, span, mix, easeOut, hump } from "@/lib/anuime-power-pen";
import { anuimeScale } from "@/lib/anuime-power-sound";

const words = {};

/** The first part of a line, as far along as `k` says, from 0 to 1. */
function path(points: number[][], k: number) {
  const last = points.length - 1;
  const whole = Math.floor(k * last);
  const drawn = points.slice(0, whole + 1);
  if (whole < last) {
    const part = k * last - whole;
    const [from, to] = [points[whole], points[whole + 1]];
    drawn.push([mix(from[0], to[0], part), mix(from[1], to[1], part)]);
  }
  return drawn;
}

/** The move itself: how it is drawn at any moment, and what it sounds like. */
export const wishbloomMove: AnuimeMove<typeof words> = {
  name: "Wishbloom",
  character: "mochi",
  job: "Repair. It heals along the cracks, then flowers.",
  seconds: 2.9,
  pace: 3.05,

  pictures: ["luminelle", "mochi-day"],
  words,
  caption: "Five rising notes and a glass bell",
  ending: "The broken picture has healed along its cracks, and a flower has opened on it.",
  draw(
    {
      ctx,
      color,
      keep,
      fade,
      place,
      box,
      line,
      glow,
      wash,
      sprite,
      cover,
      noise,
      pearl,
      bloom,
      petals,
      twinkle,
    },
    t,
    w,
    h,
  ) {
    wash(w, h);
    const W = Math.min(400, w * 0.66),
      H = 268,
      X = (w - W) / 2,
      Y = (h - H) / 2 - 6,
      k = span(t, 0.35, 1.75),
      jag = [
        [0.5, 0.52],
        [0.36, 0.3],
        [0.42, 0.14],
        [0.3, 0],
      ],
      CR = [
        jag,
        [
          [0.5, 0.52],
          [0.66, 0.36],
          [0.72, 0.16],
          [0.86, 0],
        ],
        [
          [0.5, 0.52],
          [0.7, 0.62],
          [0.82, 0.58],
          [1, 0.72],
        ],
        [
          [0.5, 0.52],
          [0.56, 0.74],
          [0.46, 0.86],
          [0.54, 1],
        ],
        [
          [0.5, 0.52],
          [0.3, 0.6],
          [0.16, 0.54],
          [0, 0.66],
        ],
      ],
      at = (p: number[]) => [X + p[0] * W, Y + p[1] * H];
    const pop = 1 + 0.045 * hump(span(t, 1.75, 2.1));
    place(
      w / 2,
      h / 2,
      () => {
        ctx.translate(-w / 2, -h / 2);
        keep(() => {
          ctx.beginPath();
          ctx.roundRect(X, Y, W, H, 34);
          ctx.clip();
          cover("mochi-day", X, Y, W, H, 0.7, 0, 1.04);
          fade(0.62 * (1 - k), () => {
            ctx.fillStyle = anuimeInks.dusk;
            ctx.fillRect(X, Y, W, H);
          });
          fade(0.35 * (1 - span(t, 0.35, 1)), () => noise(X, Y, W, H, t, 1, 7));
        });
        CR.forEach((q, i) => {
          const pts = q.map(at),
            g = clamp(k * 1.35 - i * 0.07),
            grown = path(pts, g);
          if (g < 1) {
            // What is still broken, from the far end back to where the healing has reached.
            const broken = path([...pts].toReversed(), 1 - g);
            line(broken, anuimeInks.wine, 6);
            line(broken, anuimeInks.glint, 1.5);
          }
          if (g > 0)
            fade(1 - span(t, 1.7, 2.3), () =>
              glow(anuimeInks.gold, 18, () => line(grown, anuimeInks.candle, 5)),
            );
          if (g > 0 && g < 1) {
            const [tipX, tipY] = grown[grown.length - 1];
            twinkle(tipX, tipY, 17, 1);
          }
        });
        box(X, Y, W, H, 34, null, color.panel2, 4);
      },
      0,
      pop,
    );
    const bk = span(t, 1.7, 2.3);
    if (bk > 0) {
      bloom(w / 2 - 6, Y + H * 0.52 + 36, 70, bk);
      petals(w / 2, h / 2, span(t, 1.85, 2.9), 22, 4);
    }
    const z = span(t, 0.02, 0.35);
    sprite("luminelle", w / 2 + (1 - easeOut(z)) * 150, Y + H * 0.52 - (1 - easeOut(z)) * 120, 66, {
      r: 2.35,
      ax: 0.94,
      a: z * (1 - span(t, 0.55, 0.85)),
    });
    if (t < 1.72) pearl(w / 2, Y + H * 0.52, 15 * span(t, 0.35, 0.5), 0);
  },
  score: (voice) => {
    voice.chime(0.35, 587, 0.18);
    [0.65, 0.85, 1.05, 1.25, 1.45].forEach((q, i) => voice.chime(q, anuimeScale[i + 2], 0.13));
    voice.bell(1.72, 0.16);
  },
};

export type AnuimeWishbloomMoveProps = AnuimePowerProps<typeof words>;

/** Repair. It heals along the cracks, then flowers. */
export function AnuimeWishbloomMove(props: AnuimeWishbloomMoveProps) {
  return <AnuimePower move={wishbloomMove} {...props} />;
}
