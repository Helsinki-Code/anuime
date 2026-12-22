"use client";

import { AnuimePower, type AnuimeMove, type AnuimePowerProps } from "@/lib/anuime-power";
import {
  anuimeInks,
  clamp,
  span,
  mix,
  easeInOut,
  overshoot,
  hump,
  random,
  thin,
} from "@/lib/anuime-power-pen";
import { anuimeScale, anuimeTune } from "@/lib/anuime-power-sound";

const words = {
  hello: "Good morning, Ana",
  action: "Start",
  first: "3 dreams",
  second: "Full moon",
};

/** The move itself: how it is drawn at any moment, and what it sounds like. */
export const dreamCacheMove: AnuimeMove<typeof words> = {
  name: "Dream Cache",
  character: "mochi",
  job: "App loading. Pearls bloom into the page, piece by piece.",
  seconds: 3.4,
  pace: 3.58,
  wide: true,
  pictures: ["mochi-day", "mochi1", "mochi2"],
  words,
  caption: "A music box, then a scale of eight",
  ending: "Every pearl has opened into a piece of the page, and Mochi has landed beside it.",
  draw(
    {
      ctx,
      color,
      pictures,
      keep,
      place,
      box,
      dot,
      text,
      wash,
      cover,
      pearl,
      petals,
      twinkle,
      mochi,
    },
    t,
    w,
    h,
    words,
  ) {
    wash(w, h, w * 0.3);
    const big = w > 760,
      px = big ? w * 0.4 : w * 0.38,
      pw = w - px - (big ? 60 : 24),
      py = 40,
      my = h - 18;
    const E = [
        [0, 0, 1, 0.13],
        [0, 0.17, 0.58, 0.43],
        [0.62, 0.17, 0.38, 0.2],
        [0.62, 0.41, 0.38, 0.19],
        [0, 0.64, 0.31, 0.2],
        [0.345, 0.64, 0.31, 0.2],
        [0.69, 0.64, 0.31, 0.2],
        [0.3, 0.89, 0.4, 0.11],
      ],
      PH = h - 80;
    const hop = hump(span(t, 0.72, 1.35)) * 46,
      leap = t > 0.74,
      mx = big ? w * 0.19 : w * 0.18,
      k = big ? 1 : 0.86,
      tip = leap ? [mx + 118 * k, my - hop - 206 * k] : [mx + 58 * k, my - 238 * k];
    const land = (i: number) => 1.15 + i * 0.15;
    E.forEach((e, i) => {
      const x = px + e[0] * pw,
        y = py + e[1] * PH,
        W = e[2] * pw,
        H = e[3] * PH,
        u = span(t, land(i), land(i) + 0.5),
        s = overshoot(u);
      if (u <= 0) return;
      place(
        x + W / 2,
        y + H / 2,
        () => {
          const r = Math.min(22, H / 2);
          if (i === 1 && pictures["mochi-day"]) {
            keep(() => {
              ctx.beginPath();
              ctx.roundRect(-W / 2, -H / 2, W, H, r);
              ctx.clip();
              cover("mochi-day", -W / 2, -H / 2, W, H, 0.1, 0.9);
            });
          } else
            box(-W / 2, -H / 2, W, H, r, i === 7 ? color.accent : i ? color.panel : color.panel2);
          if (i === 0)
            text(words.hello, -W / 2 + 22, 1, 21, color.ink, { face: "mochi", weight: 700 });
          if (i === 7)
            text(words.action, 0, 1, 22, color.on, { face: "mochi", weight: 700, align: "center" });
          if (i === 2 || i === 3) {
            text(i === 2 ? words.first : words.second, -W / 2 + 18, -6, 21, color.ink, {
              face: "mochi",
              weight: 700,
            });
            box(-W / 2 + 18, 12, W * 0.45, 8, 4, color.panel2);
          }
          if (i > 3 && i < 7) {
            pearl(-W / 2 + 26, 0, 12, i);
            box(-W / 2 + 48, -4, W * 0.42, 8, 4, color.panel2);
          }
        },
        0,
        clamp(s, 0, 2),
      );
      petals(x + W / 2, y + H / 2, span(t, land(i), land(i) + 0.9), 7, i * 9);
    });
    if (!leap) mochi(1, mx, my, { k: k * (1 + 0.012 * Math.sin(t * 9)) });
    else mochi(2, mx + (big ? 14 : 4), my - hop, { k, r: -0.07 * hump(span(t, 0.72, 1.2)) });
    E.forEach((e, i) => {
      const f = span(t, 0.78 + i * 0.13, land(i)),
        x = px + (e[0] + e[2] / 2) * pw,
        y = py + (e[1] + e[3] / 2) * PH,
        a = (i / 8) * 6.28 + t * 4.2,
        ox = tip[0] + Math.cos(a) * 46 * clamp(t * 2.4),
        oy = tip[1] + Math.sin(a) * 30 * clamp(t * 2.4),
        q = easeInOut(f);
      if (f < 1) {
        const X = mix(ox, x, q),
          Y = mix(oy, y, q) - hump(q) * 90;
        for (let j = 4; j > 0; j--) {
          const z = easeInOut(clamp(f - j * 0.05));
          if (f > 0)
            dot(mix(ox, x, z), mix(oy, y, z) - hump(z) * 90, 7 - j, thin(anuimeInks.blush, 0.5));
        }
        pearl(X, Y, (11 + (i % 3) * 3) * span(t, 0.04 * i, 0.04 * i + 0.25), i);
      }
    });
    for (let i = 0; i < 7; i++)
      twinkle(
        tip[0] + (random(i) - 0.5) * 150,
        tip[1] + (random(i + 3) - 0.5) * 110,
        9,
        hump(span(t, 0.6 + random(i) * 0.4, 1.2 + random(i) * 0.4)),
      );
  },
  score: (voice) => {
    anuimeTune.forEach((f, i) => voice.chime(0.08 + i * 0.15, f, 0.12));
    anuimeScale.forEach((f, i) => voice.chime(1.15 + i * 0.15, f, 0.2));
    voice.bell(2.38, 0.12);
  },
};

export type AnuimeDreamCacheMoveProps = AnuimePowerProps<typeof words>;

/** App loading. Eight pearls fly from the staff and bloom into the page, piece by piece. */
export function AnuimeDreamCacheMove(props: AnuimeDreamCacheMoveProps) {
  return <AnuimePower move={dreamCacheMove} {...props} />;
}
