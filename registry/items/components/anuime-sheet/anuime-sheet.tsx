"use client";

import type { HTMLAttributes } from "react";
import { useRef, type ReactNode } from "react";

import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";

type AnuimeSheetOwnProps = {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  side?: "left" | "right";
  triggerLabel?: string;
  title?: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  /** Added to the root element's classes. */
  className?: string;
};
export type AnuimeSheetProps = AnuimeSheetOwnProps &
  Omit<HTMLAttributes<HTMLElement>, keyof AnuimeSheetOwnProps>;

export function AnuimeSheet({
  character = anuimeCharacter("atlas"),
  recipe,
  side = "right",
  triggerLabel = "Open sheet",
  title = "Details",
  description = "More information about this item.",
  children,
  className = "",
  ...props
}: AnuimeSheetProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const styles = resolveAnuimeRecipe(recipe, character, "sheet");
  return (
    <>
      <button
        // The trigger sits outside the dialog, so it carries the character scope itself.
        data-character={styles.recipe.structureSystem}
        className={`${styles.primary} ${styles.control}`}
        onClick={() => ref.current?.showModal()}
      >
        {triggerLabel}
      </button>
      <dialog
        {...props}
        ref={ref}
        data-character={styles.recipe.structureSystem}
        data-anuime-component="sheet"
        className={`${styles.surface} ${styles.surfacePadding} ${side === "left" ? "mr-auto rounded-l-none" : "ml-auto rounded-r-none"} h-full max-h-none w-full max-w-md backdrop:bg-foreground/30 ${className}`}
      >
        <span aria-hidden="true" className={`${styles.marker} absolute top-5 left-5`} />
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold">{title}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{description}</p>
          </div>
          <button
            aria-label="Close sheet"
            className={`${styles.secondary} min-h-9 px-3`}
            onClick={() => ref.current?.close()}
          >
            ×
          </button>
        </div>
        {children ? <div className="mt-6">{children}</div> : null}
      </dialog>
    </>
  );
}
