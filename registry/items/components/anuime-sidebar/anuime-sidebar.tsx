import type { HTMLAttributes } from "react";
import type { ReactNode } from "react";

import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";

export type AnuimeSidebarItem = {
  id: string;
  label: string;
  href: string;
  icon?: ReactNode;
  active?: boolean;
};
type AnuimeSidebarOwnProps = {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  title?: ReactNode;
  items?: AnuimeSidebarItem[];
  footer?: ReactNode;
  collapsed?: boolean;
  /** Added to the root element's classes. */
  className?: string;
};
export type AnuimeSidebarProps = AnuimeSidebarOwnProps &
  Omit<HTMLAttributes<HTMLElement>, keyof AnuimeSidebarOwnProps>;

export function AnuimeSidebar({
  character = anuimeCharacter("kira"),
  recipe,
  title = "Menu",
  items = [
    { id: "overview", label: "Overview", href: "#", active: true },
    { id: "components", label: "Components", href: "#" },
    { id: "studio", label: "Studio", href: "#" },
  ],
  footer,
  collapsed = false,
  className = "",
  ...props
}: AnuimeSidebarProps) {
  const styles = resolveAnuimeRecipe(recipe, character, "sidebar");
  return (
    <aside
      {...props}
      aria-label={props["aria-label"] ?? "Application sidebar"}
      data-character={styles.recipe.structureSystem}
      data-anuime-component="sidebar"
      className={`${styles.surface} ${styles.surfacePadding} flex min-h-80 ${collapsed ? "w-20" : "w-64"} flex-col ${className}`}
    >
      <div className={`${styles.accent} font-bold`}>{collapsed ? "A" : title}</div>
      <nav className={`mt-6 grid ${styles.gap}`}>
        {items.map((item) => (
          <a
            key={item.id}
            href={item.href}
            aria-current={item.active ? "page" : undefined}
            title={collapsed ? item.label : undefined}
            className={`${styles.shapeControl} flex items-center gap-3 px-3 py-2 text-sm font-medium ${item.active ? styles.secondary : "hover:bg-secondary"}`}
          >
            <span aria-hidden="true" className={item.active ? styles.node : styles.hollowNode} />
            {item.icon}
            {collapsed ? <span className="sr-only">{item.label}</span> : item.label}
          </a>
        ))}
      </nav>
      {footer ? <div className="mt-auto pt-6">{footer}</div> : null}
    </aside>
  );
}
