"use client";

import { useState, type HTMLAttributes, type ImgHTMLAttributes, type ReactNode } from "react";

import { AnuimeStyle, anuimePart } from "@/lib/anuime-parts";
import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";

export type AnuimeAvatarProps = HTMLAttributes<HTMLSpanElement> & {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  src?: string;
  /** Who it is. Leave it empty when the name is written beside it. */
  alt?: string;
  /** Shown when there is no picture, or it fails to load. */
  fallback?: ReactNode;
  size?: "sm" | "md" | "lg";
  status?: "online" | "busy" | "offline";
};

const css = `
.anuime-person{--across:48px;position:relative;display:inline-flex;width:var(--across);height:var(--across);flex:none;color:var(--foreground);font-size:calc(var(--across)*.36);font-weight:600;line-height:1;transition:transform var(--part-time) var(--part-ease)}
.anuime-person[data-size="sm"]{--across:34px}
.anuime-person[data-size="lg"]{--across:72px}
.anuime-person__face{display:grid;width:100%;height:100%;overflow:hidden;place-items:center;border-radius:var(--part-round);background:var(--part-face)}
.anuime-person__face img{display:block;width:100%;height:100%;object-fit:cover}
.anuime-person[data-character="kira"] .anuime-person__face{border:2px solid transparent;background:var(--part-face) padding-box,var(--part-pipe) border-box}
.anuime-person[data-character="mochi"] .anuime-person__face{box-shadow:0 0 0 4px var(--popover),var(--part-soft)}
.anuime-person[data-character="mochi"]:not(:has(img)) .anuime-person__face{background:color-mix(in oklab,var(--accent) 34%,var(--popover))}
.anuime-person[data-character="mochi"]{font-weight:700}
.anuime-person[data-character="atlas"]{font-weight:700}
.anuime-person[data-character="atlas"] .anuime-person__face{box-shadow:inset 0 0 0 1.5px var(--input)}
.anuime-person__status{position:absolute;right:-1px;bottom:-1px;width:max(11px,calc(var(--across)*.24));height:max(11px,calc(var(--across)*.24));border:2px solid var(--background);border-radius:var(--part-round);background:var(--part-ok)}
.anuime-person__status[data-status="busy"]{background:var(--part-warn)}
.anuime-person__status[data-status="offline"]{background:var(--part-mute)}
.anuime-people{display:flex;align-items:center}
.anuime-people .anuime-person{margin-inline-start:-12px}
.anuime-people .anuime-person:first-child{margin-inline-start:0}
.anuime-people .anuime-person[data-character="atlas"]:not(:first-child){margin-inline-start:3px}
.anuime-people .anuime-person:hover{z-index:1;transform:translateY(-6px)}
`;

/** One person: a picture, or their initials. Kira edges it, Mochi pillows it, Atlas frames it. */
export function AnuimeAvatar({
  character = anuimeCharacter("kira"),
  recipe,
  src,
  alt = "",
  fallback = "?",
  size = "md",
  status,
  className = "",
  ...props
}: AnuimeAvatarProps) {
  const [broken, setBroken] = useState<string>();
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "avatar");
  return (
    <>
      <AnuimeStyle name="avatar" css={css} />
      <span
        {...anuimePart(resolved)}
        data-anuime-component="avatar"
        data-size={size}
        className={`anuime-part anuime-person ${className}`}
        {...props}
      >
        <span className="anuime-person__face">
          {src && src !== broken ? (
            <img src={src} alt={alt} onError={() => setBroken(src)} />
          ) : (
            <>
              <span aria-hidden={alt ? true : undefined}>{fallback}</span>
              {alt ? <span className="sr-only">{alt}</span> : null}
            </>
          )}
        </span>
        {status ? (
          <span data-status={status} className="anuime-person__status">
            <span className="sr-only">{status}</span>
          </span>
        ) : null}
      </span>
    </>
  );
}

export function AnuimeAvatarGroup({
  children,
  label = "People",
  className = "",
  ...props
}: HTMLAttributes<HTMLDivElement> & { children: ReactNode; label?: string }) {
  return (
    <div role="group" aria-label={label} className={`anuime-people ${className}`} {...props}>
      {children}
    </div>
  );
}

export type AnuimeAvatarImageProps = ImgHTMLAttributes<HTMLImageElement>;
