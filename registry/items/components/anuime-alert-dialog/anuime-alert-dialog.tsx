"use client";

import type { HTMLAttributes } from "react";
import { useRef, type ReactNode } from "react";

import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";

type AnuimeAlertDialogOwnProps = {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  triggerLabel?: string;
  title?: ReactNode;
  description?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm?: () => void;
  /** Added to the root element's classes. */
  className?: string;
};
export type AnuimeAlertDialogProps = AnuimeAlertDialogOwnProps &
  Omit<HTMLAttributes<HTMLElement>, keyof AnuimeAlertDialogOwnProps>;

export function AnuimeAlertDialog({
  character = anuimeCharacter("kira"),
  recipe,
  triggerLabel = "Open confirmation",
  title = "Confirm this action?",
  description = "This decision requires explicit confirmation.",
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  destructive = false,
  onConfirm,
  className = "",
  ...props
}: AnuimeAlertDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const styles = resolveAnuimeRecipe(recipe, character, "alert-dialog");
  const system = styles.recipe.structureSystem;
  return (
    <>
      <button
        // The trigger sits outside the dialog, so it carries the character scope itself.
        data-character={styles.recipe.structureSystem}
        className={`${styles.primary} ${styles.control}`}
        onClick={() => dialogRef.current?.showModal()}
      >
        {triggerLabel}
      </button>
      <dialog
        {...props}
        ref={dialogRef}
        data-character={system}
        data-anuime-component="alert-dialog"
        className={`${styles.surface} ${styles.surfacePadding} m-auto max-w-md backdrop:bg-foreground/30 ${className}`}
      >
        <h2 className={`text-lg font-bold ${destructive ? styles.errorMarker : ""}`}>{title}</h2>
        <div className="mt-2 text-sm opacity-80">{description}</div>
        <div className="mt-6 flex justify-end gap-2">
          <button
            className={`${styles.secondary} ${styles.control}`}
            onClick={() => dialogRef.current?.close()}
          >
            {cancelLabel}
          </button>
          <button
            className={`${destructive ? "bg-destructive text-destructive-foreground hover:bg-[var(--anuime-destructive-hover,var(--destructive))]" : styles.primary} ${styles.control}`}
            onClick={() => {
              onConfirm?.();
              dialogRef.current?.close();
            }}
          >
            {confirmLabel}
          </button>
        </div>
      </dialog>
    </>
  );
}
