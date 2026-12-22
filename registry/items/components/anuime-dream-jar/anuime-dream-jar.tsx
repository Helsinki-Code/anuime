"use client";

import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";

import { AnuimeButton } from "@/components/ui/anuime-button";
import { AnuimePearl } from "@/lib/anuime-form-parts";
import { AnuimeSpecialStyle, anuimeOwn } from "@/lib/anuime-special-parts";

export type AnuimeDreamJarItem = { title: string; note?: ReactNode; href?: string };

export type AnuimeDreamJarProps = {
  items: AnuimeDreamJarItem[];
  /** Runs with the one that fell out. */
  onPick?: (item: AnuimeDreamJarItem) => void;
  /** Shown before the first shake. */
  title?: ReactNode;
  note?: ReactNode;
  className?: string;
};

const css = `
.anuime-dream-jar{display:flex;width:100%;max-width:620px;flex-wrap:wrap;align-items:center;justify-content:center;gap:20px 26px;color:var(--foreground)}
.anuime-dream-jar__jar{position:relative;width:242px;height:256px;margin:32px 8px 6px;cursor:grab;touch-action:pan-y;user-select:none;transition:transform .35s var(--part-ease)}
.anuime-dream-jar__jar:active{cursor:grabbing;transition:none}
.anuime-dream-jar__inside{position:absolute;top:0;left:6px;width:230px;height:250px;overflow:hidden;border-radius:26px 26px 60px 60px}
.anuime-dream-jar__pearl{position:absolute;top:0;left:0;line-height:0;will-change:transform}
.anuime-dream-jar__glass{position:absolute;inset:0;border:6px solid color-mix(in oklab,var(--foreground) 26%,transparent);border-radius:30px 30px 64px 64px;box-shadow:inset 14px 0 18px -12px white;pointer-events:none}
.anuime-dream-jar__cork{position:absolute;top:-26px;right:18px;left:18px;height:30px;border-radius:14px;background:color-mix(in oklab,var(--accent) 34%,oklch(.78 .07 70));box-shadow:inset 0 -8px 0 color-mix(in oklab,black 16%,transparent)}
.anuime-dream-jar__side{display:grid;flex:1 1 220px;justify-items:start;gap:14px}
.anuime-dream-jar__card{width:100%;min-height:124px;border-radius:28px;padding:22px 24px;background:var(--part-face);box-shadow:var(--part-soft);transition:transform .4s var(--part-ease),opacity .3s ease-out;@starting-style{opacity:0;transform:scale(.9)}}
.anuime-dream-jar__card>:is(b,a){display:block;color:inherit;font-size:19px;font-weight:700;line-height:1.3}
.anuime-dream-jar__card>p{margin:6px 0 0;color:var(--part-mute)}
`;

const width = 230;
const height = 250;
const tones = ["pink", "lavender", "cream"] as const;

type Ball = { x: number; y: number; vx: number; vy: number; r: number };

function pour(count: number): Ball[] {
  return Array.from({ length: count }, (_, index) => ({
    x: 40 + ((index * 53) % 150),
    y: 30 + ((index * 37) % 120),
    vx: 0,
    vy: 0,
    r: 17 + ((index * 7) % 9),
  }));
}

/** One step of falling, bouncing and pushing. Returns how much everything is still moving. */
function settle(balls: Ball[]) {
  for (let pass = 0; pass < 2; pass += 1) {
    for (const ball of balls) {
      ball.vy += 0.32;
      ball.vx *= 0.985;
      ball.vy *= 0.985;
      ball.x += ball.vx;
      ball.y += ball.vy;
      if (ball.x < ball.r || ball.x > width - ball.r) {
        ball.x = Math.max(ball.r, Math.min(width - ball.r, ball.x));
        ball.vx *= -0.45;
      }
      if (ball.y > height - ball.r) {
        ball.y = height - ball.r;
        ball.vy *= -0.32;
        ball.vx *= 0.92;
      } else if (ball.y < ball.r) {
        ball.y = ball.r;
        ball.vy *= -0.4;
      }
    }
    balls.forEach((a, index) => {
      for (const b of balls.slice(index + 1)) {
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const apart = Math.hypot(dx, dy) || 1;
        const overlap = a.r + b.r - apart;
        if (overlap <= 0) continue;
        const nx = dx / apart;
        const ny = dy / apart;
        a.x -= nx * overlap * 0.5;
        a.y -= ny * overlap * 0.5;
        b.x += nx * overlap * 0.5;
        b.y += ny * overlap * 0.5;
        const speed = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
        if (speed >= 0) continue;
        a.vx += speed * nx * 0.6;
        a.vy += speed * ny * 0.6;
        b.vx -= speed * nx * 0.6;
        b.vy -= speed * ny * 0.6;
      }
    });
  }
  return balls.reduce((sum, ball) => sum + Math.abs(ball.vx) + Math.abs(ball.vy), 0);
}

const isStill = () => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false;

/** Mochi's saved things. Shake the jar, and one you had forgotten falls out. */
export function AnuimeDreamJar({
  items,
  onPick,
  title,
  note = "When did you last look?",
  className = "",
}: AnuimeDreamJarProps) {
  const count = Math.max(3, Math.min(16, items.length));
  const [balls] = useState(() => pour(count));
  const [picked, setPicked] = useState<number | null>(null);
  const jar = useRef<HTMLDivElement>(null);
  const pearls = useRef<(HTMLSpanElement | null)[]>([]);
  const frame = useRef(0);
  const awake = useRef(0);
  const seen = useRef<number[]>([]);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  const draw = useCallback(() => {
    balls.forEach((ball, index) => {
      const pearl = pearls.current[index];
      if (pearl) {
        pearl.style.transform = `translate(${ball.x - ball.r}px,${ball.y - ball.r}px)`;
      }
    });
  }, [balls]);
  const wake = useCallback(() => {
    if (isStill()) {
      for (let step = 0; step < 300; step += 1) settle(balls);
      draw();
      return;
    }
    awake.current = 60;
    if (frame.current) return;
    const tick = () => {
      awake.current = settle(balls) > 5 ? 40 : awake.current - 1;
      draw();
      frame.current = awake.current > 0 ? requestAnimationFrame(tick) : 0;
    };
    frame.current = requestAnimationFrame(tick);
  }, [balls, draw]);
  useEffect(() => {
    wake();
    return () => {
      cancelAnimationFrame(frame.current);
      frame.current = 0;
      clearTimeout(timer.current);
    };
  }, [wake]);

  const pop = () => {
    let left = items.map((_, index) => index).filter((index) => !seen.current.includes(index));
    if (left.length === 0) {
      seen.current = [];
      left = items.map((_, index) => index);
    }
    const next = left[Math.floor(Math.random() * left.length)];
    const item = next === undefined ? undefined : items[next];
    if (next === undefined || !item) return;
    seen.current.push(next);
    setPicked(next);
    onPick?.(item);
  };
  const shake = () => {
    for (const ball of balls) {
      ball.vx += (Math.random() - 0.5) * 18;
      ball.vy -= Math.random() * 13;
    }
    wake();
    clearTimeout(timer.current);
    timer.current = setTimeout(pop, isStill() ? 0 : 520);
  };

  const pull = useRef<{ start: number; last: number; far: number } | null>(null);
  const letGo = () => {
    if (jar.current) jar.current.style.transform = "";
    if (pull.current && pull.current.far > 150) pop();
    pull.current = null;
  };
  const out = picked === null ? undefined : items[picked];

  return (
    <>
      <AnuimeSpecialStyle name="dream-jar" css={css} />
      <div
        {...anuimeOwn("mochi")}
        data-anuime-component="dream-jar"
        className={`anuime-part anuime-dream-jar ${className}`}
      >
        <div
          ref={jar}
          aria-hidden="true"
          className="anuime-dream-jar__jar"
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId);
            pull.current = { start: event.clientX, last: event.clientX, far: 0 };
          }}
          onPointerMove={(event) => {
            const held = pull.current;
            if (!held) return;
            const by = event.clientX - held.last;
            held.last = event.clientX;
            held.far += Math.abs(by);
            const lean = Math.max(-46, Math.min(46, event.clientX - held.start));
            if (!isStill()) {
              event.currentTarget.style.transform = `translateX(${lean}px) rotate(${lean * 0.12}deg)`;
            }
            for (const ball of balls) {
              ball.vx -= by * 0.22;
              ball.vy -= Math.abs(by) * 0.08 * Math.random();
            }
            wake();
          }}
          onPointerUp={letGo}
          onPointerCancel={letGo}
        >
          <div className="anuime-dream-jar__inside">
            {balls.map((ball, index) => (
              <span
                // The pearls never change place in the list.
                key={index}
                ref={(element) => {
                  pearls.current[index] = element;
                }}
                className="anuime-dream-jar__pearl"
              >
                <AnuimePearl size={ball.r * 2} tone={tones[index % 3]} />
              </span>
            ))}
          </div>
          <span className="anuime-dream-jar__glass" />
          <span className="anuime-dream-jar__cork" />
        </div>
        <div className="anuime-dream-jar__side">
          <div aria-live="polite" style={{ width: "100%" }}>
            <div key={picked} className="anuime-dream-jar__card">
              {out ? (
                out.href ? (
                  <a href={out.href}>{out.title}</a>
                ) : (
                  <b>{out.title}</b>
                )
              ) : (
                <b>{title ?? `${items.length} things you saved.`}</b>
              )}
              <p>{out ? out.note : note}</p>
            </div>
          </div>
          <AnuimeButton character="mochi" disabled={items.length === 0} onClick={shake}>
            {out ? "Shake again" : "Shake it"}
          </AnuimeButton>
          <span className="anuime-status">Or grab the jar and rattle it.</span>
        </div>
      </div>
    </>
  );
}
