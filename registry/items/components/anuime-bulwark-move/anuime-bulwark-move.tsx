"use client";

import { AnuimePower, type AnuimeMove, type AnuimePowerProps } from "@/lib/anuime-power";
import { anuimeInks, span, mix, easeOut, easeIn, hump } from "@/lib/anuime-power-pen";

const words = { title: "Admin", line: "Four attempts. None got in." };

/** The move itself: how it is drawn at any moment, and what it sounds like. */
export const bulwarkMove: AnuimeMove<typeof words> = {
  name: "Bulwark",
  character: "atlas",
  job: "Security. The wall is up before the second try.",
  seconds: 2.9,
  pace: 3.05,

  pictures: [],
  words,
  caption: "Eight plates seat, then four hits on steel",
  ending: "A wall of eight plates stands beside the page. Four attempts have stopped against it.",
  draw(
    {
      ctx,
      color,
      keep,
      fade,
      place,
      box,
      plate,
      dot,
      line,
      text,
      glow,
      wash,
      shake,
      sparks,
      ring,
      bolt,
    },
    t,
    w,
    h,
    words,
  ) {
    const H = [1.62, 1.86, 2.1, 2.24];
    let sh = 0;
    H.forEach((q) => {
      if (t > q) sh += 5 * Math.exp(-(t - q) * 12);
    });
    keep(() => {
      shake(t, sh);
      wash(w, h);
      plate(w * 0.08, h * 0.2, w * 0.36, 176, 14, color.panel);
      text(words.title, w * 0.08 + 24, h * 0.2 + 36, 29, color.ink, { face: "tall", weight: 700 });
      for (let i = 0; i < 3; i++)
        box(
          w * 0.08 + 24,
          h * 0.2 + 66 + i * 32,
          w * 0.36 * [0.7, 0.5, 0.6][i],
          14,
          0,
          color.panel2,
        );
      ctx.fillStyle = color.panel2;
      ctx.fillRect(-20, h - 44, w + 40, 80);
      const X = w * 0.51,
        pw = 58,
        ph = 72;
      for (let j = 0; j < 4; j++)
        for (let i = 0; i < 2; i++) {
          const n = j * 2 + i,
            d = 0.18 + n * 0.14,
            u = span(t, d, d + 0.16),
            y = h - 44 - (j + 1) * ph;
          if (u <= 0) continue;
          place(
            X + i * pw + pw / 2 + (j % 2 ? 0 : 0),
            mix(h + 90, y + ph / 2, easeOut(u)) + 0,
            () => {
              plate(
                -pw / 2 + 1.5,
                -ph / 2 + 1.5,
                pw - 3,
                ph - 3,
                9,
                (i + j) % 2 ? color.steel : color.blue,
              );
              bolt(-pw / 2 + 13, ph / 2 - 13, 5.5, 0, anuimeInks.steel);
            },
            0,
            1 + 0.06 * hump(span(t, d + 0.16, d + 0.26)),
          );
        }
      fade(span(t, 1.3, 1.5), () =>
        glow(color.accent, 14, () =>
          line(
            [
              [X + pw * 2 + 3, h - 44 - ph * 4],
              [X + pw * 2 + 3, h - 44],
            ],
            color.accent,
            4,
          ),
        ),
      );
      H.forEach((q, i) => {
        const y = h * (0.26 + i * 0.15),
          k = span(t, q - 0.3, q);
        if (k > 0 && k < 1) {
          const x = mix(w + 80, X + pw * 2 + 14, easeIn(k));
          line(
            [
              [x + 90, y],
              [x, y],
            ],
            color.hot,
            6,
          );
          dot(x, y, 9, color.hot);
        }
        if (t > q) {
          const u = span(t, q, q + 0.5);
          ring(X + pw * 2 + 3, y, 8 + easeOut(u) * 54, 1 - u, color.accent, 4);
          sparks(X + pw * 2 + 6, y, t - q, 12, 340, color.hot, {
            seed: i * 20,
            from: -1.3,
            to: 1.3,
          });
        }
      });
    });
    fade(span(t, 2.35, 2.6), () =>
      text(words.line, w * 0.08, h - 28, 21, color.ink, { face: "atlas" }),
    );
  },
  score: (voice) => {
    for (let i = 0; i < 8; i++) voice.thud(0.32 + i * 0.14, 150 - i * 12, 0.34 + i * 0.025);
    [1.62, 1.86, 2.1, 2.24].forEach((q) => voice.steel(q, 0.09, 700));
  },
};

export type AnuimeBulwarkMoveProps = AnuimePowerProps<typeof words>;

/** Security. The wall is up before the second try. */
export function AnuimeBulwarkMove(props: AnuimeBulwarkMoveProps) {
  return <AnuimePower move={bulwarkMove} {...props} />;
}
