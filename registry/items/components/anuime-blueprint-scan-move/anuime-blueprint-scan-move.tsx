"use client";

import { AnuimePower, type AnuimeMove, type AnuimePowerProps } from "@/lib/anuime-power";
import { anuimeInks, clamp, span, mix, easeInOut, thin } from "@/lib/anuime-power-pen";

const words = {
  first: "Name",
  second: "Address",
  third: "Card",
  fourth: "Total",
  found: "12 digits. Needs 16.",
  line: "Weak joint: Card. The rest holds.",
};

/** The move itself: how it is drawn at any moment, and what it sounds like. */
export const blueprintScanMove: AnuimeMove<typeof words> = {
  name: "Blueprint Scan",
  character: "atlas",
  job: "Checking. It finds the one joint that will fail.",
  seconds: 2.4,
  pace: 2.53,

  pictures: ["fist"],
  words,
  caption: "A low hum, then one ping",
  ending: "One field is marked. It needs four more digits, and the rest of the form holds.",
  draw(
    { ctx, night, color, keep, fade, box, plate, line, text, wash, sprite, ring, grid },
    t,
    w,
    h,
    words,
  ) {
    wash(w, h);
    const X = w * 0.3,
      Y = 34,
      W = w - X - 30,
      H = h - 74,
      sx = mix(X - 20, X + W + 20, easeInOut(span(t, 0.35, 1.45))),
      found = span(t, 1.0, 1.15),
      F = [words.first, words.second, words.third, words.fourth],
      act = t > 0.35 && t < 1.45;
    plate(X, Y, W, H, 16, color.panel);
    F.forEach((f, i) => {
      const y = Y + 22 + i * ((H - 30) / 4);
      text(f, X + 22, y + 21, 21, color.ink, { face: "atlas" });
      box(X + 116, y + 4, W - 140, 36, 0, color.panel2);
    });
    keep(() => {
      ctx.beginPath();
      ctx.rect(X - 4, Y - 4, clamp(sx - X + 4, 0, W + 8), H + 8);
      ctx.clip();
      fade(1 - span(t, 1.6, 2), () => {
        ctx.fillStyle = thin(anuimeInks.blueprint, 0.9);
        ctx.fillRect(X, Y, W, H);
        grid(X, Y, W, H, 20, color.accent, 0.28);
        plate(X + 3, Y + 3, W - 6, H - 6, 16, null, anuimeInks.lattice, 2);
        F.forEach((f, i) => {
          const y = Y + 22 + i * ((H - 30) / 4);
          text(f, X + 22, y + 21, 21, anuimeInks.chalk, { face: "atlas" });
          ctx.strokeStyle = anuimeInks.lattice;
          ctx.lineWidth = 2;
          ctx.strokeRect(X + 116, y + 4, W - 140, 36);
          line(
            [
              [X + 116, y + 4],
              [X + W - 24, y + 40],
            ],
            thin(anuimeInks.lattice, 0.4),
            1.5,
          );
        });
      });
    });
    if (act) {
      const g = ctx.createLinearGradient(sx - 60, 0, sx, 0);
      g.addColorStop(0, thin(anuimeInks.lattice, 0));
      g.addColorStop(1, thin(anuimeInks.lattice, 0.6));
      ctx.fillStyle = g;
      ctx.fillRect(sx - 60, Y - 14, 60, H + 28);
      line(
        [
          [sx, Y - 20],
          [sx, Y + H + 20],
        ],
        anuimeInks.lattice,
        4,
      );
      fade(0.28, () => {
        ctx.beginPath();
        ctx.moveTo(w * 0.2, h - 84);
        ctx.lineTo(sx, Y - 16);
        ctx.lineTo(sx, Y + H + 16);
        ctx.closePath();
        ctx.fillStyle = anuimeInks.lattice;
        ctx.fill();
      });
    }
    sprite("fist", w * 0.115, h - 74, 66, { r: -0.24 - Math.sin(t * 3) * 0.02 });
    const yb = Y + 22 + 2 * ((H - 30) / 4);
    if (found > 0) {
      const bx = X + 116 + (W - 140) / 2;
      ctx.strokeStyle = color.hot;
      ctx.lineWidth = 4;
      ctx.strokeRect(X + 114, yb + 2, W - 136, 40);
      for (let i = 0; i < 3; i++) {
        const u = span(t, 1 + i * 0.2, 1.7 + i * 0.2);
        if (u > 0) ring(bx, yb + 22, 24 + u * 100, 1 - u, color.hot, 4);
      }
      text(
        words.found,
        X + 128,
        yb + 23,
        20,
        t > 1.6 ? (night ? anuimeInks.ember : anuimeInks.rust) : anuimeInks.ember,
        { face: "atlas" },
      );
    }
    fade(span(t, 1.6, 1.85), () => text(words.line, X, h - 26, 21, color.ink, { face: "atlas" }));
  },
  score: (voice) => {
    voice.hum(0.3, 1.2, 0.16);
    voice.ping(1.02, 0.28);
    voice.tick(1.6, 0.12, 2400);
  },
};

export type AnuimeBlueprintScanMoveProps = AnuimePowerProps<typeof words>;

/** Checking. The scan goes across once and stops people at the one joint that will fail. */
export function AnuimeBlueprintScanMove(props: AnuimeBlueprintScanMoveProps) {
  return <AnuimePower move={blueprintScanMove} {...props} />;
}
