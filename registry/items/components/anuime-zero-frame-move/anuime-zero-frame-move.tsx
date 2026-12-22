"use client";

import { AnuimePower, type AnuimeMove, type AnuimePowerProps } from "@/lib/anuime-power";
import {
  anuimeInks,
  clamp,
  span,
  mix,
  easeOut,
  easeIn,
  easeInOut,
  hump,
  random,
  anuimeLean,
} from "@/lib/anuime-power-pen";

const words = { waiting: "Going live", done: "It's live.", line: "Say something short." };

/** The move itself: how it is drawn at any moment, and what it sounds like. */
export const zeroFrameMove: AnuimeMove<typeof words> = {
  name: "Zero Frame",
  character: "kira",
  job: "The big moment. Launch, purchase, level up. Time stops first.",
  seconds: 4,
  pace: 1.6,
  wide: true,
  pictures: ["kira-night"],
  words,
  caption: "Two heartbeats, silence, then one clean tone",
  ending: "Time has started again. The stage says It's live.",
  draw(
    {
      ctx,
      color,
      pictures,
      keep,
      fade,
      place,
      box,
      line,
      text,
      wash,
      veil,
      flash,
      slash,
      split,
      rush,
    },
    t,
    w,
    h,
    words,
  ) {
    const cut = 2.45,
      fz = span(t, 1.0, 1.14),
      T = t < 1 ? t : 1,
      g = easeOut(span(t, cut + 0.12, 3.3)),
      n = Math.min(99, Math.floor(mix(62, 99.9, span(t, 0, 1))));
    const before = () => {
      wash(w, h);
      rush(w, h, 0.35, color.accent, Math.floor(T * 26), 30);
      fade(1 - span(t, 1.24, 1.34) * (1 - span(t, 2.24, 2.32)), () =>
        text(n + "%", w / 2, h * 0.44, 150, color.ink, { align: "center", weight: 700 }),
      );
      fade(1 - span(t, 1.24, 1.34) * (1 - span(t, 2.24, 2.32)), () =>
        text(words.waiting, w / 2, h * 0.44 + 96, 26, color.mute, { align: "center", weight: 500 }),
      );
      box(w / 2 - 170, h * 0.86, 340, 8, 4, color.panel2);
      box(w / 2 - 170, h * 0.86, 3.4 * n, 8, 4, color.accent);
      for (let i = 0; i < 40; i++) {
        const y = ((random(i) * 500 + T * 520 * (0.5 + random(i + 3))) % 460) - 30;
        fade(0.6, () =>
          line(
            [
              [random(i + 8) * w, y],
              [random(i + 8) * w - 5, y + 20],
            ],
            color.silver,
            1.5,
          ),
        );
      }
    };
    wash(w, h, w / 2, h * 0.6);
    text(words.done, w / 2, h * 0.45, w > 760 ? 128 : 104, color.ink, {
      align: "center",
      weight: 700,
    });
    fade(span(t, 3, 3.3), () =>
      text(words.line, w / 2, h * 0.45 + 88, 27, color.mute, { align: "center", weight: 500 }),
    );
    if (g < 1) split(w, h, w / 2, g * (w * 0.62 + 90), g * 80, before);
    if (t < cut + 0.1) veil(w, h, fz * 0.86, anuimeInks.void);
    const b = easeInOut(span(t, 1.3, 1.55)) * (1 - easeIn(span(t, 2.1, 2.3)));
    if (b > 0)
      keep(() => {
        const bh = 150 * b,
          y = h / 2 - bh / 2;
        ctx.beginPath();
        ctx.moveTo(0, y + 26 * b);
        ctx.lineTo(w, y - 26 * b);
        ctx.lineTo(w, y + bh - 26 * b);
        ctx.lineTo(0, y + bh + 26 * b);
        ctx.closePath();
        ctx.clip();
        ctx.fillStyle = anuimeInks.night;
        ctx.fillRect(0, 0, w, h);
        rush(w, h, 0.5, anuimeInks.violet, 5, 22);
        const face = pictures["kira-night"];
        if (!face) return;
        const iw = Math.max(w * 1.15, 900);
        const ih = (iw * face.naturalHeight) / face.naturalWidth;
        ctx.drawImage(face, w * 0.5 - iw * 0.56 + (t - 1.3) * 26, h / 2 - ih * 0.42, iw, ih);
      });
    const s = span(t, cut, cut + 0.05),
      hx = (y: number) => w / 2 - (y - h / 2) * anuimeLean;
    if (t > 2.3) {
      fade(span(t, 2.3, 2.42) * (1 - span(t, cut, cut + 0.04)), () =>
        line(
          [
            [hx(-10), -10],
            [hx(h + 10), h + 10],
          ],
          anuimeInks.white,
          1.5,
        ),
      );
      slash(
        hx(-40),
        -40,
        hx(mix(-40, h + 40, s)),
        mix(-40, h + 40, s),
        16,
        t > cut ? 1 - span(t, cut + 0.12, cut + 0.6) : 0,
        color.accent,
      );
    }
    flash(w, h, 0.8 * hump(span(t, cut + 0.04, cut + 0.24)));
    if (t > cut + 0.1)
      for (let i = 0; i < 60; i++) {
        const k = t - cut - 0.1,
          a = random(i) * 6.28,
          v = 160 + random(i + 5) * 620,
          x = w / 2 + Math.cos(a) * v * easeOut(clamp(k / 1.5)),
          y = h / 2 + Math.sin(a) * v * 0.6 * easeOut(clamp(k / 1.5)) + k * k * 40;
        fade(1 - span(k, 0.8, 1.5), () =>
          place(
            x,
            y,
            () => {
              ctx.beginPath();
              ctx.moveTo(0, -9 - random(i) * 10);
              ctx.lineTo(5, 4);
              ctx.lineTo(-5, 8);
              ctx.closePath();
              ctx.fillStyle = i % 3 ? color.accent : color.silver;
              ctx.fill();
            },
            a + k * (random(i) * 6 - 3),
          ),
        );
      }
  },
  score: (voice) => {
    voice.thud(0.2, 70, 0.4);
    voice.thud(0.6, 70, 0.45);
    voice.air(0.7, 0.28, 0.2);
    voice.hikari(2.45, 0.36);
    voice.tone(2.5, 58, { d: 1.2, v: 0.5, to: 34, wet: 0.3 });
  },
};

export type AnuimeZeroFrameMoveProps = AnuimePowerProps<typeof words>;

/** The big moment. Time stops just before the end, Kira looks, and the last frame is cut open. */
export function AnuimeZeroFrameMove(props: AnuimeZeroFrameMoveProps) {
  return <AnuimePower move={zeroFrameMove} {...props} />;
}
