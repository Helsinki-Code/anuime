"use client";

import { AnuimePower, type AnuimeMove, type AnuimePowerProps } from "@/lib/anuime-power";
import {
  anuimeInks,
  span,
  mix,
  easeOut,
  easeInOut,
  hump,
  random,
  thin,
} from "@/lib/anuime-power-pen";

const words = { done: "You're back. Hi!" };

/** The move itself: how it is drawn at any moment, and what it sounds like. */
export const everyonesDreamMove: AnuimeMove<typeof words> = {
  name: "Everyone's Dream",
  character: "mochi",
  job: "Restoring something deleted. She pulls it back out of the static.",
  seconds: 4.6,
  pace: 1.6,
  wide: true,
  pictures: ["mochi-night", "mochi1", "mochi2"],
  words,
  caption: "Static, then a rising scale and a warm chord",
  ending: "The lost picture is whole again above the static.",
  draw(
    {
      ctx,
      color,
      pictures,
      keep,
      fade,
      place,
      box,
      text,
      wash,
      noise,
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
    wash(w, h, w / 2, h * 0.9);
    const big = w > 760,
      CX = big ? w * 0.6 : w * 0.64,
      W = big ? 400 : 330,
      H = big ? 250 : 214,
      X = CX - W / 2,
      Y = 44,
      nx = 10,
      ny = 6,
      sea = h * 0.74,
      lift = easeInOut(span(t, 0.9, 3));
    fade(0.9 * span(t, 0.7, 1.2) * (1 - span(t, 3.4, 4)), () => {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, thin(anuimeInks.candle, 0));
      g.addColorStop(1, thin(anuimeInks.petal, 0.75));
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(CX - 70, h);
      ctx.lineTo(CX - W * 0.66, 0);
      ctx.lineTo(CX + W * 0.66, 0);
      ctx.lineTo(CX + 70, h);
      ctx.fill();
    });
    const done = span(t, 3, 3.45),
      im = pictures["mochi-night"];
    if (im && im.width) {
      const k = Math.max(W / im.width, H / im.height) * 1.12,
        sw = W / k,
        sh = H / k,
        sx = (im.width - sw) * 0.9,
        sy = (im.height - sh) * 0.1;
      for (let j = 0; j < ny; j++)
        for (let i = 0; i < nx; i++) {
          const q = i + j * nx,
            d = 0.95 + random(q) * 1.15 + (ny - j) * 0.03,
            u = span(t, d, d + 0.85),
            e = easeInOut(u);
          if (u <= 0) continue;
          const tw = W / nx,
            thh = H / ny,
            fx = X + (i + 0.5) * tw,
            fy = Y + (j + 0.5) * thh,
            a = (1 - e) * (random(q + 3) * 7 - 3.5),
            sxp = CX + (random(q + 9) - 0.5) * W * 0.8;
          place(
            mix(sxp, fx, e) + Math.sin(e * 6 + q) * 34 * (1 - e),
            mix(sea + 24, fy, e),
            () => {
              ctx.drawImage(
                im,
                sx + (i * sw) / nx,
                sy + (j * sh) / ny,
                sw / nx,
                sh / ny,
                -tw / 2 - 0.4,
                -thh / 2 - 0.4,
                tw + 0.8,
                thh + 0.8,
              );
              fade(1 - e, () => {
                ctx.fillStyle = anuimeInks.ash;
                ctx.fillRect(-tw / 2, -thh / 2, tw, thh);
              });
            },
            a,
            mix(0.6, 1, e),
          );
        }
    }
    if (done > 0) {
      fade(done, () => {
        box(X, Y, W, H, 14, null, anuimeInks.cream, 7);
      });
      fade(hump(done), () => {
        ctx.fillStyle = anuimeInks.white;
        ctx.fillRect(X, Y, W, H);
      });
    }
    fade(0.95, () => {
      for (let k = 0; k < 6; k++) {
        const y = sea + k * ((h - sea) / 6),
          am = 7 + k * 2;
        keep(() => {
          ctx.beginPath();
          ctx.moveTo(-10, h + 10);
          for (let x = -10; x <= w + 20; x += 24)
            ctx.lineTo(x, y + Math.sin(x * 0.02 + t * 2 + k) * am);
          ctx.lineTo(w + 20, h + 10);
          ctx.closePath();
          ctx.clip();
          ctx.fillStyle = k % 2 ? anuimeInks.stone : anuimeInks.slate;
          ctx.fillRect(-10, y - 30, w + 40, h);
          noise(-10, y - 20, w + 40, h - y + 30, t + k * 0.31, 0.42 * (1 - lift * 0.3), 6);
        });
      }
    });
    const up = span(t, 0.5, 0.95),
      mx = big ? w * 0.22 : w * 0.2,
      my = h - 14 - easeOut(up) * 26;
    if (t < 0.78) mochi(1, mx, my);
    else mochi(2, mx, my - Math.sin(t * 2.4) * 7);
    const tp = [mx + 122, my - 206];
    for (let i = 0; i < 16; i++) {
      const u = (t * 0.5 + random(i)) % 1;
      fade(span(t, 0.9, 1.3) * hump(u) * (1 - span(t, 3.6, 4.2)), () =>
        pearl(CX + Math.sin(u * 7 + i) * (W * 0.62), mix(sea, 20, u), 5 + random(i) * 7, i),
      );
    }
    if (t > 0.78) twinkle(tp[0], tp[1], 18 + Math.sin(t * 8) * 5, 1 - span(t, 3.5, 4.1));
    fade(span(t, 3.4, 3.8), () => {
      const y = Y + H + 24;
      box(CX - 130, y - 4, 260, 50, 25, color.panel);
      text(words.done, CX, y + 22, 24, color.ink, { align: "center", face: "mochi", weight: 900 });
    });
    petals(CX, Y + H / 2, span(t, 3.1, 4.4), 26, 60);
  },
  score: (voice) => {
    voice.hush(0, 1.3, 0.05);
    [261.6, 329.6, 392, 493.9, 523.3, 659.3, 784, 987.8, 1046.5, 1318.5].forEach((f, i) =>
      voice.chime(0.9 + i * 0.22, f, 0.15),
    );
    [261.6, 392, 523.3, 659.3, 987.8].forEach((f) =>
      voice.tone(3.05, f, { d: 1.7, v: 0.09, a: 0.05, wet: 0.7 }),
    );
    voice.bell(3.12, 0.15);
  },
};

export type AnuimeEveryonesDreamMoveProps = AnuimePowerProps<typeof words>;

/** Restoring something deleted. Mochi pulls it back out of the static, piece by piece. */
export function AnuimeEveryonesDreamMove(props: AnuimeEveryonesDreamMoveProps) {
  return <AnuimePower move={everyonesDreamMove} {...props} />;
}
