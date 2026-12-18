import type { CSSProperties, HTMLAttributes, ReactNode } from "react";

import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";

export type AnuimeAspectRatioProps = HTMLAttributes<HTMLDivElement> & {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  ratio?: number;
  children?: ReactNode;
};
export function AnuimeAspectRatio({
  character = anuimeCharacter("kira"),
  recipe,
  ratio = 16 / 9,
  children = <span className="m-auto text-sm text-muted-foreground">16:9 media</span>,
  className = "",
  style,
  ...props
}: AnuimeAspectRatioProps) {
  const styles = resolveAnuimeRecipe(recipe, character, "aspect-ratio");
  return (
    <div
      data-character={styles.recipe.structureSystem}
      data-anuime-component="aspect-ratio"
      className={`${styles.surface} flex w-full overflow-hidden ${className}`}
      style={{ aspectRatio: ratio, ...style } as CSSProperties}
      {...props}
    >
      {children}
    </div>
  );
}
