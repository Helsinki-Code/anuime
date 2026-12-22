"use client";

import { Fragment, useEffect, useId, useRef, type HTMLAttributes, type ReactNode } from "react";

import {
  AnuimeIcon,
  AnuimeStyle,
  anuimePart,
  moveFocus,
  useAnuimePopup,
  type AnuimeIconName,
} from "@/lib/anuime-parts";
import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";

export type AnuimeDropdownItem = {
  id: string;
  label: string;
  icon?: AnuimeIconName;
  /** Marks an action that removes something. */
  danger?: boolean;
  /** Draws a line above this item. */
  separated?: boolean;
  /** The keys that do the same thing, shown at the end of the row. */
  shortcut?: string;
  disabled?: boolean;
  onSelect?: () => void;
};
type AnuimeDropdownMenuOwnProps = {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  trigger?: ReactNode;
  label?: string;
  items?: AnuimeDropdownItem[];
  /** Which edge of the trigger the menu lines up with. */
  align?: "start" | "end";
  disabled?: boolean;
  /** Added to the root element's classes. */
  className?: string;
};
export type AnuimeDropdownMenuProps = AnuimeDropdownMenuOwnProps &
  Omit<HTMLAttributes<HTMLElement>, keyof AnuimeDropdownMenuOwnProps>;

const css = `
.anuime-menu{position:relative;display:inline-block}
.anuime-menu__trigger{position:relative;display:inline-flex;min-height:var(--part-h);align-items:center;justify-content:center;gap:10px;border:0;border-radius:var(--part-r);padding:4px var(--part-x);background:var(--part-face);color:var(--foreground);font-size:var(--part-text);font-weight:var(--part-weight);white-space:nowrap;cursor:pointer}
.anuime-menu__trigger:disabled{opacity:.42;cursor:not-allowed}
.anuime-menu__trigger .anuime-part-icon{transition:transform var(--part-time) var(--part-settle)}
.anuime-menu__trigger[aria-expanded="true"] .anuime-part-icon{transform:scaleY(-1)}
.anuime-menu[data-character="kira"] .anuime-menu__trigger{border:1.5px solid transparent;background:var(--part-face) padding-box,var(--part-pipe) border-box}
.anuime-menu[data-character="mochi"] .anuime-menu__trigger{box-shadow:var(--part-soft);transition:transform var(--part-time) var(--part-ease)}
.anuime-menu[data-character="mochi"] .anuime-menu__trigger:hover:not(:disabled){transform:translateY(-3px)}
.anuime-menu[data-character="atlas"] .anuime-menu__trigger{isolation:isolate;background:none}
.anuime-menu[data-character="atlas"] .anuime-menu__trigger::before{content:"";position:absolute;inset:0;z-index:-1;border-radius:inherit;background:var(--input);clip-path:var(--part-clip)}
.anuime-menu[data-character="atlas"] .anuime-menu__trigger::after{--part-notch:7px;content:"";position:absolute;inset:1.5px;z-index:-1;border-radius:inherit;background:var(--part-face);clip-path:var(--part-clip)}
.anuime-menu[data-character="atlas"] .anuime-menu__trigger:hover:not(:disabled)::after{background:var(--anuime-subtle-hover,var(--part-face))}
.anuime-menu__sheet{position:absolute;z-index:40;top:calc(100% + 8px);width:max-content;min-width:200px;max-width:min(320px,calc(100vw - 32px));padding:6px;border-radius:var(--part-r-sheet);background:var(--part-sheet);color:var(--foreground);box-shadow:var(--part-edge),var(--part-lift);transition:opacity var(--part-quick),transform var(--part-time) var(--part-settle)}
.anuime-menu__sheet[data-align="start"]{left:0}
.anuime-menu__sheet[data-align="end"]{right:0}
.anuime-menu__sheet[data-character="kira"]{transition-duration:.24s}
.anuime-menu[data-character="mochi"] .anuime-menu__sheet{min-width:210px;padding:8px}
.anuime-menu[data-character="atlas"] .anuime-menu__sheet{display:grid;min-width:220px;gap:2px;padding:3px}
@starting-style{.anuime-menu__sheet{opacity:0;transform:translateY(-6px) scaleY(.9)}}
.anuime-menu__item{display:flex;width:100%;min-height:max(44px,var(--part-h));align-items:center;gap:12px;border:0;border-radius:var(--part-r-row);padding:4px 14px;background:none;color:inherit;font-size:var(--part-text);text-align:left;cursor:pointer}
.anuime-menu[data-character="atlas"] .anuime-menu__item{background:var(--card);font-weight:600}
.anuime-menu__item[data-danger="true"]{color:var(--part-bad)}
.anuime-menu__item:is(:hover,:focus-visible):not(:disabled){background:var(--part-hover);color:var(--part-hover-ink);outline-offset:-3px}
.anuime-menu__item[data-danger="true"]:is(:hover,:focus-visible):not(:disabled){color:var(--part-bad)}
.anuime-menu[data-character="atlas"] .anuime-menu__item[data-danger="true"]:is(:hover,:focus-visible):not(:disabled){background:var(--destructive);color:var(--destructive-foreground)}
.anuime-menu__item:disabled{opacity:.42;cursor:not-allowed}
.anuime-menu__keys{margin-inline-start:auto;padding-inline-start:20px;opacity:.72;font-size:14px}
.anuime-menu__rule{margin:6px;border:0;border-top:1px solid var(--part-line)}
.anuime-menu[data-character="atlas"] .anuime-menu__rule{margin:2px 0}
`;

/**
 * The list a menu opens, with focus on its first row. The dropdown menu, context menu and menubar
 * all use it.
 */
export function AnuimeMenuSheet({
  items,
  label,
  startAtEnd = false,
  onClose,
  className = "",
  ...props
}: {
  items: AnuimeDropdownItem[];
  label: string;
  /** Put focus on the last row instead of the first. */
  startAtEnd?: boolean;
  /** `chosen` is false when the visitor tabbed away. */
  onClose: (chosen: boolean) => void;
} & Omit<HTMLAttributes<HTMLDivElement>, "onSelect">) {
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const rows = menuRef.current?.querySelectorAll<HTMLElement>("[role=menuitem]:not(:disabled)");
    rows?.[startAtEnd ? rows.length - 1 : 0]?.focus();
  }, [startAtEnd]);

  return (
    <>
      <AnuimeStyle name="dropdown-menu" css={css} />
      <div
        {...props}
        ref={menuRef}
        role="menu"
        tabIndex={-1}
        aria-label={label}
        className={`anuime-menu__sheet ${className}`}
        onKeyDown={(event) => {
          if (event.key === "Tab") onClose(false);
          else moveFocus(event, "[role=menuitem]");
        }}
      >
        {items.map((item) => (
          <Fragment key={item.id}>
            {item.separated ? <hr className="anuime-menu__rule" /> : null}
            <button
              type="button"
              role="menuitem"
              tabIndex={-1}
              disabled={item.disabled}
              data-danger={item.danger || undefined}
              className="anuime-menu__item"
              onClick={() => {
                onClose(true);
                item.onSelect?.();
              }}
            >
              {item.icon ? <AnuimeIcon name={item.icon} /> : null}
              {item.label}
              {item.shortcut ? <span className="anuime-menu__keys">{item.shortcut}</span> : null}
            </button>
          </Fragment>
        ))}
      </div>
    </>
  );
}

export function AnuimeDropdownMenu({
  character = anuimeCharacter("kira"),
  recipe,
  trigger = "Open actions",
  label = "Actions",
  items = [
    { id: "edit", label: "Edit recipe" },
    { id: "share", label: "Share signal" },
  ],
  align = "end",
  disabled,
  className = "",
  ...props
}: AnuimeDropdownMenuProps) {
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "dropdown-menu");
  const { open, setOpen, close, rootRef, triggerRef } = useAnuimePopup<
    HTMLDivElement,
    HTMLButtonElement
  >();
  const openAtEnd = useRef(false);
  const menuId = useId();

  return (
    <>
      <AnuimeStyle name="dropdown-menu" css={css} />
      <div
        {...props}
        ref={rootRef}
        {...anuimePart(resolved)}
        className={`anuime-part anuime-menu ${className}`}
      >
        <button
          ref={triggerRef}
          type="button"
          disabled={disabled}
          aria-haspopup="menu"
          aria-expanded={open}
          aria-controls={open ? menuId : undefined}
          className="anuime-menu__trigger"
          onClick={() => {
            openAtEnd.current = false;
            setOpen(!open);
          }}
          onKeyDown={(event) => {
            if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
            event.preventDefault();
            openAtEnd.current = event.key === "ArrowUp";
            setOpen(true);
          }}
        >
          {trigger}
          <AnuimeIcon name="down" />
        </button>
        {open ? (
          <AnuimeMenuSheet
            id={menuId}
            label={label}
            items={items}
            data-align={align}
            startAtEnd={openAtEnd.current}
            onClose={(chosen) => (chosen ? close() : setOpen(false))}
          />
        ) : null}
      </div>
    </>
  );
}
