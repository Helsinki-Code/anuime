"use client";

import {
  useCallback,
  useEffect,
  useId,
  useImperativeHandle,
  useRef,
  useState,
  type HTMLAttributes,
  type ReactNode,
  type Ref,
} from "react";

import { AnuimeStyle, anuimePart } from "@/lib/anuime-parts";
import {
  anuimePictures,
  anuimePowerFonts,
  anuimeStageHeight,
  createAnuimePen,
  type AnuimePen,
  type AnuimePictureName,
  type AnuimePictures,
} from "@/lib/anuime-power-pen";
import { anuimeSoundPlayer, useAnuimeSoundDesk, type AnuimeScore } from "@/lib/anuime-power-sound";
import {
  createAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeMotionLevel,
} from "@/lib/anuime-recipe";

export type AnuimeWords = Record<string, string>;

/** One power: a picture for every moment of it, and the sound that goes with it. */
export type AnuimeMove<Words extends AnuimeWords = AnuimeWords> = {
  name: string;
  character: AnuimeCharacter;
  /** Its one job in an app. */
  job: string;
  /** How long it runs at show speed. */
  seconds: number;
  /** How many times faster it plays in an app. */
  pace: number;
  /** Drawn on a wide stage. */
  wide?: boolean;
  pictures: readonly AnuimePictureName[];
  /** The words drawn on the stage. Pass your own through the `words` prop. */
  words: Words;
  /** What it sounds like, for people who read their sound. */
  caption: string;
  /** What can be seen when it has finished. */
  ending: string;
  draw: (pen: AnuimePen, t: number, w: number, h: number, words: Words) => void;
  score: AnuimeScore;
};

export type AnuimePowerSpeed = "app" | "show" | "slow";
export type AnuimeHour = "auto" | "day" | "night";

const loaded = new Map<string, Promise<HTMLImageElement | null>>();
function loadPicture(src: string) {
  const known = loaded.get(src);
  if (known) return known;
  const loading = new Promise<HTMLImageElement | null>((resolve) => {
    const picture = new Image();
    picture.addEventListener("load", () => resolve(picture));
    picture.addEventListener("error", () => {
      loaded.delete(src);
      resolve(null);
    });
    picture.src = src;
  });
  loaded.set(src, loading);
  return loading;
}

/** Light words mean a dark page, whatever the colours are written in. */
function isNight(element: HTMLElement) {
  const probe = document.createElement("canvas");
  probe.width = 1;
  probe.height = 1;
  const ink = probe.getContext("2d", { willReadFrequently: true });
  if (!ink) return true;
  ink.fillStyle = getComputedStyle(element).color;
  ink.fillRect(0, 0, 1, 1);
  const [red, green, blue] = ink.getImageData(0, 0, 1, 1).data;
  return red * 0.3 + green * 0.59 + blue * 0.11 > 127;
}

type StageOptions = {
  character: AnuimeCharacter;
  seconds: number;
  pictures: readonly AnuimePictureName[];
  draw: (pen: AnuimePen, t: number, w: number, h: number) => void;
  /** Where the pictures are served from. */
  art: string;
  hour: AnuimeHour;
  motion: AnuimeMotionLevel;
  /** Plays once, without sound, the first time the stage is in view. */
  autoPlay: boolean;
  /** How fast it plays by itself. */
  rate: number;
  onTime?: (t: number) => void;
};

/** One stage: a picture that is a function of time, a way to play it and a way to drag it. */
export function useAnuimeStage(options: StageOptions) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const latest = useRef(options);
  const pictures = useRef<AnuimePictures>({});
  const time = useRef(0);
  const frame = useRef(0);
  const seen = useRef(false);
  const night = useRef<boolean | null>(null);
  const [playing, setPlaying] = useState(false);
  const { art, autoPlay, character, hour, motion, rate, seconds } = options;
  const needed = options.pictures.join();

  const isStill = useCallback(
    () =>
      latest.current.motion === "still" ||
      matchMedia("(prefers-reduced-motion: reduce)").matches ||
      Boolean(canvas.current?.closest(".anuime-motion-still")),
    [],
  );

  const paint = useCallback(() => {
    const element = canvas.current;
    const ctx = element?.getContext("2d");
    if (!element || !ctx) return;
    const bounds = element.getBoundingClientRect();
    if (!bounds.width || !bounds.height) return;
    const density = Math.min(2, window.devicePixelRatio || 1);
    const width = Math.round(bounds.width * density);
    const height = Math.round(bounds.height * density);
    if (element.width !== width || element.height !== height) {
      element.width = width;
      element.height = height;
    }
    const now = latest.current;
    night.current ??= now.hour === "auto" ? isNight(element) : now.hour === "night";
    const scale = height / anuimeStageHeight;
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.clearRect(0, 0, width, height);
    const pen = createAnuimePen(ctx, {
      character: now.character,
      night: night.current,
      pictures: pictures.current,
      scale,
      calm: now.motion === "calm",
    });
    pen.keep(() => now.draw(pen, time.current, width / scale, anuimeStageHeight));
    now.onTime?.(time.current);
  }, []);

  const halt = useCallback(() => {
    cancelAnimationFrame(frame.current);
    frame.current = 0;
    setPlaying(false);
  }, []);

  const seek = useCallback(
    (t: number) => {
      halt();
      time.current = t;
      paint();
    },
    [halt, paint],
  );

  const play = useCallback(
    (speed: number, onEnd?: () => void) => {
      halt();
      const { seconds: length } = latest.current;
      if (isStill()) {
        time.current = length;
        paint();
        onEnd?.();
        return;
      }
      const began = performance.now();
      setPlaying(true);
      const step = (now: number) => {
        time.current = Math.min(length, Math.max(0, ((now - began) / 1000) * speed));
        paint();
        if (time.current < length) {
          frame.current = requestAnimationFrame(step);
        } else {
          frame.current = 0;
          setPlaying(false);
          onEnd?.();
        }
      };
      frame.current = requestAnimationFrame(step);
    },
    [halt, isStill, paint],
  );

  useEffect(() => {
    latest.current = options;
  });

  // Draw again when anything the picture depends on changes, unless it is already being drawn.
  useEffect(() => {
    night.current = null;
    if (!frame.current) {
      if (isStill()) time.current = seconds;
      paint();
    }
  }, [character, hour, isStill, motion, options.draw, paint, seconds]);

  useEffect(() => {
    let live = true;
    const names = needed.split(",") as AnuimePictureName[];
    const base = art.replace(/\/$/u, "");
    const ready = Promise.all([
      ...names.filter(Boolean).map(async (name) => {
        const picture = await loadPicture(`${base}/${anuimePictures[name]}`);
        if (picture) pictures.current[name] = picture;
      }),
      ...anuimePowerFonts[character].map((font) => document.fonts?.load(font).catch(() => [])),
    ]);
    let watcher: IntersectionObserver | undefined;
    void ready.then(() => {
      if (!live) return;
      if (!frame.current) paint();
      if (!autoPlay || seen.current || !canvas.current) return;
      watcher = new IntersectionObserver(
        ([entry]) => {
          if (!entry.isIntersecting || seen.current) return;
          seen.current = true;
          watcher?.disconnect();
          if (!frame.current && time.current === 0) play(rate);
        },
        { threshold: 0.7 },
      );
      watcher.observe(canvas.current);
    });
    return () => {
      live = false;
      watcher?.disconnect();
    };
  }, [art, autoPlay, character, needed, paint, play, rate]);

  useEffect(() => {
    const element = canvas.current;
    if (!element) return undefined;
    const redraw = () => {
      if (!frame.current) paint();
    };
    const size = new ResizeObserver(redraw);
    size.observe(element);
    // Day and night are usually a class or an attribute on something above.
    const theme = new MutationObserver(() => {
      night.current = null;
      redraw();
    });
    for (let above = element.parentElement; above; above = above.parentElement) {
      theme.observe(above, {
        attributes: true,
        attributeFilter: ["class", "data-theme", "data-character"],
      });
    }
    return () => {
      size.disconnect();
      theme.disconnect();
      cancelAnimationFrame(frame.current);
      frame.current = 0;
    };
  }, [paint]);

  return { canvas, playing, play, seek, halt };
}

/** Plays a score through the page's own sound desk, or by itself when `sound` asks for it. */
export function useAnuimeSound(sound: boolean | undefined) {
  const desk = useAnuimeSoundDesk();
  const stop = useRef<(() => void) | null>(null);
  const on = desk ? desk.on && sound !== false : sound === true;
  const hush = useCallback(() => {
    stop.current?.();
    stop.current = null;
  }, []);
  const sing = useCallback(
    (score: AnuimeScore, rate = 1) => {
      hush();
      if (!on) return false;
      stop.current = (desk ?? anuimeSoundPlayer).play(score, rate);
      return true;
    },
    [desk, hush, on],
  );
  useEffect(() => hush, [hush]);
  return { on, sing, hush };
}

const css = `
.anuime-power{position:relative;width:100%;container-type:inline-size;min-width:0;overflow:hidden;color:var(--foreground);font-size:16px}
.anuime-power[data-character="atlas"]{--part-notch:22px;clip-path:var(--part-clip)}
.anuime-power__stage{display:block;width:100%;border:0;padding:0;background:none;cursor:pointer;-webkit-tap-highlight-color:transparent}
.anuime-power__stage>canvas{display:block;width:100%;aspect-ratio:1.6}
.anuime-power[data-wide="true"] .anuime-power__stage>canvas{aspect-ratio:2.3}
.anuime-power__foot{display:grid;grid-template-columns:minmax(0,1fr) auto;align-items:center;gap:8px 24px;padding:20px 24px 14px}
.anuime-power__name{margin:0;font-size:23px;font-weight:700;letter-spacing:-.02em;line-height:1.15}
.anuime-power__job{margin:4px 0 0;color:var(--part-mute);line-height:1.5}
.anuime-power__buttons{display:flex;flex-wrap:wrap;align-items:center;justify-content:flex-end;gap:8px}
.anuime-power__play{display:inline-flex;min-height:var(--part-h);align-items:center;gap:8px;border:0;border-radius:var(--part-r);padding:0 20px 0 15px;background:var(--primary);color:var(--primary-foreground);font:inherit;font-weight:600;cursor:pointer}
.anuime-power__play>svg{width:20px;height:20px;flex:none;fill:none;stroke:currentColor;stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round}
.anuime-power__play>svg[data-solid="true"]{fill:currentColor}
.anuime-power__drag{grid-column:1/-1;width:100%;height:44px;margin:0;accent-color:var(--primary);cursor:pointer;touch-action:pan-y}
.anuime-power__caption{grid-column:1/-1;min-height:1.5em;margin:0;color:var(--part-mute);font-size:15px;line-height:1.5}
.anuime-power__unseen{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap}
.anuime-power[data-character="kira"] .anuime-power__stage:focus-visible{outline-offset:-4px}
.anuime-power[data-character="mochi"] .anuime-power__stage:focus-visible{border-radius:var(--part-r-sheet);outline-offset:-4px}
.anuime-power[data-character="atlas"] .anuime-power__stage:focus-visible{outline-offset:-4px}
@container (max-width:600px){
.anuime-power .anuime-power__stage>canvas,.anuime-power[data-wide="true"] .anuime-power__stage>canvas{aspect-ratio:1.45}
.anuime-power__foot{grid-template-columns:minmax(0,1fr);padding:16px 16px 8px}
.anuime-power__buttons{justify-content:flex-start}
}
`;

export function AnuimePlayIcon({ again = false }: { again?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" data-solid={!again || undefined}>
      <path d={again ? "M5 12a7 7 0 1 0 2.2-5.1M7 3v4h4" : "M7 4.5L19 12L7 19.5Z"} />
    </svg>
  );
}

export type AnuimePowerHandle = {
  /** Plays the move from its first frame. */
  play: () => void;
  /** Shows one moment of it, in seconds. */
  seek: (seconds: number) => void;
};

export type AnuimePowerProps<Words extends AnuimeWords = AnuimeWords> = Omit<
  HTMLAttributes<HTMLDivElement>,
  "children"
> & {
  /** The words drawn on the stage, for your own app. */
  words?: Partial<Words>;
  /** App speed lands within a second. Show speed is the full move. Slow is a quarter of that. */
  speed?: AnuimePowerSpeed;
  /** Plays once, without sound, when it first comes into view. */
  autoPlay?: boolean;
  /** Turns the sound on. Inside an `AnuimeSoundContext` the page's own switch decides. */
  sound?: boolean;
  /** Shows the name, the play button and the drag bar. */
  controls?: boolean;
  /** Your own controls, beside the play button. */
  tools?: ReactNode;
  /** Still shows the finished frame. Calm leaves out the flash and the shake. */
  motion?: AnuimeMotionLevel;
  /** Day or night colours. Follows the page unless you choose. */
  hour?: AnuimeHour;
  /** Where the pictures come from. Copy them into your project and point here to serve your own. */
  art?: string;
  /** Called when the move has finished. */
  onDone?: () => void;
  /** Play it from your own code. */
  handle?: Ref<AnuimePowerHandle>;
};

/** The stage every power plays on. */
export function AnuimePower<Words extends AnuimeWords>({
  move,
  words,
  speed = "app",
  autoPlay = true,
  sound,
  controls = true,
  tools,
  motion = "expressive",
  hour = "auto",
  art = "https://anuime.com/characters",
  onDone,
  handle,
  className = "",
  ...props
}: AnuimePowerProps<Words> & { move: AnuimeMove<Words> }) {
  const id = useId();
  const drag = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState("");
  const { sing, hush } = useAnuimeSound(sound);
  const rate = speed === "app" ? move.pace : speed === "show" ? 1 : 0.25;
  const said = JSON.stringify(words ?? {});
  const draw = useCallback(
    (pen: AnuimePen, t: number, w: number, h: number) =>
      move.draw(pen, t, w, h, { ...move.words, ...(JSON.parse(said) as Partial<Words>) }),
    [move, said],
  );
  const stage = useAnuimeStage({
    character: move.character,
    seconds: move.seconds,
    pictures: move.pictures,
    draw,
    art,
    hour,
    motion,
    autoPlay,
    rate,
    onTime: (t) => {
      if (drag.current) drag.current.value = String(t);
    },
  });

  const play = () => {
    const heard = sing(move.score, rate);
    setStatus(heard ? `♪ ${move.caption}` : "");
    stage.play(rate, onDone);
  };
  const seek = (seconds: number) => {
    hush();
    stage.seek(seconds);
  };
  useImperativeHandle(handle, () => ({ play, seek }));

  return (
    <>
      <AnuimeStyle name="power" css={css} />
      <div
        {...props}
        {...anuimePart(createAnuimeRecipe(move.character))}
        data-wide={move.wide || undefined}
        className={`anuime-part anuime-panel anuime-power ${className}`}
      >
        <button
          type="button"
          className="anuime-power__stage"
          aria-label={`Play ${move.name}`}
          aria-describedby={`${id}-ending`}
          onClick={play}
        >
          <canvas ref={stage.canvas} aria-hidden="true" />
        </button>
        <p id={`${id}-ending`} className="anuime-power__unseen">
          {move.ending}
        </p>
        {controls ? (
          <div className="anuime-power__foot">
            <div>
              <h3 className="anuime-power__name">{move.name}</h3>
              <p className="anuime-power__job">{move.job}</p>
            </div>
            <div className="anuime-power__buttons">
              {tools}
              <button type="button" className="anuime-power__play" onClick={play}>
                <AnuimePlayIcon again={stage.playing} />
                {stage.playing ? "Again" : "Play"}
                <span className="anuime-power__unseen"> {move.name}</span>
              </button>
            </div>
            <input
              ref={drag}
              type="range"
              className="anuime-power__drag"
              min={0}
              max={move.seconds}
              step={0.01}
              defaultValue={0}
              aria-label={`Drag through ${move.name}`}
              onChange={(event) => seek(Number(event.target.value))}
            />
            <p className="anuime-power__caption" aria-live="polite">
              {status}
            </p>
          </div>
        ) : null}
      </div>
    </>
  );
}
