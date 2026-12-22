"use client";

import { useEffect, useId, useState, type ChangeEvent, type CSSProperties } from "react";

import { AnuimeSpecialStyle, anuimeOwn } from "@/lib/anuime-special-parts";

export type AnuimePearlPalettePicture = { src: string; alt: string };

export type AnuimePearlPaletteProps = {
  /** Pictures to start with. They must come from your own site, or a host that allows reading. */
  pictures: AnuimePearlPalettePicture[];
  /** The five colours as hex codes, lightest first. */
  onColorsChange?: (colors: string[]) => void;
  /** Lets people use a picture of their own. It never leaves the browser. */
  upload?: boolean;
  className?: string;
};

const css = `
.anuime-pearl-palette{display:grid;min-width:0;width:100%;max-width:640px;grid-template-columns:repeat(auto-fit,minmax(min(100%,250px),1fr));gap:20px 24px;color:var(--foreground)}
.anuime-pearl-palette__picture{display:block;width:100%;aspect-ratio:4/3;border-radius:28px;object-fit:cover}
.anuime-pearl-palette__choices{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:12px}
.anuime-pearl-palette__choice{width:54px;height:46px;overflow:hidden;border:0;border-radius:16px;padding:0;cursor:pointer}
.anuime-pearl-palette__choice>img{width:100%;height:100%;object-fit:cover}
.anuime-pearl-palette__choice[aria-pressed="true"]{box-shadow:0 0 0 4px var(--ring)}
.anuime-pearl-palette__own{position:relative;display:inline-flex;min-height:46px;align-items:center;border-radius:99px;padding:0 18px;background:var(--part-face);box-shadow:var(--part-soft);font-size:15px;font-weight:700}
.anuime-pearl-palette__own:focus-within{outline:2px solid var(--ring);outline-offset:3px}
.anuime-pearl-palette__own>input{position:absolute;inset:0;width:100%;opacity:0;cursor:pointer}
.anuime-pearl-palette__out{display:grid;align-content:center;gap:14px}
.anuime-pearl-palette__pearls{display:flex;min-height:58px}
.anuime-pearl-palette__pearl{width:58px;aspect-ratio:1;margin-right:-7px;border:0;border-radius:50%;background:radial-gradient(circle at 32% 26%,white 0 8%,transparent 26%),radial-gradient(circle at 50% 50%,var(--tone),var(--tone));box-shadow:0 5px 12px color-mix(in oklab,black 20%,transparent);cursor:pointer;transition:transform .7s var(--part-settle) var(--wait),opacity .3s ease-out var(--wait);@starting-style{opacity:0;transform:translateX(-190px) rotate(-1turn)}}
.anuime-pearl-palette__pearl:hover{transform:translateY(-6px);transition:transform .3s var(--part-ease)}
.anuime-pearl-palette__page{display:grid;justify-items:start;gap:4px;border-radius:28px;padding:24px;transition:background .4s ease-out,color .4s ease-out}
.anuime-pearl-palette__page>b{font-size:23px;font-weight:900;line-height:1.2}
.anuime-pearl-palette__page>p{margin:0}
.anuime-pearl-palette__page>span{margin-top:12px;border-radius:99px;padding:10px 20px;font-weight:700}
`;

type Colour = [red: number, green: number, blue: number];

const code = (colour: Colour) =>
  `#${colour.map((part) => Math.round(part).toString(16).padStart(2, "0")).join("")}`;
const light = (colour: Colour) => {
  const [r, g, b] = colour.map((part) => {
    const share = part / 255;
    return share <= 0.03928 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4;
  }) as Colour;
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
const contrast = (a: Colour, b: Colour) => {
  const [x, y] = [light(a), light(b)];
  return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05);
};
const vivid = (colour: Colour) =>
  (Math.max(...colour) - Math.min(...colour)) / (Math.max(...colour) || 1);
const apart = (a: Colour, b: Colour) =>
  (a[0] - b[0]) ** 2 + (a[1] - b[1]) ** 2 + (a[2] - b[2]) ** 2;

/** The five colours that cover a picture best, lightest first. */
function fivePearls(image: HTMLImageElement): Colour[] {
  const size = 44;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) return [];
  context.drawImage(image, 0, 0, size, size);
  const { data } = context.getImageData(0, 0, size, size);
  const dots: Colour[] = [];
  for (let at = 0; at < data.length; at += 4) {
    dots.push([data[at] ?? 0, data[at + 1] ?? 0, data[at + 2] ?? 0]);
  }
  const first = dots[0];
  if (!first) return [];
  const pearls: Colour[] = [first];
  while (pearls.length < 5) {
    let far: Colour = first;
    let best = -1;
    for (const dot of dots) {
      const near = Math.min(...pearls.map((pearl) => apart(dot, pearl)));
      if (near > best) {
        best = near;
        far = dot;
      }
    }
    pearls.push(far);
  }
  for (let round = 0; round < 9; round += 1) {
    const sums = pearls.map(() => ({ r: 0, g: 0, b: 0, count: 0 }));
    for (const dot of dots) {
      let closest = 0;
      pearls.forEach((pearl, index) => {
        if (apart(dot, pearl) < apart(dot, pearls[closest] ?? pearl)) closest = index;
      });
      const sum = sums[closest];
      if (!sum) continue;
      sum.r += dot[0];
      sum.g += dot[1];
      sum.b += dot[2];
      sum.count += 1;
    }
    sums.forEach(({ r, g, b, count }, index) => {
      if (count > 0) pearls[index] = [r / count, g / count, b / count];
    });
  }
  return pearls.toSorted((a, b) => light(b) - light(a));
}

/** Mochi's palette. Drop in a picture, and its five colours roll out as pearls. */
export function AnuimePearlPalette({
  pictures,
  onColorsChange,
  upload = true,
  className = "",
}: AnuimePearlPaletteProps) {
  const id = useId();
  const [picture, setPicture] = useState<AnuimePearlPalettePicture | undefined>(pictures[0]);
  const [pearls, setPearls] = useState<Colour[]>([]);
  const [said, setSaid] = useState("Press a pearl to copy its colour.");
  const source = picture?.src;

  useEffect(() => {
    if (!source) return undefined;
    let live = true;
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => {
      if (!live) return;
      try {
        const found = fivePearls(image);
        setPearls(found);
        onColorsChange?.(found.map(code));
      } catch {
        setSaid("I can't read the colours in that one.");
      }
    };
    image.onerror = () => {
      if (live) setSaid("That picture didn't load.");
    };
    image.src = source;
    return () => {
      live = false;
    };
    // Only a new picture should pour new pearls.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [source]);

  const choose = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setPicture({ src: reader.result, alt: `Your picture, ${file.name}` });
      }
    };
    reader.readAsDataURL(file);
  };
  const copy = async (colour: string) => {
    try {
      await navigator.clipboard.writeText(colour);
      setSaid(`${colour} copied!`);
    } catch {
      setSaid(`It's ${colour}.`);
    }
  };

  const white: Colour = [255, 255, 255];
  const [lightest = white] = pearls;
  const darkest = pearls.at(-1) ?? [40, 30, 40];
  const paper = lightest.map((part) => part + (255 - part) * 0.45) as Colour;
  const ink = darkest.map((part) => part * 0.6) as Colour;
  const loud = [...pearls].slice(1).toSorted((a, b) => vivid(b) - vivid(a))[0] ?? ink;
  // The picture's own ink where it reads, then white, then the darkest there is.
  const night: Colour = [20, 14, 20];
  const onLoud =
    [ink, white].find((tone) => contrast(loud, tone) >= 4.5) ??
    (contrast(loud, white) > contrast(loud, night) ? white : night);

  return (
    <>
      <AnuimeSpecialStyle name="pearl-palette" css={css} />
      <div
        {...anuimeOwn("mochi")}
        data-anuime-component="pearl-palette"
        className={`anuime-part anuime-pearl-palette ${className}`}
      >
        <div>
          {picture ? (
            <img src={picture.src} alt={picture.alt} className="anuime-pearl-palette__picture" />
          ) : null}
          <div className="anuime-pearl-palette__choices">
            {pictures.map((choice) => (
              <button
                key={choice.src}
                type="button"
                aria-label={choice.alt}
                aria-pressed={choice.src === source}
                className="anuime-pearl-palette__choice"
                onClick={() => setPicture(choice)}
              >
                <img src={choice.src} alt="" />
              </button>
            ))}
            {upload ? (
              <label htmlFor={id} className="anuime-pearl-palette__own">
                Your picture
                <input id={id} type="file" accept="image/*" onChange={choose} />
              </label>
            ) : null}
          </div>
        </div>
        <div className="anuime-pearl-palette__out">
          <div key={source?.slice(-60)} className="anuime-pearl-palette__pearls">
            {pearls.map((pearl, index) => (
              <button
                // Two pearls can share a colour, so the place is the key.
                key={index}
                type="button"
                aria-label={`Copy ${code(pearl)}`}
                className="anuime-pearl-palette__pearl"
                style={{ "--tone": code(pearl), "--wait": `${index * 0.08}s` } as CSSProperties}
                onClick={() => void copy(code(pearl))}
              />
            ))}
          </div>
          <div
            className="anuime-pearl-palette__page"
            style={{ background: code(paper), color: code(ink) }}
          >
            <b>Saturday, slowly</b>
            <p>Your page, in these colours.</p>
            <span style={{ background: code(loud), color: code(onLoud) }}>Looks nice</span>
          </div>
          <span aria-live="polite" className="anuime-status">
            {said}
          </span>
        </div>
      </div>
    </>
  );
}
