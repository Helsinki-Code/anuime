import type { ButtonHTMLAttributes, HTMLAttributes } from "react";

import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";

type RecipeProps = { character?: AnuimeCharacter; recipe?: AnuimeRecipeV2 };
export function AnuimeToolbar({
  character = anuimeCharacter("atlas"),
  recipe,
  label = "Toolbar",
  className = "",
  ...props
}: HTMLAttributes<HTMLDivElement> & RecipeProps & { label?: string }) {
  const styles = resolveAnuimeRecipe(recipe, character, "toolbar");
  return (
    <div
      role="toolbar"
      aria-label={label}
      data-character={styles.recipe.structureSystem}
      data-anuime-component="toolbar"
      className={`${styles.surface} flex flex-wrap items-center gap-1 p-1 ${className}`}
      {...props}
    />
  );
}
export function AnuimeToolbarButton({
  character = anuimeCharacter("atlas"),
  recipe,
  className = "",
  type = "button",
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement> & RecipeProps) {
  const styles = resolveAnuimeRecipe(recipe, character, "toolbar");
  return (
    <button
      type={type}
      className={`${styles.shapeControl} min-h-9 px-3 text-sm font-semibold hover:bg-secondary focus-visible:ring-2 ${className}`}
      {...props}
    />
  );
}
