"use client";

import { useId, type HTMLAttributes, type ReactNode } from "react";

import { AnuimeButton } from "@/components/ui/anuime-button";
import {
  AnuimeOverlay,
  AnuimeOverlayHead,
  useAnuimeOverlay,
  type AnuimeOverlayState,
} from "@/lib/anuime-overlay-parts";
import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";

type AnuimeAlertDialogOwnProps = AnuimeOverlayState & {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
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
  Omit<HTMLAttributes<HTMLDialogElement>, keyof AnuimeAlertDialogOwnProps>;

/**
 * Asks before something that is hard to undo. Focus starts on the safe answer, and a press on the page
 * behind does nothing: only the buttons and Escape answer it.
 */
export function AnuimeAlertDialog({
  character = anuimeCharacter("kira"),
  recipe,
  triggerLabel = "Open confirmation",
  open,
  onOpenChange,
  title = "Confirm this action?",
  description = "This decision requires explicit confirmation.",
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  destructive = false,
  onConfirm,
  className = "",
  ...props
}: AnuimeAlertDialogProps) {
  const id = useId();
  const overlay = useAnuimeOverlay({ open, onOpenChange });
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "alert-dialog");
  return (
    <AnuimeOverlay
      aria-labelledby={`${id}-title`}
      aria-describedby={`${id}-more`}
      {...props}
      role="alertdialog"
      part={resolved}
      character={character}
      recipe={recipe}
      name="alert-dialog"
      place="center"
      window={overlay}
      dismissible={false}
      triggerLabel={triggerLabel}
      open={open}
      onOpenChange={onOpenChange}
      className={className}
    >
      <AnuimeOverlayHead part={resolved} id={id} title={title} description={description} />
      <div className="anuime-overlay__row">
        <AnuimeButton
          character={character}
          recipe={recipe}
          variant="secondary"
          onClick={overlay.hide}
        >
          {cancelLabel}
        </AnuimeButton>
        <AnuimeButton
          character={character}
          recipe={recipe}
          variant={destructive ? "danger" : "primary"}
          onClick={() => {
            onConfirm?.();
            overlay.hide();
          }}
        >
          {confirmLabel}
        </AnuimeButton>
      </div>
    </AnuimeOverlay>
  );
}
