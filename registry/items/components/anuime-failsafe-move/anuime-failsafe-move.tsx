"use client";

import { AnuimePower, type AnuimeMove, type AnuimePowerProps } from "@/lib/anuime-power";
import {
  anuimeInks,
  clamp,
  span,
  mix,
  easeOut,
  easeInOut,
  overshoot,
  hump,
  random,
} from "@/lib/anuime-power-pen";

const words = {
  done: "Uploaded",
  broken: "Uploading... hm.",
  title: "Uploading",
  line: "Fixed on the way. You didn't miss anything.",
  file: "holiday-film.mov",
};

/** The move itself: how it is drawn at any moment, and what it sounds like. */
export const failsafeMove: AnuimeMove<typeof words> = {
  name: "Failsafe",
  character: "atlas",
  job: "Auto-repair. Rivet fixes it before you've read the error.",
  seconds: 3.2,
  pace: 3.37,

  pictures: ["rivet", "rivet-ok", "rivet-warn"],
  words,
  caption: "A snap, a weld and two pleased chirps",
  ending: "The bar is whole and full. Rivet has welded the break and moved out of the way.",
  draw(
    { ctx, color, place, plate, dot, text, glow, wash, sprite, sparks, ring, bolt },
    t,
    w,
    h,
    words,
  ) {
    wash(w, h);
    const X = 48,
      W = w - 96,
      Y = h * 0.56,
      br = 0.6,
      fix = 2.05,
      p =
        t < br
          ? mix(0.3, 0.55, t / br)
          : t < fix
            ? 0.55
            : mix(0.55, 1, easeInOut(span(t, fix + 0.1, 2.75))),
      gx = X + W * 0.55,
      broke = t > br && t < fix,
      drop = broke
        ? easeOut(span(t, br, br + 0.25))
        : t >= fix
          ? 1 - overshoot(span(t, fix - 0.02, fix + 0.1))
          : 0;
    text(p > 0.995 ? words.done : broke ? words.broken : words.title, X, h * 0.24, 38, color.ink, {
      face: "tall",
      weight: 700,
    });
    text(Math.round(p * 100) + "%", X + W, h * 0.24, 38, color.ink, {
      face: "tall",
      weight: 700,
      align: "right",
    });
    text(p > 0.995 ? words.line : words.file, X, h * 0.24 + 38, 21, color.mute, { face: "atlas" });
    const seg = (x: number, w2: number, r: number, dy: number) =>
      place(
        x,
        Y + 23 + dy,
        () => {
          plate(0, -23, w2, 46, 9, color.panel2);
          const f = clamp((X + W * p - x) / w2);
          if (f > 0) {
            ctx.save();
            ctx.beginPath();
            ctx.rect(0, -23, w2 * f, 46);
            ctx.clip();
            plate(0, -23, w2, 46, 9, color.blue);
            ctx.restore();
          }
          bolt(16, 0, 7);
        },
        r,
      );
    seg(X, W * 0.55 - 2, 0, 0);
    seg(gx + 2, W * 0.45 - 2, 0.12 * drop, 12 * drop);
    if (broke) {
      sparks(gx, Y + 20, t - br, 14, 260, color.hot);
    }
    const inx = easeInOut(span(t, 0.95, 1.35)),
      ex = easeInOut(span(t, 2.45, 3)),
      rx = mix(w + 90, gx + 6, inx) + ex * (X + W - 62 - gx),
      ry = Y - 62 + ex * 132 - hump(inx) * 110 + Math.sin(t * 9) * 4 * (t < fix ? 1 : 0),
      weld = t > 1.4 && t < fix;
    sprite(
      t < 1.35 ? "rivet-warn" : t < fix ? "rivet" : "rivet-ok",
      rx + (weld ? (random(Math.floor(t * 30)) - 0.5) * 4 : 0),
      ry - (t > fix ? hump(span(t, fix, fix + 0.35)) * 30 : 0),
      112,
      { r: (1 - inx) * -0.6 },
    );
    if (weld) {
      const f = random(Math.floor(t * 34));
      glow(anuimeInks.lattice, 40, () => dot(gx, Y + 6, 7 + f * 9, anuimeInks.white));
      for (let i = 0; i < 5; i++)
        sparks(
          gx,
          Y + 8,
          (t - 1.4 + i * 0.09) % 0.45,
          9,
          300,
          i % 2 ? anuimeInks.lamp : anuimeInks.lattice,
          {
            seed: Math.floor((t + i * 0.09) / 0.45) * 13 + i * 7,
            life: 0.45,
          },
        );
    }
    if (t > fix)
      ring(
        gx,
        Y + 22,
        10 + easeOut(span(t, fix, fix + 0.5)) * 90,
        1 - span(t, fix, fix + 0.5),
        color.accent,
        5,
      );
  },
  score: (voice) => {
    voice.plate(0.6, 0.2, 300);
    voice.buzz(0.62, 0.16, 0.05);
    voice.air(0.98, 0.34, 0.12);
    voice.sparks(1.4, 0.62, 0.17);
    voice.ratchet(2.05, 0.26);
    voice.chirp(2.24, 0.15);
    voice.chirp(2.52, 0.11);
  },
};

export type AnuimeFailsafeMoveProps = AnuimePowerProps<typeof words>;

/** Auto-repair. Rivet welds the break before you have read the error. */
export function AnuimeFailsafeMove(props: AnuimeFailsafeMoveProps) {
  return <AnuimePower move={failsafeMove} {...props} />;
}
