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

type AnuimeDialogOwnProps = AnuimeOverlayState & {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  title: string;
  description?: string;
  children?: ReactNode;
  closeLabel?: string;
  /** Added to the root element's classes. */
  className?: string;
};
export type AnuimeDialogProps = AnuimeDialogOwnProps &
  Omit<HTMLAttributes<HTMLDialogElement>, keyof AnuimeDialogOwnProps>;

/** A window over the page. Kira cuts it open, Mochi ties it with a bow, and Atlas closes two doors. */
export function AnuimeDialog({
  character = anuimeCharacter("kira"),
  recipe,
  triggerLabel = "Open dialog",
  open,
  onOpenChange,
  title,
  description,
  children,
  closeLabel = "Close",
  className = "",
  ...props
}: AnuimeDialogProps) {
  const id = useId();
  const overlay = useAnuimeOverlay({ open, onOpenChange });
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "dialog");
  return (
    <AnuimeOverlay
      aria-labelledby={`${id}-title`}
      aria-describedby={description ? `${id}-more` : undefined}
      {...props}
      part={resolved}
      character={character}
      recipe={recipe}
      name="dialog"
      place="center"
      window={overlay}
      triggerLabel={triggerLabel}
      open={open}
      onOpenChange={onOpenChange}
      className={className}
    >
      <AnuimeOverlayHead part={resolved} id={id} title={title} description={description} />
      {children ? <div className="anuime-overlay__body">{children}</div> : null}
      <div className="anuime-overlay__row">
        <AnuimeButton
          character={character}
          recipe={recipe}
          variant="secondary"
          onClick={overlay.hide}
        >
          {closeLabel}
        </AnuimeButton>
      </div>
    </AnuimeOverlay>
  );
}
