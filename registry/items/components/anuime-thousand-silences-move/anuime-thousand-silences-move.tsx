"use client";

import { AnuimePower, type AnuimeMove, type AnuimePowerProps } from "@/lib/anuime-power";
import { anuimeInks, clamp, span, random } from "@/lib/anuime-power-pen";

const words = { done: "Clean.", line: "12 files deleted. Undo for 10 seconds." };

/** The move itself: how it is drawn at any moment, and what it sounds like. */
export const thousandSilencesMove: AnuimeMove<typeof words> = {
  name: "Thousand Silences",
  character: "kira",
  job: "Bulk delete. Twelve files, twelve cuts, one tone.",
  seconds: 2.2,
  pace: 2.32,

  pictures: ["kira2"],
  words,
  caption: "Twelve quick cuts, then one clean tone",
  ending: "All twelve files are cut in two and gone. The stage says Clean.",
  draw({ ctx, color, fade, place, box, text, wash, slash, kira }, t, w, h, words) {
    wash(w, h);
    const C = 4,
      cw = (w - 60 - 3 * 12) / 4,
      ch = 84,
      at = (i: number) => 0.34 + ((i * 5) % 12) * 0.062;
    const file = () => {
      box(0, 0, cw, ch, 8, color.panel, color.panel2);
      box(16, 18, cw * 0.5, 10, 4, color.mute);
      box(16, 38, cw * 0.7, 8, 4, color.panel2);
      box(16, 54, cw * 0.4, 8, 4, color.panel2);
    };
    for (let i = 0; i < 12; i++) {
      const x = 30 + (i % C) * (cw + 12),
        y = 30 + Math.floor(i / C) * (ch + 12),
        k = span(t, at(i) + 0.03, at(i) + 0.75),
        up = i % 2;
      if (k <= 0) place(x, y, () => file());
      else if (k < 1)
        [-1, 1].forEach((s) =>
          fade(1 - k * k, () =>
            place(
              x + s * k * 26,
              y + k * k * 190 + (s > 0 ? k * 14 : 0),
              () => {
                ctx.beginPath();
                const l = up ? 22 : -22;
                ctx.moveTo(s < 0 ? -9 : cw + 9, -9);
                ctx.lineTo(cw / 2 + l, -9);
                ctx.lineTo(cw / 2 - l, ch + 9);
                ctx.lineTo(s < 0 ? -9 : cw + 9, ch + 9);
                ctx.closePath();
                ctx.clip();
                file();
              },
              s * k * 0.5,
            ),
          ),
        );
    }
    fade(span(t, 1.35, 1.6), () => {
      text(words.done, w / 2, h * 0.43, 76, color.ink, { align: "center", weight: 700 });
      text(words.line, w / 2, h * 0.43 + 60, 22, color.mute, { align: "center", weight: 500 });
    });
    for (let i = 0; i < 12; i++) {
      const x = 30 + (i % C) * (cw + 12) + cw / 2,
        y = 30 + Math.floor(i / C) * (ch + 12) + ch / 2,
        u = t - at(i),
        a = (i % 2 ? 1.87 : 1.27) + (random(i) - 0.5) * 0.5,
        L = 130;
      if (u > 0) {
        const s = clamp(u / 0.05);
        slash(
          x - Math.cos(a) * L,
          y - Math.sin(a) * L,
          x + Math.cos(a) * L * (s * 2 - 1),
          y + Math.sin(a) * L * (s * 2 - 1),
          6,
          1 - span(u, 0.06, 0.24),
          color.accent,
          14,
        );
      }
    }
    const z = span(t, 0.26, 1.12);
    if (z > 0 && z < 1)
      for (let j = 0; j < 3; j++) {
        const i = Math.floor((t - 0.3) / 0.062) - j,
          q = (i * 7) % 12;
        kira(2, 30 + (q % C) * (cw + 12) + cw * 0.3, 30 + Math.floor(q / C) * (ch + 12) + ch + 50, {
          k: 0.55,
          a: j ? 0.2 : 0.55,
          tint: j ? anuimeInks.violet : undefined,
          sx: i % 2 ? -1 : 1,
        });
      }
  },
  score: (voice) => {
    for (let i = 0; i < 12; i++) voice.tick(0.34 + i * 0.062, 0.22, 4200 + i * 180);
    voice.hikari(1.34, 0.22);
  },
};

export type AnuimeThousandSilencesMoveProps = AnuimePowerProps<typeof words>;

/** Bulk delete. Twelve files, twelve cuts, one tone. */
export function AnuimeThousandSilencesMove(props: AnuimeThousandSilencesMoveProps) {
  return <AnuimePower move={thousandSilencesMove} {...props} />;
}
