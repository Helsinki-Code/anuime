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
  thin,
} from "@/lib/anuime-power-pen";

const words = { title: "Dashboard", number: "98.2%", label: "Holding", done: "System locked" };

/** The move itself: how it is drawn at any moment, and what it sounds like. */
export const gridforgeAssemblyMove: AnuimeMove<typeof words> = {
  name: "Gridforge Assembly",
  character: "atlas",
  job: "Build or deploy. Drawing, strike, and it's standing.",
  seconds: 3,
  pace: 3.16,
  wide: true,
  pictures: ["atlas1", "atlas2"],
  words,
  caption: "Plates cascade, one strike, seven plates land, a ratchet-click",
  ending: "The drawing is standing as a finished dashboard. A plate says System locked.",
  draw(
    {
      ctx,
      color,
      keep,
      fade,
      place,
      box,
      plate,
      line,
      text,
      wash,
      flash,
      shake,
      sparks,
      ring,
      bolt,
      grid,
      atlas,
    },
    t,
    w,
    h,
    words,
  ) {
    const hit = 1.08,
      big = w > 760,
      sh = t > hit ? 13 * Math.exp(-(t - hit) * 8) : 0;
    keep(() => {
      shake(t, sh);
      wash(w, h, w * 0.6);
      grid(0, 0, w, h - 40, 40, color.accent, 0.1);
      ctx.fillStyle = color.panel2;
      ctx.fillRect(-60, h - 40, w + 120, 110);
      line(
        [
          [-60, h - 40],
          [w + 60, h - 40],
        ],
        color.steel,
        4,
      );
      const X = big ? w * 0.44 : w * 0.49,
        W = w - X - (big ? 60 : 14),
        Y = 34,
        H = h - 40 - Y,
        B = [
          [0, 0, 1, 0.14],
          [0, 0.14, 0.22, 0.86],
          [0.22, 0.14, 0.39, 0.4],
          [0.61, 0.14, 0.39, 0.4],
          [0.22, 0.54, 0.26, 0.46],
          [0.48, 0.54, 0.26, 0.46],
          [0.74, 0.54, 0.26, 0.46],
        ],
        at = (i: number) => 1.2 + [1, 0, 3, 4, 2, 5, 6][i] * 0.13;
      B.forEach((b, i) => {
        const x = X + b[0] * W,
          y = Y + b[1] * H,
          bw = b[2] * W,
          bh = b[3] * H,
          d = span(t, 0.08 + i * 0.07, 0.5 + i * 0.07),
          L = 2 * (bw + bh);
        fade(d ? 0.95 * (1 - span(t, at(i), at(i) + 0.3)) : 0, () => {
          ctx.beginPath();
          ctx.rect(x + 3, y + 3, bw - 6, bh - 6);
          ctx.strokeStyle = color.accent;
          ctx.lineWidth = 2;
          ctx.setLineDash([L * d, L]);
          ctx.stroke();
          ctx.setLineDash([]);
        });
        const u = span(t, at(i) - 0.16, at(i)),
          e = easeIn(u);
        if (u <= 0) return;
        const from = [
            [0, -260],
            [-160, 160],
            [0, -300],
            [260, -120],
            [0, 260],
            [120, 280],
            [300, 120],
          ][i],
          z = 1 + 0.03 * hump(span(t, at(i), at(i) + 0.12));
        place(
          x + bw / 2 + from[0] * (1 - e),
          y + bh / 2 + from[1] * (1 - e),
          () => {
            plate(-bw / 2 + 2, -bh / 2 + 2, bw - 4, bh - 4, 12, i === 0 ? color.blue : color.panel);
            const l = -bw / 2 + 16,
              r = bw / 2;
            if (i === 0)
              text(words.title, l, 1, 22, anuimeInks.white, { face: "tall", weight: 700 });
            if (i === 1)
              for (let j = 0; j < 5; j++)
                box(l, -bh / 2 + 24 + j * 30, bw - 32, 11, 0, j ? color.panel2 : color.accent);
            if (i === 2) {
              text(words.number, l, -10, big ? 44 : 32, color.ink, { face: "tall", weight: 700 });
              text(words.label, l, 24, 19, color.mute, { face: "atlas" });
            }
            if (i === 3)
              for (let j = 0; j < 6; j++) {
                const q = 18 + random(j + 2) * (bh - 60);
                ctx.fillStyle = j === 4 ? color.accent : color.panel2;
                ctx.fillRect(l + (j * (bw - 32)) / 6, bh / 2 - 16 - q, (bw - 32) / 6 - 4, q);
              }
            if (i > 3) {
              box(l, -bh / 2 + 18, bw * 0.5, 11, 0, color.panel2);
              box(l, -bh / 2 + 38, bw - 32, bh - 58, 0, color.panel2);
            }
            bolt(r - 14, bh / 2 - 14, 6, mix(-3, 0, span(t, at(i), at(i) + 0.25)));
          },
          (1 - e) * 0.7 * (i % 2 ? 1 : -1),
          z,
        );
        fade(hump(span(t, at(i), at(i) + 0.2)), () => {
          ctx.beginPath();
          ctx.rect(x + 2, y + 2, bw - 4, bh - 4);
          ctx.strokeStyle = color.accent;
          ctx.lineWidth = 5;
          ctx.stroke();
        });
      });
      const ax = big ? w * 0.17 : w * 0.215,
        k = big ? 1 : 0.84;
      if (t < hit - 0.06)
        atlas(1, ax, h - 32, {
          k: k * (1 + 0.015 * span(t, 0.7, 1)),
          r: -0.09 * easeInOut(span(t, 0.62, hit - 0.08)),
        });
      else atlas(2, ax + 24 * k, h - 30, { k });
      const hx = ax + 24 * k + 146 * k,
        hy = h - 44;
      if (t > hit - 0.06 && t < hit + 0.2) {
        ctx.beginPath();
        ctx.moveTo(ax - 40, h - 330 * k);
        ctx.quadraticCurveTo(hx + 80, h - 360 * k, hx + 6, hy);
        ctx.strokeStyle = thin(anuimeInks.lattice, 0.7 * (1 - span(t, hit, hit + 0.2)));
        ctx.lineWidth = 34;
        ctx.stroke();
      }
      for (let i = 0; i < 3; i++) {
        const u = span(t, hit + i * 0.07, hit + 0.6 + i * 0.07);
        if (u > 0)
          ring(
            hx,
            hy + 6,
            10 + easeOut(u) * 280,
            1 - u,
            i ? color.accent : anuimeInks.white,
            5 - i,
            0.2,
          );
      }
      sparks(hx, hy, t - hit, 40, 640, anuimeInks.lamp, { from: -3.0, to: -0.15, width: 3.5 });
      sparks(hx, hy, t - hit, 24, 520, color.accent, { seed: 80, from: -3.0, to: -0.15 });
    });
    flash(w, h, 0.6 * hump(span(t, hit, hit + 0.1)));
    fade(span(t, 2.3, 2.5), () => {
      const m = big ? 60 : 20;
      plate(m, 24, 196, 48, 10, color.accent);
      text(words.done, m + 20, 49, 25, color.on, { face: "tall", weight: 700 });
    });
  },
  score: (voice) => {
    voice.cascade(0.28, 9, 0.055, 0.12);
    voice.air(0.86, 0.2, 0.2);
    voice.strike(1.08);
    [1.2, 1.33, 1.46, 1.59, 1.72, 1.85, 1.98].forEach((q, i) => voice.plate(q, 0.17, 380 + i * 34));
    voice.ratchet(2.16, 0.3);
  },
};

export type AnuimeGridforgeAssemblyMoveProps = AnuimePowerProps<typeof words>;

/** Build or deploy. A drawing, one strike, and it is standing. */
export function AnuimeGridforgeAssemblyMove(props: AnuimeGridforgeAssemblyMoveProps) {
  return <AnuimePower move={gridforgeAssemblyMove} {...props} />;
}
