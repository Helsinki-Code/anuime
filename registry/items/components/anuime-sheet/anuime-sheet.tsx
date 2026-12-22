"use client";

import { useId, type HTMLAttributes, type ReactNode } from "react";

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

type AnuimeSheetOwnProps = AnuimeOverlayState & {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  side?: "left" | "right";
  title?: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  /** Added to the root element's classes. */
  className?: string;
};
export type AnuimeSheetProps = AnuimeSheetOwnProps &
  Omit<HTMLAttributes<HTMLDialogElement>, keyof AnuimeSheetOwnProps>;

/** A panel that slides in from the side: Kira leans its edge, Mochi rolls out a sleeve, Atlas pulls a drawer. */
export function AnuimeSheet({
  character = anuimeCharacter("atlas"),
  recipe,
  side = "right",
  triggerLabel = "Open sheet",
  open,
  onOpenChange,
  title = "Details",
  description = "More information about this item.",
  children,
  className = "",
  ...props
}: AnuimeSheetProps) {
  const id = useId();
  const overlay = useAnuimeOverlay({ open, onOpenChange });
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "sheet");
  return (
    <AnuimeOverlay
      aria-labelledby={`${id}-title`}
      aria-describedby={description ? `${id}-more` : undefined}
      {...props}
      part={resolved}
      character={character}
      recipe={recipe}
      name="sheet"
      place={side}
      window={overlay}
      triggerLabel={triggerLabel}
      open={open}
      onOpenChange={onOpenChange}
      className={className}
    >
      <AnuimeOverlayHead
        part={resolved}
        id={id}
        title={title}
        description={description}
        onClose={overlay.hide}
      />
      {children ? <div className="anuime-overlay__body">{children}</div> : null}
    </AnuimeOverlay>
  );
}
