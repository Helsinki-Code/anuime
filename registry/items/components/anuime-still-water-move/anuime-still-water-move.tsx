"use client";

import { AnuimePower, type AnuimeMove, type AnuimePowerProps } from "@/lib/anuime-power";
import { anuimeInks, span, mix, easeOut, easeIn } from "@/lib/anuime-power-pen";

const words = {
  title: "Sign in",
  refused: "Turned aside. 2 left.",
  checking: "Checking.",
  attempt: "password1",
};

/** The move itself: how it is drawn at any moment, and what it sounds like. */
export const stillWaterMove: AnuimeMove<typeof words> = {
  name: "Still Water",
  character: "kira",
  job: "Blocked action. The wrong password is turned aside.",
  seconds: 1.7,
  pace: 1.79,

  pictures: ["hikari"],
  words,
  caption: "Steel, turning something aside",
  ending: "The wrong password has been turned aside. The card says two tries are left.",
  draw(
    { night, color, fade, place, box, dot, line, text, glow, wash, sprite, sparks, ring, twinkle },
    t,
    w,
    h,
    words,
  ) {
    const card = (x: number, y: number, cw: number, ch: number, title: string) => {
      box(x, y, cw, ch, 10, color.panel, color.panel2, 2);
      text(title, x + 26, y + 38, 25, color.ink);
    };

    wash(w, h);
    const hit = 0.5,
      j = 5 * Math.exp(-span(t, hit, 1.2) * 6) * (t > hit ? Math.sin(t * 60) : 0);
    for (let i = 0; i < 4; i++) {
      const k = span(t, hit + i * 0.13, hit + 0.9 + i * 0.13);
      ring(w * 0.52, h - 48, 20 + k * w * 0.42, k > 0 ? 1 - k : 0, color.accent, 2.5, 0.16);
    }
    line(
      [
        [0, h - 48],
        [w, h - 48],
      ],
      color.panel2,
      2,
    );
    place(j, 0, () => {
      card(40, h * 0.24, w * 0.4, 178, words.title);
      box(66, h * 0.24 + 70, w * 0.4 - 52, 50, 6, color.bg, color.panel2);
      for (let i = 0; i < 8; i++) dot(88 + i * 19, h * 0.24 + 95, 5, color.ink);
      text(
        t > hit ? words.refused : words.checking,
        66,
        h * 0.24 + 146,
        19,
        t > hit ? color.ink : color.mute,
        { weight: 500 },
      );
    });
    const k = span(t, 0.1, hit),
      o = span(t, hit, 1.15),
      px = o > 0 ? mix(w * 0.57, w * 0.92, easeOut(o)) : mix(w + 130, w * 0.57, easeIn(k)),
      py = o > 0 ? h * 0.46 - easeOut(o) * h * 0.52 : h * 0.46;
    fade(1 - span(t, 0.95, 1.15), () =>
      place(
        px,
        py,
        () => {
          box(-82, -22, 164, 44, 22, color.no);
          text(words.attempt, 0, 1, 22, night ? anuimeInks.blood : anuimeInks.white, {
            align: "center",
          });
        },
        o * 5.2,
      ),
    );
    const sw = easeOut(span(t, 0.3, hit)),
      b = t > hit ? 0.12 * Math.exp(-(t - hit) * 7) * Math.sin(t * 70) : 0;
    sprite("hikari", w * 0.525, h - 62, 38, {
      r: mix(-0.35, -1.38, sw) + b,
      ax: 0.2,
      a: span(t, 0.12, 0.26),
    });
    sparks(w * 0.57, h * 0.46, t - hit, 26, 420, color.accent, { from: -1.9, to: 1.2 });
    glow(color.accent, 30, () =>
      twinkle(
        w * 0.555,
        h * 0.46,
        70 * (1 - span(t, hit, hit + 0.22)),
        t > hit - 0.01 ? 1 - span(t, hit + 0.06, hit + 0.22) : 0,
      ),
    );
  },
  score: (voice) => {
    voice.air(0.12, 0.3, 0.12);
    voice.steel(0.5, 0.26);
  },
};

export type AnuimeStillWaterMoveProps = AnuimePowerProps<typeof words>;

/** A blocked action. The wrong password comes in and Hikari turns it aside. */
export function AnuimeStillWaterMove(props: AnuimeStillWaterMoveProps) {
  return <AnuimePower move={stillWaterMove} {...props} />;
}
