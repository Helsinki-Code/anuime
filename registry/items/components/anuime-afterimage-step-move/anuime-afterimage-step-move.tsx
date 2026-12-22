"use client";

import { AnuimePower, type AnuimeMove, type AnuimePowerProps } from "@/lib/anuime-power";
import { anuimeInks, clamp, span, mix, easeInOut, hump } from "@/lib/anuime-power-pen";

const words = { from: "Home", to: "You", second: "Search", third: "Saved" };

/** The move itself: how it is drawn at any moment, and what it sounds like. */
export const afterimageStepMove: AnuimeMove<typeof words> = {
  name: "Afterimage Step",
  character: "kira",
  job: "Fast navigation. You arrive before the menu notices.",
  seconds: 1.1,
  pace: 1.16,

  pictures: ["kira1", "kira2"],
  words,
  caption: "A rush of air, then a tick",
  ending: "Kira is standing on the last tab, and its page is already open.",
  draw({ ctx, color, fade, place, box, text, wash, rush, kira }, t, w, h, words) {
    wash(w, h);
    const N = [words.from, words.second, words.third, words.to],
      cw = w / 4,
      go = (u: number) => mix(cw * 0.5, cw * 3.5, easeInOut(clamp(u))),
      k = span(t, 0.16, 0.46),
      x = go(k),
      there = t > 0.4;
    text(there ? words.to : words.from, 40, 58, 44, color.ink, { weight: 700 });
    for (let i = 0; i < 3; i++)
      box(
        40,
        96 + i * 34,
        (w - 80) * (there ? [0.5, 0.66, 0.4][i] : [0.8, 0.62, 0.74][i]),
        15,
        5,
        color.panel2,
      );
    rush(w, h - 80, hump(span(t, 0.12, 0.6)) * 0.5, color.accent, 3, 18);
    const y = h - 74;
    for (let i = 7; i > 0; i--)
      kira(2, go(k - i * 0.095), y, {
        k: 0.72,
        a: k > 0 ? 0.42 * (1 - i / 8) * (1 - span(t, 0.42, 0.86)) : 0,
        tint: anuimeInks.violet,
      });
    if (k < 0.02) kira(1, x, y, { k: 0.72 });
    else if (k < 0.99) kira(2, x, y, { k: 0.72 });
    else kira(1, x - 16, y, { k: 0.72 });
    box(0, y, w, 74, 0, color.panel);
    for (let i = 5; i >= 0; i--)
      fade(i ? 0.24 * (1 - span(t, 0.45, 0.9)) : 1, () => {
        const q = go(k - i * 0.07);
        place(q, y, () => {
          ctx.beginPath();
          ctx.moveTo(-cw * 0.42 + 9, 10);
          ctx.lineTo(cw * 0.42 + 9, 10);
          ctx.lineTo(cw * 0.42 - 9, 64);
          ctx.lineTo(-cw * 0.42 - 9, 64);
          ctx.closePath();
          ctx.fillStyle = color.accent;
          ctx.fill();
        });
      });
    N.forEach((n, i) =>
      text(
        n,
        cw * (i + 0.5),
        y + 38,
        23,
        Math.abs(x - cw * (i + 0.5)) < cw * 0.45 ? anuimeInks.white : color.mute,
        { align: "center" },
      ),
    );
  },
  score: (voice) => {
    voice.air(0.13, 0.32, 0.34);
    voice.tick(0.45, 0.1, 3000);
  },
};

export type AnuimeAfterimageStepMoveProps = AnuimePowerProps<typeof words>;

/** Fast navigation. Kira crosses the tab bar and leaves her shapes behind her. */
export function AnuimeAfterimageStepMove(props: AnuimeAfterimageStepMoveProps) {
  return <AnuimePower move={afterimageStepMove} {...props} />;
}
