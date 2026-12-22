"use client";

import { useEffect, useState } from "react";

import type { AnuimeButtonProps } from "@/components/ui/anuime-button";
import { AnuimeButton } from "@/components/ui/anuime-button";
import { AnuimeIcon, AnuimeStyle, anuimePart } from "@/lib/anuime-parts";
import { anuimeCharacter, resolveAnuimeRecipe } from "@/lib/anuime-recipe";

export type AnuimeCopyButtonProps = Omit<AnuimeButtonProps, "onClick" | "onError"> & {
  value: string;
  label?: string;
  copiedLabel?: string;
  /** Shown when the browser refuses the copy. */
  blockedLabel?: string;
  /** Print the value beside the button, so there is still something to select if copying fails. */
  showValue?: boolean;
  onCopied?: () => void;
  onBlocked?: () => void;
};

const css = `
.anuime-copy{display:inline-flex;max-width:100%;min-height:calc(var(--part-h) + 6px);align-items:center;border-radius:var(--part-r);color:var(--foreground)}
.anuime-copy__value{min-width:0;flex:1;overflow-x:auto;padding:0 18px;font-family:ui-monospace,Menlo,monospace;font-size:14px;white-space:nowrap}
.anuime-copy[data-character="kira"]{border:1.5px solid transparent;background:var(--part-face) padding-box,var(--part-pipe) border-box}
.anuime-copy[data-character="kira"] .anuime-button{border-radius:0;background:none;color:var(--part-ink)}
.anuime-copy[data-character="mochi"]{gap:4px;padding-right:6px;background:var(--part-face);box-shadow:var(--part-soft)}
.anuime-copy[data-character="mochi"] .anuime-button{min-height:42px;padding-inline:16px;background:var(--anuime-subtle,var(--secondary));box-shadow:none;color:var(--foreground)}
.anuime-copy[data-character="atlas"]{align-items:stretch;background:var(--card)}
.anuime-copy[data-character="atlas"] .anuime-copy__value{align-content:center}
.anuime-copy[data-character="atlas"] .anuime-button{min-width:118px}
`;

const words = {
  kira: { copied: "Taken.", blocked: "Blocked." },
  mochi: { copied: "Got it!", blocked: "Aw, blocked" },
  atlas: { copied: "Copy that", blocked: "Not yet" },
} as const;

export function AnuimeCopyButton({
  character = anuimeCharacter("kira"),
  recipe,
  value,
  label = "Copy",
  copiedLabel,
  blockedLabel,
  showValue = false,
  onCopied,
  onBlocked,
  className = "",
  variant,
  ...props
}: AnuimeCopyButtonProps) {
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "button");
  const system = resolved.structureSystem;
  const [result, setResult] = useState<"copied" | "blocked" | undefined>();
  const said = {
    copied: copiedLabel ?? words[system].copied,
    blocked: blockedLabel ?? words[system].blocked,
  };
  const text = result ? said[result] : label;

  useEffect(() => {
    if (!result) return undefined;
    const timer = globalThis.setTimeout(() => setResult(undefined), 1500);
    return () => globalThis.clearTimeout(timer);
  }, [result]);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setResult("copied");
      onCopied?.();
    } catch {
      setResult("blocked");
      onBlocked?.();
    }
  };

  const button = (
    <AnuimeButton
      character={character}
      recipe={recipe}
      variant={variant ?? (showValue ? "secondary" : "primary")}
      data-anuime-component="copy-button"
      data-result={result}
      className={showValue ? "" : className}
      onClick={() => {
        void copy();
      }}
      {...props}
    >
      <span>{text}</span>
      <AnuimeIcon name={result === "copied" ? "check" : result === "blocked" ? "close" : "copy"} />
      <span className="sr-only" aria-live="polite">
        {result ? said[result] : ""}
      </span>
    </AnuimeButton>
  );
  if (!showValue) return button;
  return (
    <>
      <AnuimeStyle name="copy-button" css={css} />
      <span {...anuimePart(resolved)} className={`anuime-part anuime-copy ${className}`}>
        <code className="anuime-copy__value">{value}</code>
        {button}
      </span>
    </>
  );
}
