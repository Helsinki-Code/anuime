"use client";

import type { HTMLAttributes } from "react";
import { useRef, type ReactNode } from "react";

import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";

type AnuimeDialogOwnProps = {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  triggerLabel?: string;
  title: string;
  description?: string;
  children?: ReactNode;
  /** Added to the root element's classes. */
  className?: string;
};
export type AnuimeDialogProps = AnuimeDialogOwnProps &
  Omit<HTMLAttributes<HTMLElement>, keyof AnuimeDialogOwnProps>;

export function AnuimeDialog({
  character = anuimeCharacter("kira"),
  recipe,
  triggerLabel = "Open dialog",
  title,
  description,
  children,
  className = "",
  ...props
}: AnuimeDialogProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const styles = resolveAnuimeRecipe(recipe, character, "dialog");
  const system = styles.recipe.structureSystem;
  const panelLayer = {
    kira: "bg-[linear-gradient(114deg,color-mix(in_oklab,var(--anuime-accent,var(--accent))_6%,transparent),transparent_30%)] shadow-[0_12px_32px_color-mix(in_oklab,var(--foreground)_20%,transparent)]",
    mochi: "shadow-[0_18px_44px_color-mix(in_oklab,var(--foreground)_18%,transparent)]",
    atlas: "shadow-[0_12px_32px_color-mix(in_oklab,var(--foreground)_18%,transparent)]",
  }[system];
  return (
    <>
      <button
        // The trigger sits outside the dialog, so it carries the character scope itself.
        data-character={styles.recipe.structureSystem}
        type="button"
        className={`px-4 py-2 text-sm font-bold ${styles.primary}`}
        onClick={() => ref.current?.showModal()}
      >
        {triggerLabel}
      </button>
      <dialog
        {...props}
        ref={ref}
        data-character={system}
        className={`m-auto w-[min(320px,calc(100%-2rem))] p-0 backdrop:bg-foreground/30 ${panelLayer} ${styles.surface} ${className}`}
      >
        <div className="p-[22px]">
          <div className={`font-mono text-xs tracking-[0.18em] uppercase ${styles.accent}`}>
            AnUIme transmission
          </div>
          <h2
            className={`mt-3 font-semibold ${system === "mochi" ? "font-serif text-[19px]" : "text-xl"}`}
          >
            {title}
          </h2>
          {description ? (
            <p className="mt-2 text-sm leading-6 text-muted-foreground">{description}</p>
          ) : null}
          {children ? <div className="mt-5">{children}</div> : null}
          <form method="dialog" className="mt-6 flex justify-end">
            <button className={`px-4 py-2 text-sm font-bold ${styles.secondary}`}>Close</button>
          </form>
        </div>
      </dialog>
    </>
  );
}
