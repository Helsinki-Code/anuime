"use client";

import {
  useId,
  useRef,
  useState,
  type HTMLAttributes,
  type KeyboardEvent,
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

export type AnuimeMenubarItem = {
  id: string;
  label: string;
  items: AnuimeDropdownItem[];
};
type AnuimeMenubarOwnProps = {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  label?: string;
  items?: AnuimeMenubarItem[];
  endContent?: ReactNode;
  /** Added to the root element's classes. */
  className?: string;
};
export type AnuimeMenubarProps = AnuimeMenubarOwnProps &
  Omit<HTMLAttributes<HTMLElement>, keyof AnuimeMenubarOwnProps>;

const css = `
.anuime-bar{display:flex;width:100%;min-height:52px;flex-wrap:wrap;align-items:center;gap:8px;padding:4px}
.anuime-bar__menus{display:flex;flex-wrap:wrap;gap:2px}
.anuime-bar__name{min-height:44px;border:0;border-radius:var(--part-r-row);padding:0 16px;background:none;color:var(--foreground);font:inherit;font-size:16px;font-weight:var(--part-weight);cursor:pointer}
.anuime-bar__name:is(:hover,[aria-expanded="true"]){background:var(--part-hover);color:var(--part-hover-ink)}
.anuime-part .anuime-bar__name:focus-visible{outline-offset:-3px}
.anuime-bar__end{margin-inline:auto 10px}
.anuime-bar[data-character="mochi"]{padding:6px 8px}
.anuime-bar[data-character="atlas"]{padding:3px}
`;

/** Menus in a row. Left and right move along it, and an open menu follows you. */
export function AnuimeMenubar({
  character = anuimeCharacter("atlas"),
  recipe,
  label = "Application menu",
  items = [
    {
      id: "file",
      label: "File",
      items: [
        { id: "new", label: "New project", shortcut: "⌘N" },
        { id: "open", label: "Open…", shortcut: "⌘O" },
      ],
    },
    { id: "view", label: "View", items: [{ id: "grid", label: "Construction grid" }] },
  ],
  endContent,
  className = "",
  ...props
}: AnuimeMenubarProps) {
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "menubar");
  const { open, setOpen, close, rootRef, triggerRef } = useAnuimePopup<
    HTMLDivElement,
    HTMLButtonElement
  >();
  const [current, setCurrent] = useState(0);
  const names = useRef<(HTMLButtonElement | null)[]>([]);
  const menuId = useId();

  const goTo = (index: number) => {
    setCurrent(index);
    triggerRef.current = names.current[index] ?? null;
    triggerRef.current?.focus();
  };
  const alongBar = (event: KeyboardEvent<HTMLElement>) => {
    const step = event.key === "ArrowRight" ? 1 : event.key === "ArrowLeft" ? -1 : 0;
    if (step === 0) return;
    event.preventDefault();
    event.stopPropagation();
    goTo((current + step + items.length) % items.length);
  };

  return (
    <>
      <AnuimeStyle name="menubar" css={css} />
      <div
        {...props}
        ref={rootRef}
        {...anuimePart(resolved)}
        data-anuime-component="menubar"
        className={`anuime-part anuime-panel anuime-bar ${className}`}
      >
        <div
          role="menubar"
          tabIndex={-1}
          aria-label={label}
          className="anuime-bar__menus"
          onKeyDownCapture={alongBar}
        >
          {items.map((menu, index) => {
            const shown = open && index === current;
            return (
              <div
                key={menu.id}
                role="none"
                data-character={resolved.structureSystem}
                className="anuime-menu"
              >
                <button
                  ref={(element) => {
                    names.current[index] = element;
                  }}
                  type="button"
                  role="menuitem"
                  tabIndex={index === current ? 0 : -1}
                  aria-haspopup="menu"
                  aria-expanded={shown}
                  aria-controls={shown ? menuId : undefined}
                  className="anuime-bar__name"
                  onClick={() => {
                    goTo(index);
                    setOpen(!shown);
                  }}
                  onPointerEnter={() => {
                    if (open && index !== current) goTo(index);
                  }}
                  onKeyDown={(event) => {
                    if (event.key !== "ArrowDown") return;
                    event.preventDefault();
                    goTo(index);
                    setOpen(true);
                  }}
                >
                  {menu.label}
                </button>
                {shown ? (
                  <AnuimeMenuSheet
                    id={menuId}
                    label={menu.label}
                    items={menu.items}
                    data-align="start"
                    onClose={(chosen) => (chosen ? close() : setOpen(false))}
                  />
                ) : null}
              </div>
            );
          })}
        </div>
        {endContent ? <div className="anuime-bar__end">{endContent}</div> : null}
      </div>
    </>
  );
}
