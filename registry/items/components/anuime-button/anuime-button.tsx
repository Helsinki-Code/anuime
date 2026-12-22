"use client";

import type { ButtonHTMLAttributes } from "react";

import { AnuimeStyle, AnuimeWait, anuimePart } from "@/lib/anuime-parts";
import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";

export type AnuimeButtonVariant =
  | "primary"
  | "secondary"
  | "accent"
  | "outline"
  | "ghost"
  | "danger";

export type AnuimeButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  variant?: AnuimeButtonVariant;
  /** Work is running. The button keeps focus, stops answering clicks and shows `busyLabel`. */
  busy?: boolean;
  busyLabel?: string;
};

const css = `
.anuime-button{position:relative;display:inline-flex;min-height:var(--part-h);align-items:center;justify-content:center;gap:10px;border:0;border-radius:var(--part-r);padding:4px var(--part-x);color:var(--foreground);font-size:var(--part-text);font-weight:var(--part-weight);line-height:1.2;text-align:center;overflow-wrap:normal;word-break:keep-all;max-width:100%;cursor:pointer}
.anuime-button:disabled{opacity:.42;cursor:not-allowed}
.anuime-button[aria-busy="true"]{cursor:progress}
.anuime-button[data-character="kira"]{overflow:hidden;border:1.5px solid transparent;background:var(--part-face) padding-box,var(--part-pipe) border-box;transition:transform var(--part-quick),color var(--part-quick)}
.anuime-button[data-character="kira"]::after{content:"";position:absolute;inset:-2px auto -2px -30%;width:2px;background:var(--part-ink);transform:skewX(-17deg);transition:left var(--part-time) var(--part-ease);pointer-events:none}
.anuime-button[data-character="kira"]:hover:not(:disabled)::after{left:115%}
.anuime-button[data-character="kira"]:active:not(:disabled){transform:translate(1px,2px)}
.anuime-button[data-character="kira"][data-variant="primary"]{background:var(--primary);color:var(--primary-foreground)}
.anuime-button[data-character="kira"][data-variant="accent"]{border-color:var(--accent);background:var(--part-face) padding-box;color:var(--part-ink)}
.anuime-button[data-character="kira"][data-variant="danger"]{background:var(--destructive);color:var(--destructive-foreground)}
.anuime-button[data-character="kira"]:is([data-variant="primary"],[data-variant="danger"])::after{background:currentColor}
.anuime-button[data-character="kira"][data-variant="outline"]{border-color:var(--accent);background:none}
.anuime-button[data-character="kira"][data-variant="ghost"]{background:none;color:var(--part-mute)}
.anuime-button[data-character="kira"][data-variant="ghost"]:hover:not(:disabled){color:var(--foreground)}
.anuime-button[data-character="mochi"]{background:var(--part-face);box-shadow:var(--part-soft);transition:transform var(--part-time) var(--part-ease)}
.anuime-button[data-character="mochi"]:hover:not(:disabled){transform:translateY(-3px)}
.anuime-button[data-character="mochi"]:active:not(:disabled){transform:scale(1.07,.86)}
.anuime-button[data-character="mochi"][data-variant="primary"]{background:var(--part-pink);color:var(--accent-foreground);box-shadow:var(--part-puff)}
.anuime-button[data-character="mochi"][data-variant="accent"]{background:var(--part-lavender);color:var(--accent-foreground);box-shadow:var(--part-puff)}
.anuime-button[data-character="mochi"][data-variant="outline"]{background:none;box-shadow:inset 0 0 0 2.5px var(--anuime-accent,var(--accent))}
.anuime-button[data-character="mochi"][data-variant="ghost"]{background:none;box-shadow:none;color:var(--part-ink)}
.anuime-button[data-character="mochi"][data-variant="danger"]{background:none;box-shadow:inset 0 0 0 2.5px currentColor;color:var(--destructive)}
.anuime-button[data-character="atlas"]{--plate:var(--part-face);--edge:transparent;isolation:isolate;border-inline:14px solid transparent;padding-inline:calc(var(--part-x) - 14px);background:none;transition:transform var(--part-quick),filter var(--part-quick)}
.anuime-button[data-character="atlas"]::before{content:"";position:absolute;inset:0 -14px;z-index:-1;border-radius:inherit;background:var(--edge);clip-path:var(--part-clip)}
.anuime-button[data-character="atlas"]::after{--part-notch:7px;--bolt:color-mix(in oklab,currentColor 42%,transparent);content:"";position:absolute;inset:1.5px -12.5px;z-index:-1;border-radius:inherit;background:radial-gradient(circle at 7px 50%,var(--bolt) 2px,transparent 2.6px),radial-gradient(circle at calc(100% - 7px) 50%,var(--bolt) 2px,transparent 2.6px),var(--plate);clip-path:var(--part-clip)}
.anuime-button[data-character="atlas"]:is([data-variant="primary"],[data-variant="accent"],[data-variant="danger"]){--edge:var(--plate)}
.anuime-button[data-character="atlas"][data-variant="secondary"]{--edge:var(--input)}
.anuime-button[data-character="atlas"]:hover:not(:disabled){filter:brightness(1.1)}
.anuime-button[data-character="atlas"][data-variant="secondary"]:hover:not(:disabled){--plate:var(--anuime-subtle-hover,var(--part-face));filter:none}
.anuime-button[data-character="atlas"]:active:not(:disabled){transform:translateY(2px) scale(.985)}
.anuime-button[data-character="atlas"][data-variant="primary"]{--plate:var(--primary);color:var(--primary-foreground)}
.anuime-button[data-character="atlas"][data-variant="accent"]{--plate:var(--part-live);color:var(--part-on-live)}
.anuime-button[data-character="atlas"][data-variant="danger"]{--plate:var(--destructive);color:var(--destructive-foreground)}
.anuime-button[data-character="atlas"][data-variant="outline"]{--plate:var(--background);--edge:var(--anuime-border-strong,var(--input))}
.anuime-button[data-character="atlas"][data-variant="ghost"]{border-inline-width:0;padding-inline:6px;color:var(--part-ink);text-decoration:underline;text-decoration-color:color-mix(in oklab,currentColor 40%,transparent);text-decoration-thickness:2px;text-underline-offset:5px}
.anuime-button[data-character="atlas"][data-variant="ghost"]::before,.anuime-button[data-character="atlas"][data-variant="ghost"]::after{content:none}
.anuime-button[data-character="atlas"][data-variant="ghost"]:hover:not(:disabled){text-decoration-color:currentColor;filter:none}
`;

const busyLabels = { kira: "Cutting", mochi: "Dreaming", atlas: "Checking" } as const;

export function AnuimeButton({
  character = anuimeCharacter("kira"),
  recipe,
  variant = "primary",
  busy = false,
  busyLabel,
  className = "",
  type = "button",
  onClick,
  children,
  ...props
}: AnuimeButtonProps) {
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "button");
  const system = resolved.structureSystem;
  return (
    <>
      <AnuimeStyle name="button" css={css} />
      <button
        type={type}
        {...anuimePart(resolved)}
        data-variant={variant}
        aria-busy={busy || undefined}
        aria-disabled={busy || undefined}
        className={`anuime-part anuime-button ${className}`}
        onClick={(event) => {
          if (busy) event.preventDefault();
          else onClick?.(event);
        }}
        {...props}
      >
        {busy ? (
          <>
            <AnuimeWait character={system} />
            {busyLabel ?? busyLabels[system]}
          </>
        ) : (
          children
        )}
      </button>
    </>
  );
}
