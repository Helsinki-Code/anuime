"use client";

import { AnuimePower, type AnuimeMove, type AnuimePowerProps } from "@/lib/anuime-power";
import {
  anuimeInks,
  span,
  mix,
  easeOut,
  easeIn,
  easeInOut,
  overshoot,
  hump,
  random,
  thin,
  anuimeLean,
  anuimePowerColors,
} from "@/lib/anuime-power-pen";
import { anuimeScale } from "@/lib/anuime-power-sound";

const words = { from: "Your app", to: "Their app", done: "Connected again." };

/** The move itself: how it is drawn at any moment, and what it sounds like. */
export const latticeReforgeMove: AnuimeMove<typeof words> = {
  name: "Lattice Reforge",
  character: "kira",
  job: "Reconnecting two systems. I cut, Mochi remembers, Atlas rebuilds.",
  seconds: 6.4,
  pace: 1.6,
  wide: true,
  pictures: ["kira1", "kira2", "mochi1", "mochi2", "atlas1", "atlas2"],
  words,
  caption: "Static, one clean tone, a music box, one strike, then all three in a chord",
  ending: "A bridge joins the two apps, and three lines of light run across it.",
  draw(
    {
      ctx,
      night,
      keep,
      fade,
      dot,
      line,
      text,
      glow,
      wash,
      flash,
      shake,
      slash,
      split,
      sparks,
      ring,
      noise,
      pearl,
      petals,
      bolt,
      kira,
      mochi,
      atlas,
    },
    t,
    w,
    h,
    words,
  ) {
    const big = w > 760,
      K = anuimePowerColors("kira", night),
      M = anuimePowerColors("mochi", night),
      A = anuimePowerColors("atlas", night),
      gy = h * 0.74,
      L = w * 0.27,
      Rr = w * 0.73,
      k = big ? 0.82 : 0.62,
      T1 = 1.0,
      T2 = 2.0,
      T3 = 4.35,
      ok = span(t, 5.0, 5.4),
      sh = t > T3 ? 11 * Math.exp(-(t - T3) * 8) : 0;
    keep(() => {
      shake(t, sh);
      wash(w, h, 0, h * 0.4);
      const g = ctx.createLinearGradient(w * 0.35, 0, w * 0.65, 0);
      g.addColorStop(0, thin(M.bg, 0));
      g.addColorStop(1, M.bg);
      ctx.fillStyle = g;
      ctx.fillRect(-20, -20, w + 40, h + 40);
      const isle = (x0: number, x1: number, col: string, top: string) => {
        const e = x0 > w / 2;
        ctx.beginPath();
        ctx.moveTo(x0, gy);
        ctx.lineTo(x1, gy);
        ctx.lineTo(e ? x1 : x1 - 46, h + 30);
        ctx.lineTo(e ? x0 + 46 : x0, h + 30);
        ctx.closePath();
        ctx.fillStyle = col;
        ctx.fill();
        line(
          [
            [x0, gy],
            [x1, gy],
          ],
          top,
          5,
        );
      };
      for (let i = 0; i < 5; i++) {
        const bw = L / 5.5,
          bh = 60 + random(i + 3) * 130;
        fade(0.7, () => {
          ctx.fillStyle = K.panel2;
          ctx.fillRect(i * bw * 1.1 - 6, gy - bh, bw, bh);
          ctx.fillStyle = ok > 0 ? K.accent : K.mute;
          for (let j = 0; j < 4; j++)
            if (random(i * 5 + j) > 0.45)
              ctx.fillRect(i * bw * 1.1 + 6, gy - bh + 14 + j * 24, bw * 0.36, 9);
        });
      }
      for (let i = 0; i < 4; i++) {
        const x = Rr + 36 + i * (w - Rr) * 0.25,
          r = 24 + random(i) * 26;
        fade(0.85, () => {
          line(
            [
              [x, gy],
              [x, gy - 50 - r],
            ],
            anuimeInks.dust,
            7,
          );
          [
            [-0.6, 0],
            [0.6, 0],
            [0, -0.6],
          ].forEach(([a, b], q) =>
            dot(
              x + a * r,
              gy - 56 - r + b * r,
              r * 0.8,
              q === 2 ? anuimeInks.rose : anuimeInks.ribbon,
            ),
          );
        });
      }
      isle(-30, L, K.panel, K.accent);
      isle(Rr, w + 30, M.panel, M.accent);
      text(words.from, 24, gy + 34, 23, K.ink, { weight: 700 });
      text(words.to, w - 24, gy + 34, 23, M.ink, { face: "mochi", weight: 700, align: "right" });
      const fz = 1 - span(t, T1 + 0.02, T1 + 0.7),
        sm = () =>
          keep(() => {
            ctx.beginPath();
            ctx.rect(L, gy - 120, Rr - L, 170);
            ctx.clip();
            noise(L, gy - 120, Rr - L, 170, t, 0.85, 6);
          });
      if (fz > 0) split(w, h, w / 2, (1 - fz) * 60, (1 - fz) * 120, sm, fz);
      const n = 8,
        pw = (Rr - L) / n,
        bh = 54,
        MEM = [];
      for (let i = 0; i < n; i++) {
        const x = L + i * pw;
        MEM.push(
          [x, gy, x + pw, gy],
          [x, gy - bh, x + pw, gy - bh],
          i % 2 ? [x, gy - bh, x + pw, gy] : [x, gy, x + pw, gy - bh],
          [x, gy, x, gy - bh],
        );
      }
      MEM.push([Rr, gy, Rr, gy - bh]);
      MEM.forEach((m, i) => {
        const d = T2 + 0.2 + (Math.floor(i / 4) / n) * 1.2,
          u = span(t, d, d + 0.3),
          l =
            T3 +
            0.06 +
            (Math.min(Math.floor(i / 4), n - 1 - Math.floor(i / 4) + 0) / n) * 0.7 +
            (i % 4) * 0.02,
          z = span(t, l, l + 0.14);
        if (u > 0 && z < 1)
          fade(u * 0.95, () =>
            glow(anuimeInks.pink, 10, () =>
              line(
                [
                  [m[0], m[1]],
                  [m[2], m[3]],
                ],
                anuimeInks.bow,
                3,
                [3, 7],
              ),
            ),
          );
        if (z > 0)
          line(
            [
              [m[0], m[1] - (1 - easeIn(z)) * 90],
              [m[2], m[3] - (1 - easeIn(z)) * 90],
            ],
            A.steel,
            7,
          );
      });
      for (let i = 0; i <= n; i++) {
        const x = L + i * pw,
          u = span(t, T2 + 0.15 + (i / n) * 1.2, T2 + 0.45 + (i / n) * 1.2),
          z = span(t, T3 + 0.3, T3 + 0.7);
        if (z < 1) pearl(x, gy - bh, 9 * overshoot(u), i, 1 - z);
        if (z > 0) bolt(x, gy - bh, 8 * z, (1 - z) * 4, anuimeInks.steel);
      }
      const run = span(t, 4.95, 5.45);
      if (run > 0) {
        const G = [anuimeInks.violet, anuimeInks.pink, anuimeInks.lattice];
        G.forEach((q, i) =>
          glow(q, 18, () =>
            line(
              [
                [L, gy - 14 - i * 13],
                [mix(L, Rr, easeOut(run)), gy - 14 - i * 13],
              ],
              q,
              5,
            ),
          ),
        );
      }
      // Kira
      const x1 = L * 0.62,
        kd = easeInOut(span(t, T1 - 0.08, T1 + 0.06));
      if (t < T1 - 0.08) kira(1, x1, gy, { k, a: span(t, 0.2, 0.5) });
      else if (t < 1.75)
        kira(2, mix(x1, w * 0.5, kd) - easeOut(span(t, 1.3, 1.75)) * (w * 0.5 - x1), gy, {
          k,
          a: 1 - span(t, 1.5, 1.75),
        });
      else kira(1, x1, gy, { k, a: span(t, 1.75, 2) });
      const s = span(t, T1, T1 + 0.05),
        hx = (y: number) => w / 2 - (y - h / 2) * anuimeLean;
      slash(
        hx(-30),
        -30,
        hx(mix(-30, h + 30, s)),
        mix(-30, h + 30, s),
        10,
        t > T1 ? 1 - span(t, T1 + 0.08, T1 + 0.45) : 0,
        anuimeInks.violet,
      );
      // Mochi
      const x2 = mix(Rr, w, 0.42),
        hop = hump(span(t, T2, T2 + 0.6)) * 40;
      if (t < T2 || t > 3.6)
        mochi(1, x2, gy, { k: k * 0.86, a: span(t, 0.5, 0.8), sx: -1, ax: 0.5 });
      else
        mochi(2, x2 - 10, gy - hop - Math.sin((t - T2) * 5) * 4, { k: k * 0.86, sx: -1, ax: 0.5 });
      // Atlas drops in on the middle, strikes, and stays.
      if (t > 3.55) {
        const y = t < 3.85 ? mix(-60, gy + 4, easeIn(span(t, 3.55, 3.85))) : gy + 4,
          ax = w / 2 - 50 * k;
        fade(t < T3 ? span(t, 3.55, 3.7) : 1, () =>
          t < T3 - 0.05
            ? atlas(1, ax, y, { k: k * 0.86, r: -0.08 * span(t, 4, T3) })
            : atlas(2, ax, gy + 4, { k: k * 0.86 }),
        );
      }
      const ix = w / 2 + 78 * k;
      sparks(ix, gy, t - T3, 34, 560, anuimeInks.lamp, { from: -3, to: -0.1 });
      for (let i = 0; i < 2; i++) {
        const u = span(t, T3 + i * 0.08, T3 + 0.6 + i * 0.08);
        if (u > 0) ring(ix, gy, 10 + easeOut(u) * 260, 1 - u, anuimeInks.lattice, 5, 0.2);
      }
    });
    flash(w, h, 0.65 * hump(span(t, 5, 5.3)));
    fade(ok, () => {
      const s = big ? 60 : 42;
      text(words.done, w / 2, h * 0.16, s, !night ? anuimeInks.indigo : anuimeInks.white, {
        align: "center",
        weight: 700,
      });
    });
    petals(w / 2, h * 0.18, span(t, 5.05, 6.4), 26, 90);
  },
  score: (voice) => {
    voice.hush(0, 0.95, 0.09);
    voice.hikari(1.0, 0.3);
    anuimeScale.forEach((f, i) => voice.chime(2.2 + i * 0.16, f, 0.15));
    voice.cascade(3.7, 7, 0.05, 0.1);
    voice.strike(4.35, 0.7);
    for (let i = 0; i < 6; i++) voice.plate(4.46 + i * 0.07, 0.13, 420 + i * 30);
    voice.ratchet(4.92, 0.22);
    voice.tone(5.02, 2093, { d: 2, v: 0.14, wet: 0.7 });
    [523.25, 659.25, 783.99, 987.77, 1318.5].forEach((f, i) => {
      voice.chime(5.02 + i * 0.03, f, 0.15);
      voice.tone(5.02, f / 2, { d: 2, v: 0.06, a: 0.03, wet: 0.7 });
    });
    voice.tone(5.02, 65.4, { d: 1.9, v: 0.4, a: 0.01, wet: 0.3 });
    voice.bell(5.2, 0.09);
  },
};

export type AnuimeLatticeReforgeMoveProps = AnuimePowerProps<typeof words>;

/** Reconnecting two systems. Kira cuts, Mochi remembers, Atlas rebuilds. */
export function AnuimeLatticeReforgeMove(props: AnuimeLatticeReforgeMoveProps) {
  return <AnuimePower move={latticeReforgeMove} {...props} />;
}
