"use client";

import {
  useId,
  useState,
  type CSSProperties,
  type HTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type ReactNode,
} from "react";

import { AnuimeMenuSheet, type AnuimeDropdownItem } from "@/components/ui/anuime-dropdown-menu";
import { AnuimeStyle, anuimePart, useAnuimePopup } from "@/lib/anuime-parts";
import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";

export type AnuimeMenuItem = AnuimeDropdownItem & {
  /** Marks an action that removes something. Same as `danger`. */
  destructive?: boolean;
};
type AnuimeContextMenuOwnProps = {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  children?: ReactNode;
  label?: string;
  items?: AnuimeMenuItem[];
  /** Added to the root element's classes. */
  className?: string;
};
export type AnuimeContextMenuProps = AnuimeContextMenuOwnProps &
  Omit<HTMLAttributes<HTMLElement>, keyof AnuimeContextMenuOwnProps>;

const css = `
.anuime-area{width:100%;max-width:24rem}
.anuime-area__zone{display:grid;width:100%;min-height:120px;place-items:center;border:1.5px dashed var(--input);border-radius:var(--part-r-sheet);padding:20px;background:none;color:var(--part-mute);font:inherit;font-size:16px;text-align:center;cursor:context-menu;user-select:none}
.anuime-area__zone:is(:hover,[aria-expanded="true"]){border-color:var(--part-ink);color:var(--foreground)}
.anuime-area .anuime-area__sheet{top:min(var(--y),100%);left:min(var(--x),calc(100% - 200px))}
`;

/** Actions for the thing you right-click, long-press, or open with Shift+F10. */
export function AnuimeContextMenu({
  character = anuimeCharacter("kira"),
  recipe,
  children = "Right-click here, or press Shift + F10",
  label = "Context actions",
  items = [
    { id: "inspect", label: "Inspect signal", icon: "search" },
    { id: "duplicate", label: "Duplicate", icon: "copy" },
    { id: "remove", label: "Remove", icon: "trash", destructive: true, separated: true },
  ],
  className = "",
  ...props
}: AnuimeContextMenuProps) {
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "context-menu");
  const { open, setOpen, close, rootRef, triggerRef } = useAnuimePopup<
    HTMLDivElement,
    HTMLButtonElement
  >();
  const [place, setPlace] = useState({ x: 0, y: 0 });
  const menuId = useId();

  const openAtPointer = (event: MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    const box = event.currentTarget.getBoundingClientRect();
    // The menu key sends a press with no position, so fall back to the middle.
    const pressed = event.clientX > 0 || event.clientY > 0;
    setPlace(
      pressed
        ? { x: event.clientX - box.left, y: event.clientY - box.top }
        : { x: box.width / 2, y: box.height / 2 },
    );
    setOpen(true);
  };
  const openFromKeys = (event: KeyboardEvent<HTMLButtonElement>) => {
    if (event.key !== "ContextMenu" && !(event.shiftKey && event.key === "F10")) return;
    event.preventDefault();
    const box = event.currentTarget.getBoundingClientRect();
    setPlace({ x: box.width / 2, y: box.height / 2 });
    setOpen(true);
  };

  return (
    <>
      <AnuimeStyle name="context-menu" css={css} />
      <div
        {...props}
        ref={rootRef}
        {...anuimePart(resolved)}
        data-anuime-component="context-menu"
        className={`anuime-part anuime-menu anuime-area ${className}`}
      >
        <button
          ref={triggerRef}
          type="button"
          aria-haspopup="menu"
          aria-expanded={open}
          aria-controls={open ? menuId : undefined}
          className="anuime-area__zone"
          onContextMenu={openAtPointer}
          onClick={openAtPointer}
          onKeyDown={openFromKeys}
        >
          {children}
        </button>
        {open ? (
          <AnuimeMenuSheet
            id={menuId}
            label={label}
            items={items.map((item) => ({ ...item, danger: item.danger ?? item.destructive }))}
            className="anuime-area__sheet"
            style={{ "--x": `${place.x}px`, "--y": `${place.y}px` } as CSSProperties}
            onClose={(chosen) => (chosen ? close() : setOpen(false))}
          />
        ) : null}
      </div>
    </>
  );
}
