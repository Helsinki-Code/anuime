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

type AnuimeDrawerOwnProps = AnuimeOverlayState & {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  placement?: "bottom" | "left" | "right";
  title?: ReactNode;
  description?: ReactNode;
  children?: ReactNode;
  /** Added to the root element's classes. */
  className?: string;
};
export type AnuimeDrawerProps = AnuimeDrawerOwnProps &
  Omit<HTMLAttributes<HTMLDialogElement>, keyof AnuimeDrawerOwnProps>;

/** A panel from the edge of the page. From the bottom, unless you choose a side. */
export function AnuimeDrawer({
  character = anuimeCharacter("kira"),
  recipe,
  placement = "bottom",
  triggerLabel = "Open drawer",
  open,
  onOpenChange,
  title = "Details",
  description = "More information about this item.",
  children,
  className = "",
  ...props
}: AnuimeDrawerProps) {
  const id = useId();
  const overlay = useAnuimeOverlay({ open, onOpenChange });
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "drawer");
  return (
    <AnuimeOverlay
      aria-labelledby={`${id}-title`}
      aria-describedby={description ? `${id}-more` : undefined}
      {...props}
      part={resolved}
      character={character}
      recipe={recipe}
      name="drawer"
      place={placement}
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

export function AnuimeBottomSheet(props: Omit<AnuimeDrawerProps, "placement">) {
  return <AnuimeDrawer placement="bottom" {...props} />;
}
