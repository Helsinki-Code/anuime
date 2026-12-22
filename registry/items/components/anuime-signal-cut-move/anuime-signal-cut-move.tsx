"use client";

import { AnuimePower, type AnuimeMove, type AnuimePowerProps } from "@/lib/anuime-power";
import {
  anuimeInks,
  span,
  mix,
  easeOut,
  easeIn,
  easeInOut,
  hump,
  random,
  anuimeLean,
} from "@/lib/anuime-power-pen";

const words = {
  before: "Inbox",
  count: "24 unread",
  after: "Inbox zero.",
  line: "Go outside.",
  action: "Archive",
};

/** The move itself: how it is drawn at any moment, and what it sounds like. */
export const signalCutMove: AnuimeMove<typeof words> = {
  name: "Signal Cut",
  character: "kira",
  job: "Page transition. The old screen parts, and the new one is already there.",
  seconds: 1.8,
  pace: 1.89,
  wide: true,
  pictures: ["kira1", "kira2"],
  words,
  caption: "One clean tone",
  ending: "The inbox has parted along one line, and the empty one behind it is showing.",
  draw({ ctx, color, box, dot, text, veil, flash, slash, split, kira }, t, w, h, words) {
    const page = (k: boolean) => {
      ctx.fillStyle = k ? color.bg2 : color.bg;
      ctx.fillRect(-60, -60, w + 120, h + 120);
      const m = w > 760 ? 70 : 34;
      if (!k) {
        box(0, 0, w, 58, 0, color.panel);
        text(words.before, m, 30, 25, color.ink);
        text(words.count, w - m, 30, 21, color.mute, { align: "right" });
        for (let i = 0; i < 5; i++) {
          const y = 86 + i * 62;
          box(m, y, w - m * 2, 50, 6, color.panel);
          dot(m + 28, y + 25, 12, color.panel2);
          box(m + 56, y + 12, (w - m * 2) * (0.24 + random(i) * 0.16), 9, 4, color.mute);
          box(m + 56, y + 30, (w - m * 2) * (0.42 + random(i + 5) * 0.3), 7, 4, color.panel2);
        }
      } else {
        text(words.after, w / 2, h * 0.4, w > 760 ? 74 : 58, color.ink, {
          weight: 700,
          align: "center",
        });
        text(words.line, w / 2, h * 0.4 + 58, 25, color.mute, { align: "center", weight: 500 });
        box(w / 2 - 80, h * 0.4 + 98, 160, 50, 6, color.accent);
        text(words.action, w / 2, h * 0.4 + 124, 21, anuimeInks.white, { align: "center" });
      }
    };

    const cut = 0.74,
      g = easeOut(span(t, cut + 0.08, 1.5)),
      x = w / 2,
      dash = easeInOut(span(t, 0.68, 0.84));
    page(true);
    if (g < 1) split(w, h, x, g * (w * 0.62 + 90), g * 90, () => page(false));
    veil(w, h, span(t, 0.1, 0.5) * 0.5 * (1 - span(t, cut, cut + 0.15)), anuimeInks.void);
    const inn0 = easeOut(span(t, 0.08, 0.36));
    if (t < 0.7) kira(1, mix(-240, w * 0.24, inn0), h - 8, { a: inn0 });
    if (t >= 0.68 && t < 1.5) {
      for (let i = 4; i > 0; i--)
        kira(
          2,
          mix(w * 0.24, w * 0.66, easeInOut(span(t, 0.68 + i * 0.022, 0.84 + i * 0.03))),
          h - 8,
          { a: 0.3 * (1 - span(t, 0.84, 1.1)), tint: anuimeInks.violet },
        );
      kira(2, mix(w * 0.24, w * 0.66, dash) + easeIn(span(t, 0.92, 1.3)) * w * 0.7, h - 8, {
        a: 1 - span(t, 1.2, 1.4),
      });
    }
    const s = span(t, cut, cut + 0.07),
      f = 1 - span(t, cut + 0.1, cut + 0.42),
      e = 40,
      hx = (y: number) => x - (y - h / 2) * anuimeLean;
    slash(hx(-e), -e, hx(mix(-e, h + e, s)), mix(-e, h + e, s), 9, t > cut ? f : 0, color.accent);
    flash(w, h, 0.85 * hump(span(t, cut, cut + 0.1)));
  },
  score: (voice) => voice.hikari(0.74),
};

export type AnuimeSignalCutMoveProps = AnuimePowerProps<typeof words>;

/** A page change. The old screen parts along Kira's line and the new one is already there. */
export function AnuimeSignalCutMove(props: AnuimeSignalCutMoveProps) {
  return <AnuimePower move={signalCutMove} {...props} />;
}
