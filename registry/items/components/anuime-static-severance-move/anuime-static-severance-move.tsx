"use client";

import { AnuimePower, type AnuimeMove, type AnuimePowerProps } from "@/lib/anuime-power";
import { anuimeInks, span, mix, easeOut, random, anuimeLean } from "@/lib/anuime-power-pen";

const words = { title: "Back online", line: "Nine messages, none lost.", lost: "No connection" };

/** The move itself: how it is drawn at any moment, and what it sounds like. */
export const staticSeveranceMove: AnuimeMove<typeof words> = {
  name: "Static Severance",
  character: "kira",
  job: "Reconnecting. Your content is cut free of the noise.",
  seconds: 2,
  pace: 2.11,

  pictures: ["hikari"],
  words,
  caption: "Static, cut to silence",
  ending: "The static is gone. The page underneath says Back online.",
  draw(
    { ctx, color, keep, fade, box, dot, text, wash, sprite, slash, split, noise },
    t,
    w,
    h,
    words,
  ) {
    wash(w, h);
    const X = 44,
      Y = 46,
      W = w - 88,
      H = h - 92,
      cut = 0.82,
      g = easeOut(span(t, cut + 0.05, 1.7));
    box(X, Y, W, H, 10, color.panel);
    text(words.title, X + 30, Y + 46, 34, color.ink, { weight: 700 });
    text(words.line, X + 30, Y + 86, 21, color.mute, { weight: 500 });
    for (let i = 0; i < 3; i++) {
      const y = Y + 122 + i * 56;
      box(X + 30, y, W - 60, 44, 6, color.bg);
      dot(X + 56, y + 22, 10, color.accent);
      box(X + 80, y + 17, (W - 160) * [0.7, 0.5, 0.84][i], 10, 5, color.panel2);
    }
    const shell = () => {
      keep(() => {
        ctx.beginPath();
        ctx.roundRect(X, Y, W, H, 10);
        ctx.clip();
        ctx.fillStyle = anuimeInks.graphite;
        ctx.fillRect(X, Y, W, H);
        noise(X, Y, W, H, t, 0.9, 5);
        const b = (t * 260) % (H + 80);
        fade(0.25, () => {
          ctx.fillStyle = anuimeInks.white;
          ctx.fillRect(X, Y + b - 60, W, 26);
        });
        box(w / 2 - 134, h / 2 - 34, 268, 68, 6, anuimeInks.night);
        text(
          words.lost,
          w / 2 + (random(Math.floor(t * 14)) > 0.7 ? 5 : 0),
          h / 2 + 1,
          28,
          anuimeInks.paper,
          { align: "center" },
        );
      });
    };
    if (g < 1) split(w, h, w / 2, g * 130, g * 210, shell, 1 - span(t, 1.15, 1.6));
    if (t > cut)
      for (let i = 0; i < 80; i++) {
        const k = span(t, cut + random(i) * 0.12, cut + 0.75 + random(i) * 0.3),
          a = random(i + 9) * 6.28,
          d = easeOut(k) * 190 * random(i + 4);
        const yy = Y + random(i + 2) * H,
          xx = w / 2 - (yy - h / 2) * anuimeLean;
        fade(1 - k, () => {
          ctx.fillStyle = i % 3 ? anuimeInks.static : color.accent;
          const s = 8 * (1 - k * 0.5);
          ctx.fillRect(xx + Math.cos(a) * d, yy + Math.sin(a) * d - k * 30, s, s);
        });
      }
    const s = span(t, cut - 0.03, cut + 0.04),
      hx = (y: number) => w / 2 - (y - h / 2) * anuimeLean;
    slash(
      hx(-20),
      -20,
      hx(mix(-20, h + 20, s)),
      mix(-20, h + 20, s),
      8,
      t > cut - 0.03 ? 1 - span(t, cut + 0.06, cut + 0.36) : 0,
      color.accent,
    );
    const q = span(t, 0.5, cut),
      z = span(t, cut, cut + 0.12);
    sprite("hikari", mix(w * 0.72, w * 0.36, easeOut(z)), mix(h * 0.02, h * 0.98, easeOut(z)), 40, {
      r: mix(-0.9, 1.87, easeOut(z)),
      ax: 0.2,
      a: q * (1 - span(t, cut + 0.12, cut + 0.3)),
    });
  },
  score: (voice) => voice.hush(0, 0.76, 0.16),
};

export type AnuimeStaticSeveranceMoveProps = AnuimePowerProps<typeof words>;

/** Reconnecting. Hikari cuts the static off the page that was under it all along. */
export function AnuimeStaticSeveranceMove(props: AnuimeStaticSeveranceMoveProps) {
  return <AnuimePower move={staticSeveranceMove} {...props} />;
}
