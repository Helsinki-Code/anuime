"use client";

import { useCallback, useEffect, useId, useRef, useState, type HTMLAttributes } from "react";

import { anuimePart, AnuimeStyle } from "@/lib/anuime-parts";
import {
  anuimeScale,
  anuimeSoundPlayer,
  anuimeTune,
  useAnuimeSoundDesk,
  type AnuimeScore,
} from "@/lib/anuime-power-sound";
import { createAnuimeRecipe, type AnuimeCharacter } from "@/lib/anuime-recipe";

type Key = { name: string; caption: string; score: AnuimeScore };

/** Every sound the powers are made from, by the weapon it comes from. */
export const anuimeSounds: Record<AnuimeCharacter, { weapon: string; keys: Key[] }> = {
  kira: {
    weapon: "Hikari",
    keys: [
      { name: "The clean tone", caption: "One clean tone", score: (voice) => voice.hikari(0) },
      {
        name: "Steel, turned aside",
        caption: "Steel ringing",
        score: (voice) => voice.steel(0, 0.28),
      },
      { name: "A step", caption: "A rush of air", score: (voice) => voice.air(0, 0.34, 0.36) },
      {
        name: "Twelve quick cuts",
        caption: "Twelve ticks, each a little higher",
        score: (voice) => {
          for (let i = 0; i < 12; i++) voice.tick(i * 0.062, 0.24, 4200 + i * 180);
        },
      },
      { name: "Static", caption: "Static", score: (voice) => voice.hush(0, 0.8, 0.16) },
      {
        name: "Before time stops",
        caption: "Two heartbeats",
        score: (voice) => {
          voice.thud(0, 70, 0.5);
          voice.thud(0.42, 70, 0.55);
        },
      },
    ],
  },
  mochi: {
    weapon: "Luminelle",
    keys: [
      {
        name: "Music box",
        caption: "One music box note",
        score: (voice) => voice.chime(0, 784, 0.28),
      },
      {
        name: "Her four notes",
        caption: "Four music box notes",
        score: (voice) => anuimeTune.forEach((pitch, i) => voice.chime(i * 0.3, pitch, 0.26)),
      },
      {
        name: "A pearl blooms",
        caption: "A glass bell",
        score: (voice) => {
          voice.bell(0, 0.18);
        },
      },
      { name: "Boing", caption: "Boing", score: (voice) => voice.boing(0, 0.36) },
      { name: "Giggle", caption: "A giggle", score: (voice) => voice.giggle(0) },
      {
        name: "Scale of eight",
        caption: "Eight rising notes",
        score: (voice) => anuimeScale.forEach((pitch, i) => voice.chime(i * 0.13, pitch, 0.2)),
      },
    ],
  },
  atlas: {
    weapon: "Gridforge",
    keys: [
      {
        name: "Plates cascade",
        caption: "Nine plates falling into place",
        score: (voice) => voice.cascade(0, 9, 0.055, 0.18),
      },
      { name: "The strike", caption: "One heavy strike", score: (voice) => voice.strike(0, 0.8) },
      {
        name: "Ratchet-click",
        caption: "A ratchet, then a click",
        score: (voice) => voice.ratchet(0, 0.36),
      },
      {
        name: "Scan and ping",
        caption: "A low hum, then one ping",
        score: (voice) => {
          voice.hum(0, 0.7, 0.18);
          voice.ping(0.7, 0.3);
        },
      },
      { name: "Weld", caption: "Sparks", score: (voice) => voice.sparks(0, 0.7, 0.24) },
      { name: "Steam", caption: "Steam", score: (voice) => voice.steam(0, 1, 0.26) },
      {
        name: "Rivet, pleased",
        caption: "Two chirps",
        score: (voice) => {
          voice.chirp(0, 0.2);
          voice.chirp(0.28, 0.16);
        },
      },
    ],
  },
};

const css = `
.anuime-sound-board{width:100%;min-width:0;overflow:hidden;container-type:inline-size}
.anuime-sound-board__top{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:8px 24px;padding:22px 24px 10px}
.anuime-sound-board__name{margin:0;font-size:23px;font-weight:700;letter-spacing:-.02em;line-height:1.15}
.anuime-sound-board__line{margin:4px 0 0;color:var(--part-mute);line-height:1.5}
.anuime-sound-board__mute{min-height:var(--part-h);border:0;border-radius:var(--part-r);padding:0 20px;background:var(--primary);color:var(--primary-foreground);font:inherit;font-weight:600;cursor:pointer}
.anuime-sound-board__volume{display:grid;grid-column:1/-1;grid-template-columns:auto minmax(0,1fr);align-items:center;gap:20px;font-weight:600}
.anuime-sound-board__volume>input{width:100%;height:44px;margin:0;accent-color:var(--primary);cursor:pointer}
.anuime-sound-board__bars{display:block;width:calc(100% - 48px);height:110px;margin:0 24px;color:var(--part-ink)}
.anuime-sound-board__caption{min-height:1.5em;margin:0;padding:8px 24px 18px;color:var(--part-mute);font-size:15px;line-height:1.5}
.anuime-sound-board__racks{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px}
.anuime-sound-board__rack{display:grid;align-content:start;gap:6px;padding:22px 24px 26px;background:var(--part-well)}
.anuime-sound-board__weapon{margin:0 0 6px;font-size:20px;font-weight:700;line-height:1.2}
.anuime-sound-board__key{min-height:48px;border:0;border-radius:var(--part-r);padding:0 20px;background:var(--secondary);color:var(--secondary-foreground);font:inherit;font-weight:600;text-align:left;cursor:pointer;transition:background-color var(--part-quick),color var(--part-quick)}
.anuime-sound-board__key:hover{background:var(--part-hover);color:var(--part-hover-ink)}
.anuime-sound-board__key[data-lit="true"]{background:var(--primary);color:var(--primary-foreground)}
@container (max-width:760px){
.anuime-sound-board__racks{grid-template-columns:minmax(0,1fr)}
}
`;

const ownLevels = () => anuimeSoundPlayer.levels();

export type AnuimeSoundBoardProps = HTMLAttributes<HTMLDivElement> & {
  /** Whose material the board itself is made from. */
  character?: AnuimeCharacter;
  title?: string;
};

/** Every sound, one volume and a mute button. Nothing plays until a key is pressed. */
export function AnuimeSoundBoard({
  character = "kira",
  title = "Sound Board",
  className = "",
  ...props
}: AnuimeSoundBoardProps) {
  const id = useId();
  const desk = useAnuimeSoundDesk();
  const [ownVolume, setOwnVolume] = useState(0.7);
  const [ownMute, setOwnMute] = useState(false);
  const [lit, setLit] = useState<Key | null>(null);
  const bars = useRef<HTMLCanvasElement>(null);
  const frame = useRef(0);
  const until = useRef(0);
  const player = useRef<AnuimeCharacter>("kira");
  const volume = desk?.volume ?? ownVolume;
  const muted = desk ? !desk.on : ownMute;
  const levels = desk?.levels ?? ownLevels;

  const draw = useCallback(() => {
    const element = bars.current;
    const ink = element?.getContext("2d");
    if (!element || !ink) return;
    const density = Math.min(2, window.devicePixelRatio || 1);
    const { width, height } = element.getBoundingClientRect();
    element.width = width * density;
    element.height = height * density;
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const heard = still ? null : levels();
    const count = width < 600 ? 34 : 72;
    const step = element.width / count;
    const middle = element.height / 2;
    ink.fillStyle = getComputedStyle(element).color;
    let sum = 0;
    for (let i = 0; i < count; i++) {
      const level = heard
        ? (heard[Math.floor(Math.pow(i / count, 1.7) * heard.length * 0.82)] ?? 0) / 255
        : 0;
      sum += level;
      const tall = Math.max(4 * density, level * element.height * 0.96);
      const x = i * step;
      ink.globalAlpha = level > 0.01 ? 1 : 0.35;
      ink.beginPath();
      if (player.current === "mochi") {
        ink.roundRect(x + step * 0.16, middle - tall / 2, step * 0.68, tall, step);
      } else if (player.current === "atlas") {
        ink.rect(x + step * 0.1, element.height - tall, step * 0.8, tall);
      } else {
        const lean = tall * 0.15;
        ink.moveTo(x + step * 0.35 + lean, middle - tall / 2);
        ink.lineTo(x + step * 0.7 + lean, middle - tall / 2);
        ink.lineTo(x + step * 0.65 - lean, middle + tall / 2);
        ink.lineTo(x + step * 0.3 - lean, middle + tall / 2);
      }
      ink.fill();
    }
    frame.current =
      sum > 0.05 || performance.now() < until.current ? requestAnimationFrame(draw) : 0;
  }, [levels]);

  useEffect(() => {
    draw();
    return () => {
      cancelAnimationFrame(frame.current);
      frame.current = 0;
    };
  }, [draw]);

  useEffect(() => {
    if (!lit) return undefined;
    const timer = setTimeout(() => setLit(null), 1800);
    return () => clearTimeout(timer);
  }, [lit]);

  const press = (owner: AnuimeCharacter, key: Key) => {
    player.current = owner;
    if (!muted) (desk ?? anuimeSoundPlayer).play(key.score);
    setLit(key);
    until.current = performance.now() + 500;
    if (!frame.current) frame.current = requestAnimationFrame(draw);
  };
  const setVolume = (next: number) => {
    if (desk) desk.setVolume?.(next);
    else {
      setOwnVolume(next);
      anuimeSoundPlayer.setVolume(ownMute ? 0 : next);
    }
  };
  const setMuted = (next: boolean) => {
    if (desk) desk.setOn?.(!next);
    else {
      setOwnMute(next);
      anuimeSoundPlayer.setVolume(next ? 0 : ownVolume);
    }
  };

  return (
    <>
      <AnuimeStyle name="sound-board" css={css} />
      <section
        {...props}
        {...anuimePart(createAnuimeRecipe(character))}
        aria-labelledby={`${id}-title`}
        className={`anuime-part anuime-panel anuime-sound-board ${className}`}
      >
        <div className="anuime-sound-board__top">
          <div>
            <h3 id={`${id}-title`} className="anuime-sound-board__name">
              {title}
            </h3>
            <p className="anuime-sound-board__line">
              Every sound the powers use. All made in code, with no audio files.
            </p>
          </div>
          <button
            type="button"
            className="anuime-sound-board__mute"
            onClick={() => setMuted(!muted)}
          >
            {muted ? "Turn sound on" : "Mute"}
          </button>
          <label className="anuime-sound-board__volume">
            <span>Volume</span>
            <input
              type="range"
              min={0}
              max={100}
              value={Math.round(volume * 100)}
              onChange={(event) => setVolume(Number(event.target.value) / 100)}
            />
          </label>
        </div>
        <canvas ref={bars} className="anuime-sound-board__bars" aria-hidden="true" />
        <p className="anuime-sound-board__caption" aria-live="polite">
          {lit ? `♪ ${lit.caption}${muted ? " (muted)" : ""}` : ""}
        </p>
        <div className="anuime-sound-board__racks">
          {(Object.keys(anuimeSounds) as AnuimeCharacter[]).map((owner) => (
            <div
              key={owner}
              {...anuimePart(createAnuimeRecipe(owner))}
              role="group"
              aria-label={anuimeSounds[owner].weapon}
              className="anuime-part anuime-sound-board__rack"
            >
              <p className="anuime-sound-board__weapon">{anuimeSounds[owner].weapon}</p>
              {anuimeSounds[owner].keys.map((key) => (
                <button
                  key={key.name}
                  type="button"
                  data-lit={lit === key || undefined}
                  className="anuime-sound-board__key"
                  onClick={() => press(owner, key)}
                >
                  {key.name}
                </button>
              ))}
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
