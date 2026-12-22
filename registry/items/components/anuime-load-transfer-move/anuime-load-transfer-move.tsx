"use client";

import { AnuimePower, type AnuimeMove, type AnuimePowerProps } from "@/lib/anuime-power";
import { anuimeInks, span, mix, easeOut, easeIn, hump, random } from "@/lib/anuime-power-pen";

const words = {
  title: "Your page",
  after: "Barely noticed",
  before: "Quiet",
  number: "40,000",
  crowd: "visitors, all at once",
  line: "Load carried. Nothing moved but the floor.",
};

/** The move itself: how it is drawn at any moment, and what it sounds like. */
export const loadTransferMove: AnuimeMove<typeof words> = {
  name: "Load Transfer",
  character: "atlas",
  job: "Heavy traffic. The weight goes into the ground, not the page.",
  seconds: 2.5,
  pace: 2.63,

  pictures: [],
  words,
  caption: "One deep thud going into the ground",
  ending: "The weight has gone down the columns into the ground, and the page has not moved.",
  draw({ ctx, color, fade, plate, dot, line, text, glow, wash, sparks, bolt }, t, w, h, words) {
    const hit = 0.62,
      gy = h - 78,
      x = w / 2,
      PW = Math.min(360, w * 0.58),
      py = h * 0.42,
      dip = t > hit ? 9 * Math.exp(-(t - hit) * 5) * Math.cos((t - hit) * 26) : 0;
    wash(w, h, x, 0);
    for (let i = 0; i < 6; i++) {
      const u = span(t, hit + 0.3 + i * 0.1, hit + 1.25 + i * 0.1);
      if (u > 0) {
        fade(1 - u, () => {
          ctx.beginPath();
          ctx.ellipse(x, gy + 24, 40 + easeOut(u) * w * 0.6, 8 + easeOut(u) * 46, 0, 0, Math.PI);
          ctx.strokeStyle = color.accent;
          ctx.lineWidth = 4;
          ctx.stroke();
        });
      }
    }
    ctx.fillStyle = color.panel2;
    ctx.fillRect(0, gy, w, 26);
    line(
      [
        [0, gy],
        [w, gy],
      ],
      color.steel,
      4,
    );
    const cols = [-1, -0.34, 0.34, 1].map((q) => x + (q * (PW - 40)) / 2);
    cols.forEach((q) => {
      ctx.fillStyle = color.steel;
      ctx.fillRect(q - 11, py + 84 + dip, 22, gy - py - 84 - dip);
      for (let j = 0; j < 4; j++) {
        const u = span(t, hit + 0.05 + j * 0.09, hit + 0.5 + j * 0.09);
        if (u > 0 && u < 1) {
          const y = mix(py + 90, gy - 8, u);
          glow(color.accent, 14, () => {
            ctx.beginPath();
            ctx.moveTo(q, y + 14);
            ctx.lineTo(q - 11, y - 4);
            ctx.lineTo(q + 11, y - 4);
            ctx.closePath();
            ctx.fillStyle = color.accent;
            ctx.fill();
          });
        }
      }
    });
    plate(x - PW / 2, py + dip, PW, 86, 14, color.panel);
    text(words.title, x - PW / 2 + 24, py + 32 + dip, 27, color.ink, { face: "tall", weight: 700 });
    text(t > hit ? words.after : words.before, x - PW / 2 + 24, py + 61 + dip, 20, color.mute, {
      face: "atlas",
    });
    bolt(x + PW / 2 - 24, py + 60 + dip, 8);
    const k = easeIn(span(t, 0.12, hit)),
      off = span(t, hit + 0.55, hit + 1.1),
      by = t < hit ? mix(-130, py - 92, k) : py - 92 + dip;
    fade(1 - off, () => {
      plate(x - PW * 0.36, by - off * 30, PW * 0.72, 92, 12, color.hot);
      text(words.number, x, by + 36 - off * 30, 44, anuimeInks.soot, {
        face: "tall",
        weight: 700,
        align: "center",
      });
      text(words.crowd, x, by + 70 - off * 30, 19, anuimeInks.soot, {
        face: "atlas",
        align: "center",
      });
    });
    if (off > 0)
      for (let i = 0; i < 34; i++) {
        const u = span(t, hit + 0.55 + random(i) * 0.3, hit + 1.4 + random(i) * 0.3);
        fade(hump(u), () =>
          dot(
            x + (random(i + 3) - 0.5) * PW * 0.7 + (random(i + 6) - 0.5) * 120 * u,
            by + random(i + 8) * 80 - u * 50,
            4,
            color.hot,
          ),
        );
      }
    sparks(x, py, t - hit, 22, 380, color.hot, { from: -3.1, to: 0 });
    fade(span(t, 1.75, 2), () =>
      text(words.line, x, h - 28, 21, color.ink, { face: "atlas", align: "center" }),
    );
  },
  score: (voice) => {
    voice.air(0.25, 0.3, 0.16);
    voice.thud(0.62, 92, 0.7);
    voice.tone(0.72, 72, { d: 1.3, v: 0.42, to: 30, wet: 0.4 });
    [0.78, 0.87, 0.96, 1.05].forEach((q, i) => voice.plate(q, 0.08, 300 - i * 40));
  },
};

export type AnuimeLoadTransferMoveProps = AnuimePowerProps<typeof words>;

/** Heavy traffic. The weight goes into the ground, not the page. */
export function AnuimeLoadTransferMove(props: AnuimeLoadTransferMoveProps) {
  return <AnuimePower move={loadTransferMove} {...props} />;
}
