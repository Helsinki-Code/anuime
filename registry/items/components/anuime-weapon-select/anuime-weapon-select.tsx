"use client";

import { useEffect, useId, useRef, useState, type HTMLAttributes, type KeyboardEvent } from "react";

import { anuimePart, AnuimeStyle } from "@/lib/anuime-parts";
import {
  AnuimePower,
  type AnuimeMove,
  type AnuimePowerHandle,
  type AnuimePowerProps,
} from "@/lib/anuime-power";
import {
  anuimePictures,
  clamp,
  easeInOut,
  easeOut,
  hump,
  mix,
  overshoot,
  random,
  span,
} from "@/lib/anuime-power-pen";
import { anuimeTune } from "@/lib/anuime-power-sound";
import { anuimeCharacters, createAnuimeRecipe, type AnuimeCharacter } from "@/lib/anuime-recipe";

/** The three weapons being drawn. */
export const anuimeWeapons: Record<AnuimeCharacter, AnuimeMove> = {
  kira: {
    name: "Hikari",
    character: "kira",
    job: "Kira's photon katana.",
    seconds: 1.5,
    pace: 1.58,
    wide: true,
    pictures: ["hikari", "saya"],
    words: {},
    caption: "A scabbard sliding off, then one clean tone",
    ending: "Hikari is out of her scabbard and lit.",
    draw({ ctx, keep, fade, glow, wash, sprite, sparks }, t, w, h) {
      wash(w, h);
      const W = Math.min(w * 0.86, 760),
        k = easeInOut(span(t, 0.2, 0.75)),
        ig = span(t, 0.86, 0.94),
        x = (w - W) / 2,
        y = h * 0.47,
        H = (W * 99) / 1000,
        lit = 1 - span(t, 1.05, 1.4) * 0.35;
      const bl = x + W * 0.27;
      keep(() => {
        const open = mix(0, W * 0.72, k);
        ctx.beginPath();
        ctx.rect(0, 0, bl + open + 4, h);
        ctx.clip();
        if (ig > 0) {
          fade(lit, () =>
            glow("#8b5cf6", 34, () => {
              ctx.beginPath();
              ctx.moveTo(bl + 10, y - 7);
              ctx.quadraticCurveTo(x + W * 0.65, y - 20, x + W, y - H * 0.42);
              ctx.quadraticCurveTo(x + W * 0.65, y + 24, bl + 10, y + 13);
              ctx.closePath();
              ctx.fillStyle = "#8b5cf6";
              ctx.fill();
            }),
          );
        }
        sprite("hikari", x, y, H, { ax: 0 });
        if (ig > 0)
          fade(0.85 * lit, () => {
            ctx.beginPath();
            ctx.moveTo(bl + 10, y + 1);
            ctx.quadraticCurveTo(x + W * 0.66, y + 1, x + W * 0.99, y - H * 0.4);
            ctx.quadraticCurveTo(x + W * 0.66, y + 13, bl + 10, y + 10);
            ctx.closePath();
            ctx.fillStyle = "#f3ecff";
            ctx.fill();
          });
      });
      const sx = x + W * 0.24 + k * W * 0.84;
      fade(1 - span(t, 0.62, 0.82), () => sprite("saya", sx, y - 1, H * 1.14, { ax: 0 }));
      if (t > 0.86)
        sparks(x + W * 0.8, y, t - 0.86, 26, 300, "#b79bff", { gravity: -60, life: 0.6 });
      fade(hump(span(t, 0.86, 1)), () => {
        ctx.fillStyle = "#ffffff";
        ctx.globalAlpha *= 0.4;
        ctx.fillRect(0, 0, w, h);
      });
    },
    score: (voice) => {
      voice.air(0.2, 0.4, 0.14);
      voice.steel(0.72, 0.06, 2400);
      voice.hikari(0.88, 0.32);
    },
  },
  mochi: {
    name: "Luminelle",
    character: "mochi",
    job: "Mochi's dream staff.",
    seconds: 1.9,
    pace: 2.0,
    wide: true,
    pictures: ["luminelle"],
    words: {},
    caption: "Four notes from a music box, then a glass bell",
    ending: "Luminelle is whole, with seven pearls circling her crescent.",
    draw({ ctx, keep, wash, sprite, pearl, petals, twinkle }, t, w, h) {
      wash(w, h);
      const W = Math.min(w * 0.84, 720),
        x = (w - W) / 2,
        y = h * 0.47,
        H = (W * 228) / 1000,
        k = easeInOut(span(t, 0.08, 0.95)),
        cxx = x + W * 0.895,
        cy = y - H * 0.02;
      keep(() => {
        ctx.beginPath();
        ctx.rect(0, 0, x + W * k + 2, h);
        ctx.clip();
        sprite("luminelle", x, y, H, { ax: 0 });
      });
      if (k < 1 && k > 0) {
        twinkle(x + W * k, y + Math.sin(k * 18) * 16, 24, 1);
        for (let i = 1; i < 7; i++)
          twinkle(
            x + W * Math.max(0, k - i * 0.03),
            y + Math.sin((k - i * 0.03) * 18) * 20,
            14 - i * 1.6,
            0.8,
          );
      }
      for (let i = 0; i < 7; i++) {
        const u = overshoot(span(t, 0.95 + i * 0.07, 1.35 + i * 0.07)),
          a = (i / 7) * 6.28 + t * 1.3;
        pearl(
          mix(x + W * random(i), cxx + Math.cos(a) * H * 0.74, u),
          mix(y + (random(i + 4) - 0.5) * 260, cy + Math.sin(a) * H * 0.5, u),
          (9 + (i % 3) * 3) * clamp(u * 1.2),
          i,
        );
      }
      petals(cxx, cy, span(t, 1.2, 1.9), 12, 7);
    },
    score: (voice) => {
      anuimeTune.forEach((f, i) => voice.chime(0.12 + i * 0.22, f, 0.2));
      voice.bell(1.08, 0.13);
    },
  },
  atlas: {
    name: "Gridforge",
    character: "atlas",
    job: "Atlas's gauntlet and hammer.",
    seconds: 1.7,
    pace: 1.79,
    wide: true,
    pictures: ["gridforge"],
    words: {},
    caption: "Nine plates seat, one strike, a ratchet-click",
    ending: "Gridforge is assembled, from the gauntlet to the hammer.",
    draw({ pictures, ctx, color, keep, fade, wash, shake, sparks, ring, grid }, t, w, h) {
      const hit = 1.12,
        sh = t > hit ? 9 * Math.exp(-(t - hit) * 9) : 0;
      keep(() => {
        shake(t, sh);
        wash(w, h);
        grid(0, 0, w, h, 40, color.accent, 0.09);
        const W = Math.min(w * 0.8, 640),
          H = (W * 288) / 820,
          x = (w - W) / 2,
          y = h * 0.47,
          n = 9,
          im = pictures.gridforge;
        if (im)
          for (let i = 0; i < n; i++) {
            const d = 0.12 + i * 0.085,
              u = span(t, d, d + 0.24),
              e = overshoot(u),
              sw = im.naturalWidth / n;
            if (u <= 0) continue;
            fade(clamp(u * 3), () =>
              ctx.drawImage(
                im,
                i * sw,
                0,
                sw + 1,
                im.naturalHeight,
                x + (i * W) / n,
                y - H / 2 + (i % 2 ? 1 : -1) * (1 - e) * 190,
                W / n + 0.6,
                H,
              ),
            );
          }
        const f = span(t, hit - 0.02, hit + 0.1);
        if (f > 0) {
          fade(hump(f), () => {
            ctx.fillStyle = "#5ad1e6";
            ctx.globalAlpha *= 0.5;
            ctx.fillRect(0, 0, w, h);
          });
          ring(
            x + W * 0.92,
            y,
            20 + easeOut(span(t, hit, hit + 0.5)) * 220,
            1 - span(t, hit, hit + 0.5),
            "#5ad1e6",
            6,
          );
          sparks(x + W * 0.98, y, t - hit, 28, 440, "#ffd08a", {});
        }
      });
    },
    score: (voice) => {
      voice.cascade(0.16, 9, 0.085, 0.15);
      voice.strike(1.12, 0.6);
      voice.ratchet(1.34, 0.28);
    },
  },
};

export type AnuimeWeaponSelectProps = Omit<
  HTMLAttributes<HTMLDivElement>,
  "onChange" | "defaultValue"
> &
  Pick<AnuimePowerProps, "art" | "hour" | "motion" | "sound" | "speed"> & {
    /** Whose weapon is picked. Leave it out and the picker keeps its own. */
    value?: AnuimeCharacter;
    defaultValue?: AnuimeCharacter;
    /** Called with the character, so you can switch the theme. */
    onValueChange?: (character: AnuimeCharacter) => void;
    label?: string;
  };

const css = `
.anuime-weapon-select{width:100%;min-width:0}
.anuime-weapon-select__arms{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:4px;margin-top:4px}
.anuime-weapon-select__arm{display:grid;min-width:0;min-height:84px;grid-template-columns:minmax(0,128px) minmax(0,1fr);align-items:center;gap:0 20px;border:0;border-radius:var(--part-r-row);padding:16px 24px;background:var(--secondary);color:var(--secondary-foreground);font:inherit;text-align:left;cursor:pointer;transition:background-color var(--part-quick),color var(--part-quick)}
.anuime-weapon-select__arm:hover{background:var(--part-hover);color:var(--part-hover-ink)}
.anuime-weapon-select__arm[aria-checked="true"]{background:var(--primary);color:var(--primary-foreground)}
.anuime-weapon-select__arm>img{width:100%;height:44px;grid-row:1/3;object-fit:contain}
.anuime-weapon-select__name{align-self:end;font-size:21px;font-weight:700;line-height:1.2}
.anuime-weapon-select__who{align-self:start;font-size:15px;line-height:1.35}
@media (max-width:900px){
.anuime-weapon-select__arm{grid-template-columns:minmax(0,1fr);align-content:start;gap:4px;padding:12px}
.anuime-weapon-select__arm>img{height:28px;grid-row:auto;object-position:0 50%}
}
@media (max-width:640px){
.anuime-weapon-select__name{font-size:17px;overflow-wrap:anywhere}
.anuime-weapon-select__who{font-size:14px}
}
`;

const small: Record<AnuimeCharacter, string> = {
  kira: anuimePictures.hikari,
  mochi: anuimePictures.luminelle,
  atlas: anuimePictures.gridforge,
};

/** Pick a weapon and it is drawn on the stage. Use the choice to set the page's theme. */
export function AnuimeWeaponSelect({
  value,
  defaultValue = "kira",
  onValueChange,
  label = "Weapon",
  art = "https://anuime.com/characters",
  hour,
  motion,
  sound,
  speed,
  className = "",
  ...props
}: AnuimeWeaponSelectProps) {
  const id = useId();
  const [own, setOwn] = useState(defaultValue);
  const picked = value ?? own;
  const stage = useRef<AnuimePowerHandle>(null);
  const asked = useRef(false);

  // The new weapon is on the stage by now, so it can be drawn.
  useEffect(() => {
    if (!asked.current) return;
    asked.current = false;
    stage.current?.play();
  }, [picked]);

  const pick = (character: AnuimeCharacter) => {
    if (character === picked) {
      stage.current?.play();
      return;
    }
    asked.current = true;
    setOwn(character);
    onValueChange?.(character);
  };
  const step = (event: KeyboardEvent<HTMLDivElement>) => {
    const by = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!by) return;
    event.preventDefault();
    const next = anuimeCharacters[(anuimeCharacters.indexOf(picked) + by + 3) % 3];
    event.currentTarget.querySelector<HTMLButtonElement>(`[data-arm="${next}"]`)?.focus();
    pick(next);
  };

  return (
    <>
      <AnuimeStyle name="weapon-select" css={css} />
      <div
        {...props}
        {...anuimePart(createAnuimeRecipe(picked))}
        className={`anuime-part anuime-weapon-select ${className}`}
      >
        <AnuimePower
          move={anuimeWeapons[picked]}
          handle={stage}
          controls={false}
          art={art}
          hour={hour}
          motion={motion}
          sound={sound}
          speed={speed}
        />
        <div
          role="radiogroup"
          aria-label={label}
          className="anuime-weapon-select__arms"
          onKeyDown={step}
        >
          {anuimeCharacters.map((character) => {
            const weapon = anuimeWeapons[character];
            return (
              <button
                key={character}
                type="button"
                role="radio"
                aria-checked={character === picked}
                aria-describedby={`${id}-${character}`}
                tabIndex={character === picked ? 0 : -1}
                data-arm={character}
                className="anuime-weapon-select__arm"
                onClick={() => pick(character)}
              >
                <img src={`${art.replace(/\/$/u, "")}/${small[character]}`} alt="" />
                <span className="anuime-weapon-select__name">{weapon.name}</span>
                <span id={`${id}-${character}`} className="anuime-weapon-select__who">
                  {weapon.job}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </>
  );
}
