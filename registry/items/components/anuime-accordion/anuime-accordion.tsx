import type { HTMLAttributes } from "react";

import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";

export type AnuimeAccordionItem = { id: string; title: string; content: React.ReactNode };
type AnuimeAccordionOwnProps = {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  items: AnuimeAccordionItem[];
  /** Added to the root element's classes. */
  className?: string;
};
export type AnuimeAccordionProps = AnuimeAccordionOwnProps &
  Omit<HTMLAttributes<HTMLElement>, keyof AnuimeAccordionOwnProps>;

export function AnuimeAccordion({
  character = anuimeCharacter("kira"),
  recipe,
  items,
  className = "",
  ...props
}: AnuimeAccordionProps) {
  const styles = resolveAnuimeRecipe(recipe, character, "accordion");
  return (
    <div
      {...props}
      data-character={styles.recipe.structureSystem}
      data-anuime-component="accordion"
      className={`grid w-full max-w-xl ${styles.gap} ${styles.typography} ${className}`}
    >
      {items.map((item, index) => (
        <details key={item.id} open={index === 0} className={`${styles.surface} overflow-hidden`}>
          <summary
            className={`cursor-pointer list-none font-semibold marker:hidden ${styles.surfacePadding}`}
          >
            <span className="flex items-center justify-between gap-4">
              {item.title}
              <span aria-hidden="true" className={styles.marker} />
            </span>
          </summary>
          <div
            className={`border-t text-sm leading-6 text-muted-foreground ${styles.surfacePadding}`}
          >
            {item.content}
          </div>
        </details>
      ))}
    </div>
  );
}
