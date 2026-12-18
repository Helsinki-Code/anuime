"use client";

import type { HTMLAttributes } from "react";
import { useRef, type ReactNode } from "react";

import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";

type AnuimeDrawerOwnProps = {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  triggerLabel?: string;
  title?: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  placement?: "bottom" | "left" | "right";
  /** Added to the root element's classes. */
  className?: string;
};
export type AnuimeDrawerProps = AnuimeDrawerOwnProps &
  Omit<HTMLAttributes<HTMLElement>, keyof AnuimeDrawerOwnProps>;

export function AnuimeDrawer({
  character = anuimeCharacter("kira"),
  recipe,
  triggerLabel = "Open drawer",
  title = "Details",
  description = "More information about this item.",
  children,
  placement = "bottom",
  className = "",
  ...props
}: AnuimeDrawerProps) {
  const ref = useRef<HTMLDialogElement>(null);
  const styles = resolveAnuimeRecipe(recipe, character, "drawer");
  const position =
    placement === "bottom"
      ? "mt-auto w-full max-w-none rounded-b-none"
      : placement === "left"
        ? "mr-auto h-full max-h-none rounded-l-none"
        : "ml-auto h-full max-h-none rounded-r-none";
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
        data-anuime-component="drawer"
        className={`${styles.surface} ${styles.surfacePadding} ${position} max-w-lg backdrop:bg-foreground/30 ${className}`}
      >
        <div aria-hidden="true" className={styles.handle} />
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold">{title}</h2>
            <p className="mt-1 text-sm text-muted-foreground">{description}</p>
          </div>
          <button
            aria-label="Close drawer"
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

export function AnuimeBottomSheet(props: Omit<AnuimeDrawerProps, "placement">) {
  return <AnuimeDrawer placement="bottom" {...props} />;
}
