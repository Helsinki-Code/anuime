import type { AnuimeCharacter } from "@/lib/anuime-recipe";

/**
 * The drawing kit behind the powers. A move is a picture that is a function of time: hand it a
 * moment and it draws that moment, so it can be played, slowed down or dragged through by hand.
 * Every stage is 400 units tall, whatever its size on the page.
 */

/** How tall every stage is, in drawing units. */
export const anuimeStageHeight = 400;

/** Sideways over down, for Kira's 17 degree line. */
export const anuimeLean = 0.3057;

type Points = readonly (readonly number[])[];
type Paint = string | CanvasGradient;

export const clamp = (value: number, low = 0, high = 1) => Math.max(low, Math.min(high, value));
/** How far `t` has travelled from `start` to `end`, from 0 to 1. */
export const span = (t: number, start: number, end: number) => clamp((t - start) / (end - start));
export const mix = (from: number, to: number, k: number) => from + (to - from) * k;
export const easeOut = (k: number) => 1 - Math.pow(1 - k, 3);
export const easeIn = (k: number) => k * k * k;
export const easeInOut = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
/** Goes a little too far, then settles. */
export const overshoot = (k: number) => 1 + 2.7 * Math.pow(k - 1, 3) + 1.7 * Math.pow(k - 1, 2);
/** Rises to 1 in the middle and comes back down. */
export const hump = (k: number) => Math.sin(Math.PI * k);
/** The same "random" number every time for the same index, so a frame can be drawn again. */
export const random = (index: number) => {
  const x = Math.sin(index * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
/** A #rrggbb colour with some of it let through. */
export const thin = (hex: string, alpha: number) =>
  `rgba(${parseInt(hex.slice(1, 3), 16)},${parseInt(hex.slice(3, 5), 16)},${parseInt(hex.slice(5, 7), 16)},${alpha})`;

/** The fixed paints that the moves draw with. A canvas can't read a CSS token, so they live here. */
export const anuimeInks = {
  white: "#ffffff",
  lattice: "#5ad1e6",
  violet: "#8b5cf6",
  steel: "#dbe8ef",
  lamp: "#ffd08a",
  pink: "#f2afc5",
  candle: "#ffe9b8",
  ember: "#ffb27f",
  orange: "#ff7a33",
  soot: "#231005",
  night: "#0b0b14",
  void: "#05050c",
  glint: "#fff8",
  cream: "#fff4e9",
  blush: "#ffd9e6",
  petal: "#ffd3e2",
  flame: "#ff6a1f",
  furnace: "#ff5a1a",
  bow: "#f9c3d4",
  rose: "#f7cddb",
  cold: "#f4f8fa",
  gold: "#f3d9a4",
  ribbon: "#eea9c1",
  paper: "#ececf2",
  alarm: "#d8345c",
  lavender: "#c7b8ea",
  iron: "#c3d3de",
  chalk: "#bfeaf5",
  ash: "#b8b2cc",
  static: "#8f8f9c",
  dust: "#8a6f74",
  rust: "#8a3206",
  dusk: "#77708a",
  plum: "#5b4a6e",
  slate: "#5a5470",
  stone: "#4b4660",
  wine: "#2a1a38",
  graphite: "#23232c",
  blood: "#1a0508",
  midnight: "#120c26",
  indigo: "#100e24",
  blueprint: "#0f4270",
} as const;

export type AnuimePowerColors = {
  bg: string;
  bg2: string;
  panel: string;
  panel2: string;
  ink: string;
  mute: string;
  accent: string;
  /** Text on the accent. */
  on: string;
  /** Something wrong. */
  no: string;
  silver: string;
  gold: string;
  blue: string;
  hot: string;
  steel: string;
};

const colors: Record<AnuimeCharacter, Record<"night" | "day", AnuimePowerColors>> = {
  kira: {
    night: {
      bg: "#0b0b14",
      bg2: "#181826",
      panel: "#1d1d2a",
      panel2: "#34344a",
      ink: "#ececf2",
      mute: "#a5a4b5",
      accent: "#8b5cf6",
      on: "#ffffff",
      no: "#ff6b7d",
      silver: "#c9cbd6",
      gold: "#c9cbd6",
      blue: "#8b5cf6",
      hot: "#ff6b7d",
      steel: "#c9cbd6",
    },
    day: {
      bg: "#dfe4ef",
      bg2: "#f6f8fc",
      panel: "#ffffff",
      panel2: "#ccd1e0",
      ink: "#100e24",
      mute: "#55546a",
      accent: "#6d3fe0",
      on: "#ffffff",
      no: "#c22b45",
      silver: "#8a8d9e",
      gold: "#8a8d9e",
      blue: "#6d3fe0",
      hot: "#c22b45",
      steel: "#8a8d9e",
    },
  },
  mochi: {
    night: {
      bg: "#1c1b3f",
      bg2: "#34306f",
      panel: "#443f82",
      panel2: "#6660a8",
      ink: "#fff4e9",
      mute: "#d3c8ea",
      accent: "#f2afc5",
      on: "#4a2a44",
      no: "#ff9db4",
      silver: "#d3c8ea",
      gold: "#ecd3a1",
      blue: "#b7a4e6",
      hot: "#ff9db4",
      steel: "#d3c8ea",
    },
    day: {
      bg: "#ffe9e2",
      bg2: "#fff8f0",
      panel: "#fffdfa",
      panel2: "#f8d3de",
      ink: "#4a2a44",
      mute: "#6d4c66",
      accent: "#ee97b4",
      on: "#4a2a44",
      no: "#b23457",
      silver: "#cbb6ce",
      gold: "#c99f55",
      blue: "#8f86d6",
      hot: "#b23457",
      steel: "#cbb6ce",
    },
  },
  atlas: {
    night: {
      bg: "#12181f",
      bg2: "#1f2935",
      panel: "#2a3643",
      panel2: "#43525f",
      ink: "#e6eef3",
      mute: "#a8bac8",
      accent: "#5ad1e6",
      on: "#0e1b24",
      no: "#ff8a5c",
      silver: "#dbe8ef",
      gold: "#ffd08a",
      blue: "#215db5",
      hot: "#ff7a33",
      steel: "#9ebacd",
    },
    day: {
      bg: "#a5b8c4",
      bg2: "#c6d4dc",
      panel: "#eef3f6",
      panel2: "#94aab8",
      ink: "#17202b",
      mute: "#40515f",
      accent: "#0d7c93",
      on: "#ffffff",
      no: "#a63e08",
      silver: "#dbe8ef",
      gold: "#ffd08a",
      blue: "#215db5",
      hot: "#ff7a33",
      steel: "#55758b",
    },
  },
};

export function anuimePowerColors(character: AnuimeCharacter, night: boolean) {
  return colors[character][night ? "night" : "day"];
}

/** The pictures the moves are drawn with, and where each sits under `/characters`. */
export const anuimePictures = {
  hikari: "cast/hikari.webp",
  saya: "cast/saya.webp",
  luminelle: "cast/lumi.webp",
  gridforge: "cast/forge.webp",
  fist: "cast/fist.webp",
  kira1: "cast/kira1.webp",
  kira2: "cast/kira2.webp",
  mochi1: "cast/mochi1.webp",
  mochi2: "cast/mochi2.webp",
  atlas1: "cast/atlas1.webp",
  atlas2: "cast/atlas2.webp",
  rivet: "cast/rivet.webp",
  "rivet-ok": "cast/rivet-ok.webp",
  "rivet-warn": "cast/rivet-warn.webp",
  grin: "cast/grin.webp",
  "kira-night": "scenes/kira-night.webp",
  "mochi-night": "scenes/mochi-night.webp",
  "mochi-day": "scenes/mochi-day.webp",
} as const;

export type AnuimePictureName = keyof typeof anuimePictures;
export type AnuimePictures = Partial<Record<AnuimePictureName, HTMLImageElement>>;

const fonts = {
  kira: '"Inter Variable","Inter",system-ui,sans-serif',
  mochi: '"Zen Maru Gothic","Nunito",system-ui,sans-serif',
  atlas: '"Barlow","Segoe UI",sans-serif',
  /** Atlas's tall face, for headings. */
  tall: '"Barlow Condensed","Barlow",sans-serif',
};

/** The faces and weights a character writes with, in the form `document.fonts.load` takes. */
export const anuimePowerFonts: Record<AnuimeCharacter, string[]> = {
  kira: [500, 600, 700].map((weight) => `${weight} 20px ${fonts.kira}`),
  mochi: [500, 700, 900].map((weight) => `${weight} 20px ${fonts.mochi}`),
  atlas: [`600 20px ${fonts.atlas}`, `700 20px ${fonts.tall}`],
};

const pearls = [
  ["#fbd3df", "#ee9dba", "#c98ac4"],
  ["#e3dafa", "#b7a4e6", "#8f86d6"],
  ["#fff3df", "#ecd2a6", "#cf9f84"],
];

let grain: HTMLCanvasElement | null = null;
/** A small sheet of static, drawn once and reused for every frame. */
function staticSheet() {
  if (grain) return grain;
  const sheet = document.createElement("canvas");
  sheet.width = 300;
  sheet.height = 200;
  const ink = sheet.getContext("2d");
  if (ink) {
    const pixels = ink.createImageData(300, 200);
    for (let i = 0; i < 60000; i++) {
      const value = random(i * 1.7) * 200 + 30;
      pixels.data.set([value, value, value + 12, random(i * 3.1) > 0.35 ? 255 : 60], i * 4);
    }
    ink.putImageData(pixels, 0, 0);
  }
  grain = sheet;
  return sheet;
}

const silhouettes = new WeakMap<HTMLImageElement, Map<string, HTMLCanvasElement>>();
/** A picture filled with one flat colour, for an afterimage. */
function silhouette(picture: HTMLImageElement, tint: string) {
  const made = silhouettes.get(picture) ?? new Map<string, HTMLCanvasElement>();
  silhouettes.set(picture, made);
  const ready = made.get(tint);
  if (ready) return ready;
  const sheet = document.createElement("canvas");
  sheet.width = picture.naturalWidth;
  sheet.height = picture.naturalHeight;
  const ink = sheet.getContext("2d");
  if (ink) {
    ink.drawImage(picture, 0, 0);
    ink.globalCompositeOperation = "source-in";
    ink.fillStyle = tint;
    ink.fillRect(0, 0, sheet.width, sheet.height);
  }
  made.set(tint, sheet);
  return sheet;
}

export type AnuimeSpriteOptions = {
  /** Turn, in radians. */
  r?: number;
  /** Opacity. */
  a?: number;
  /** Which point of the picture sits on the given place, from 0 to 1. */
  ax?: number;
  ay?: number;
  tint?: string;
  /** -1 flips it to face the other way. */
  sx?: number;
};
type PoseOptions = AnuimeSpriteOptions & { k?: number };

export type AnuimePenOptions = {
  character: AnuimeCharacter;
  night: boolean;
  pictures: AnuimePictures;
  /** Canvas pixels to one drawing unit. */
  scale?: number;
  /** Leaves out the white flash and the camera shake. */
  calm?: boolean;
};

export type AnuimePen = ReturnType<typeof createAnuimePen>;

/** Everything a move draws with, tied to one canvas, one character and one hour of the day. */
export function createAnuimePen(
  ctx: CanvasRenderingContext2D,
  { character, night, pictures, scale = 1, calm = false }: AnuimePenOptions,
) {
  const color = anuimePowerColors(character, night);

  const keep = (draw: () => void) => {
    ctx.save();
    draw();
    ctx.restore();
  };
  const fade = (alpha: number, draw: () => void) => {
    if (alpha <= 0.002) return;
    ctx.save();
    ctx.globalAlpha *= Math.min(1, alpha);
    draw();
    ctx.restore();
  };
  const place = (x: number, y: number, draw: () => void, turn = 0, scaleX = 1, scaleY = scaleX) => {
    ctx.save();
    ctx.translate(x, y);
    if (turn) ctx.rotate(turn);
    if (scaleX !== 1 || scaleY !== 1) ctx.scale(scaleX, scaleY);
    draw();
    ctx.restore();
  };
  const finish = (fill?: Paint | null, stroke?: Paint | null, width = 2) => {
    if (fill) {
      ctx.fillStyle = fill;
      ctx.fill();
    }
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = width;
      ctx.stroke();
    }
  };
  const box = (
    x: number,
    y: number,
    w: number,
    h: number,
    radius: number,
    fill?: Paint | null,
    stroke?: Paint | null,
    width = 2,
  ) => {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, Math.max(0, Math.min(radius, w / 2, h / 2)));
    finish(fill, stroke, width);
  };
  /** Atlas's plate: a box with one clipped corner. */
  const plate = (
    x: number,
    y: number,
    w: number,
    h: number,
    notch: number,
    fill?: Paint | null,
    stroke?: Paint | null,
    width = 2,
  ) => {
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + w - notch, y);
    ctx.lineTo(x + w, y + notch);
    ctx.lineTo(x + w, y + h);
    ctx.lineTo(x, y + h);
    ctx.closePath();
    finish(fill, stroke, width);
  };
  const dot = (x: number, y: number, radius: number, fill: Paint) => {
    ctx.beginPath();
    ctx.arc(x, y, Math.max(0, radius), 0, 7);
    ctx.fillStyle = fill;
    ctx.fill();
  };
  const line = (points: Points, stroke: Paint, width = 2, dash: number[] = []) => {
    ctx.beginPath();
    points.forEach(([x, y], index) => (index ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
    ctx.strokeStyle = stroke;
    ctx.lineWidth = width;
    ctx.setLineDash(dash);
    ctx.stroke();
    ctx.setLineDash([]);
  };
  const text = (
    words: string,
    x: number,
    y: number,
    size: number,
    fill: Paint,
    {
      weight = 600,
      align = "left",
      face = character,
    }: { weight?: number; align?: CanvasTextAlign; face?: keyof typeof fonts } = {},
  ) => {
    ctx.font = `${weight} ${size}px ${fonts[face]}`;
    ctx.textAlign = align;
    ctx.textBaseline = "middle";
    ctx.fillStyle = fill;
    ctx.fillText(words, x, y);
  };
  const glow = (shade: string, blur: number, draw: () => void) => {
    ctx.save();
    ctx.shadowColor = shade;
    ctx.shadowBlur = blur * scale;
    draw();
    ctx.restore();
  };
  /** The ground: a pool of lighter colour at a point. */
  const wash = (w: number, h: number, x = w / 2, y = h / 2) => {
    const pool = ctx.createRadialGradient(x, y, 10, x, y, Math.max(w, h) * 0.75);
    pool.addColorStop(0, color.bg2);
    pool.addColorStop(1, color.bg);
    ctx.fillStyle = pool;
    ctx.fillRect(-60, -60, w + 120, h + 120);
  };
  const veil = (w: number, h: number, alpha: number, shade = "#000000") =>
    fade(alpha, () => {
      ctx.fillStyle = shade;
      ctx.fillRect(-60, -60, w + 120, h + 120);
    });
  /** One white flash. Calm motion leaves it out. */
  const flash = (w: number, h: number, alpha: number) => {
    if (!calm) veil(w, h, alpha, "#ffffff");
  };
  const shake = (t: number, amount: number) => {
    if (calm) return;
    const frame = Math.floor(t * 40);
    ctx.translate((random(frame) - 0.5) * amount, (random(frame + 50) - 0.5) * amount);
  };
  /** Draws a picture `h` units tall, with the point (`ax`, `ay`) of it on `x`, `y`. */
  const sprite = (
    name: AnuimePictureName,
    x: number,
    y: number,
    h: number,
    { r = 0, a = 1, ax = 0.5, ay = 0.5, tint, sx = 1 }: AnuimeSpriteOptions = {},
  ) => {
    const picture = pictures[name];
    if (!picture || a <= 0) return;
    const w = (h * picture.naturalWidth) / picture.naturalHeight;
    fade(a, () =>
      place(
        x,
        y,
        () => ctx.drawImage(tint ? silhouette(picture, tint) : picture, -w * ax, -h * ay, w, h),
        r,
        sx,
        1,
      ),
    );
  };
  /** Fills a box with a picture, showing the part of it nearest (`atX`, `atY`). */
  const cover = (
    name: AnuimePictureName,
    x: number,
    y: number,
    w: number,
    h: number,
    atX = 0.5,
    atY = 0.5,
    zoom = 1,
  ) => {
    const picture = pictures[name];
    if (!picture) return;
    const { naturalWidth, naturalHeight } = picture;
    const k = Math.max(w / naturalWidth, h / naturalHeight) * zoom;
    ctx.drawImage(
      picture,
      (naturalWidth - w / k) * atX,
      (naturalHeight - h / k) * atY,
      w / k,
      h / k,
      x,
      y,
      w,
      h,
    );
  };
  /** One stroke of light, thick in the middle and gone at the ends. */
  const slash = (
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    width: number,
    alpha: number,
    shade: string,
    bend = 0,
  ) => {
    if (alpha <= 0) return;
    const length = Math.hypot(x1 - x0, y1 - y0) || 1;
    const nx = -(y1 - y0) / length;
    const ny = (x1 - x0) / length;
    const middleX = (x0 + x1) / 2 + nx * bend;
    const middleY = (y0 + y1) / 2 + ny * bend;
    const stroke = (k: number) => {
      ctx.beginPath();
      ctx.moveTo(x0, y0);
      ctx.quadraticCurveTo(middleX + nx * width * k, middleY + ny * width * k, x1, y1);
      ctx.quadraticCurveTo(middleX - nx * width * k, middleY - ny * width * k, x0, y0);
    };
    fade(alpha, () => {
      glow(shade, 26, () => {
        stroke(1);
        ctx.fillStyle = shade;
        ctx.fill();
      });
      stroke(0.55);
      ctx.fillStyle = "#ffffff";
      ctx.fill();
    });
  };
  /** Draws something once, then again on the other side of a 17 degree line. */
  const split = (
    w: number,
    h: number,
    x: number,
    gap: number,
    slide: number,
    draw: () => void,
    alpha = 1,
  ) => {
    if (gap < 0.01 && slide < 0.01) return fade(alpha, draw);
    const edge = 90;
    const top = x + (h / 2 + edge) * anuimeLean;
    const bottom = x - (h / 2 + edge) * anuimeLean;
    const length = Math.hypot(anuimeLean, 1);
    for (const side of [-1, 1]) {
      const far = side < 0 ? -edge * 3 : w + edge * 3;
      fade(alpha, () => {
        ctx.translate(side * gap - (anuimeLean / length) * slide * side, (slide * side) / length);
        ctx.beginPath();
        ctx.moveTo(top, -edge);
        ctx.lineTo(far, -edge);
        ctx.lineTo(far, h + edge);
        ctx.lineTo(bottom, h + edge);
        ctx.closePath();
        ctx.clip();
        draw();
      });
    }
  };
  /** `age` is the seconds since the sparks flew. */
  const sparks = (
    x: number,
    y: number,
    age: number,
    count: number,
    speed: number,
    shade: string,
    {
      seed = 0,
      from = 0,
      to = 6.283,
      life = 0.7,
      width = 3,
      gravity = 500,
    }: {
      seed?: number;
      from?: number;
      to?: number;
      life?: number;
      width?: number;
      gravity?: number;
    } = {},
  ) => {
    if (age <= 0 || age > life) return;
    for (let i = 0; i < count; i++) {
      const angle = mix(from, to, random(i + seed));
      const velocity = speed * (0.35 + random(i + seed + 31) * 0.9);
      const at = (t: number) => [
        x + Math.cos(angle) * velocity * t,
        y + Math.sin(angle) * velocity * t + gravity * t * t * 0.5,
      ];
      fade(1 - age / life, () => line([at(Math.max(0, age - 0.035)), at(age)], shade, width));
    }
  };
  const ring = (
    x: number,
    y: number,
    radius: number,
    alpha: number,
    shade: string,
    width = 3,
    squash = 1,
  ) =>
    fade(alpha, () => {
      ctx.beginPath();
      ctx.ellipse(x, y, radius, radius * squash, 0, 0, 7);
      ctx.strokeStyle = shade;
      ctx.lineWidth = width;
      ctx.stroke();
    });
  const noise = (
    x: number,
    y: number,
    w: number,
    h: number,
    t: number,
    alpha = 1,
    grainSize = 5,
  ) => {
    const frame = Math.floor(t * 18);
    const across = Math.min(299, w / grainSize);
    const down = Math.min(199, h / grainSize);
    fade(alpha, () => {
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(
        staticSheet(),
        random(frame) * (300 - across),
        random(frame + 7) * (200 - down),
        across,
        down,
        x,
        y,
        w,
        h,
      );
    });
  };
  const pearl = (x: number, y: number, radius: number, kind = 0, alpha = 1) => {
    if (radius <= 0.3) return;
    fade(alpha, () => {
      const [light, body, deep] = pearls[kind % 3];
      const shine = ctx.createRadialGradient(
        x - radius * 0.25,
        y - radius * 0.35,
        radius * 0.05,
        x,
        y,
        radius,
      );
      shine.addColorStop(0, "#ffffff");
      shine.addColorStop(0.4, light);
      shine.addColorStop(0.8, body);
      shine.addColorStop(1, deep);
      glow(thin(body, 0.8), radius * 0.7, () => dot(x, y, radius, shine));
      dot(x - radius * 0.34, y - radius * 0.42, radius * 0.17, "#ffffff");
    });
  };
  /** A flower opening. `k` runs from closed to open. */
  const bloom = (x: number, y: number, size: number, k: number) => {
    const open = overshoot(clamp(k));
    place(
      x,
      y,
      () => {
        [-68, 68, -36, 36, 0].forEach((degrees, index) => {
          ctx.save();
          ctx.rotate((degrees * open * Math.PI) / 180);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.bezierCurveTo(-13, -9, -13, -26, 0, -37);
          ctx.bezierCurveTo(13, -26, 13, -9, 0, 0);
          finish(index > 3 ? "#fff4f4" : index > 1 ? "#fde6ec" : "#fbd3df", "#c9668f", 1.4);
          ctx.restore();
        });
        dot(0, -6, 5, "#f3d9a4");
      },
      0,
      (size / 40) * clamp(k * 1.4),
    );
  };
  const petals = (x: number, y: number, k: number, count: number, seed = 0) => {
    if (k <= 0 || k >= 1) return;
    for (let i = 0; i < count; i++) {
      const angle = random(i + seed) * 6.283;
      const reach = easeOut(k) * (60 + random(i + seed + 9) * 130);
      fade(clamp(2 - k * 2), () =>
        place(
          x + Math.cos(angle) * reach,
          y + Math.sin(angle) * reach * 0.7 + k * k * 70,
          () => {
            ctx.beginPath();
            ctx.ellipse(0, 0, 8, 4.5, 0, 0, 7);
            ctx.fillStyle = i % 2 ? "#f2afc5" : "#fde6ec";
            ctx.fill();
          },
          angle + k * 5,
        ),
      );
    }
  };
  const twinkle = (x: number, y: number, radius: number, alpha: number) =>
    fade(alpha, () => {
      ctx.beginPath();
      for (let i = 0; i < 8; i++) {
        const angle = (i * Math.PI) / 4;
        const reach = i % 2 ? radius * 0.22 : radius;
        ctx.lineTo(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach);
      }
      ctx.fillStyle = "#fff6d8";
      ctx.fill();
    });
  const bolt = (x: number, y: number, radius: number, turn = 0, shade: string = color.steel) =>
    place(
      x,
      y,
      () => {
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
          ctx.lineTo(Math.cos((i * Math.PI) / 3) * radius, Math.sin((i * Math.PI) / 3) * radius);
        }
        ctx.closePath();
        ctx.fillStyle = shade;
        ctx.fill();
        const arm = radius * 0.45;
        line(
          [
            [-arm, 0],
            [arm, 0],
          ],
          color.bg,
          radius * 0.26,
        );
        line(
          [
            [0, -arm],
            [0, arm],
          ],
          color.bg,
          radius * 0.26,
        );
      },
      turn,
    );
  const grid = (
    x: number,
    y: number,
    w: number,
    h: number,
    step: number,
    shade: string,
    alpha: number,
  ) =>
    fade(alpha, () => {
      for (let i = 0; i <= w / step; i++) {
        line(
          [
            [x + i * step, y],
            [x + i * step, y + h],
          ],
          shade,
          1,
        );
      }
      for (let j = 0; j <= h / step; j++) {
        line(
          [
            [x, y + j * step],
            [x + w, y + j * step],
          ],
          shade,
          1,
        );
      }
    });
  /** Speed lines. */
  const rush = (w: number, h: number, alpha: number, shade: string, seed = 0, count = 26) =>
    fade(alpha, () => {
      for (let i = 0; i < count; i++) {
        const y = random(i + seed) * h;
        const x = random(i + seed + 40) * w;
        line(
          [
            [x - 160 - random(i) * 200, y],
            [x + 60, y],
          ],
          shade,
          1 + random(i + 3) * 3.5,
        );
      }
    });
  // The poses are scaled from Kira's crouch, so all three stand in the same world.
  const pose =
    (
      sizes: [number, number],
      feet: [number, number],
      names: [AnuimePictureName, AnuimePictureName],
    ) =>
    (which: 1 | 2, x: number, y: number, { k = 1, ...options }: PoseOptions = {}) =>
      sprite(names[which - 1], x, y, sizes[which - 1] * k, {
        ax: feet[which - 1],
        ay: 1,
        ...options,
      });

  return {
    ctx,
    night,
    color,
    pictures,
    keep,
    fade,
    place,
    box,
    plate,
    dot,
    line,
    text,
    glow,
    wash,
    veil,
    flash,
    shake,
    sprite,
    cover,
    slash,
    split,
    sparks,
    ring,
    noise,
    pearl,
    bloom,
    petals,
    twinkle,
    bolt,
    grid,
    rush,
    kira: pose([236, 278], [0.55, 0.4], ["kira1", "kira2"]),
    mochi: pose([262, 235.8], [0.45, 0.45], ["mochi1", "mochi2"]),
    atlas: pose([330, 251.5], [0.6, 0.42], ["atlas1", "atlas2"]),
  };
}
