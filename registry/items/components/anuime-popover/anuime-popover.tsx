"use client";

import { useEffect, useId, useRef, type HTMLAttributes, type ReactNode } from "react";

import { AnuimeIcon, AnuimeStyle, anuimePart, useAnuimePopup } from "@/lib/anuime-parts";
import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";

type AnuimePopoverOwnProps = {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  trigger: ReactNode;
  title: string;
  children: ReactNode;
  /** Added to the root element's classes. */
  className?: string;
};
export type AnuimePopoverProps = AnuimePopoverOwnProps &
  Omit<HTMLAttributes<HTMLElement>, keyof AnuimePopoverOwnProps>;

const css = `
.anuime-pop{position:relative;display:inline-block}
.anuime-pop__trigger{display:inline-flex;min-height:var(--part-h);align-items:center;gap:10px;border-radius:var(--part-r);padding:4px var(--part-x);font-size:var(--part-text);font-weight:var(--part-weight);cursor:pointer}
.anuime-pop[data-character="mochi"] .anuime-pop__trigger{border:0}
.anuime-pop[data-character="atlas"] .anuime-pop__trigger{border:0;box-shadow:inset 0 0 0 1.5px var(--input)}
.anuime-pop[data-character="atlas"] .anuime-pop__trigger:hover{background:var(--anuime-subtle-hover,var(--part-face))}
.anuime-pop__trigger .anuime-part-icon{transition:transform var(--part-time) var(--part-settle)}
.anuime-pop__trigger[aria-expanded="true"] .anuime-part-icon{transform:scaleY(-1)}
.anuime-pop__sheet{position:absolute;z-index:40;top:calc(100% + 10px);left:0;width:19rem;max-width:calc(100vw - 32px);padding:16px 20px 20px;border-radius:var(--part-r-sheet);background:var(--part-sheet);color:var(--foreground);box-shadow:var(--part-edge),var(--part-lift);transition:opacity var(--part-quick),transform var(--part-time) var(--part-settle)}
.anuime-pop__sheet:focus{outline:0}
@starting-style{.anuime-pop__sheet{opacity:0;transform:translateY(-6px)}}
.anuime-pop__head{display:flex;align-items:center;justify-content:space-between;gap:12px}
.anuime-pop__title{margin:0;font-size:17px;font-weight:650;line-height:1.35}
.anuime-pop__close{display:grid;width:44px;height:44px;flex:none;place-items:center;border:0;border-radius:var(--part-r-row);margin-inline-end:-12px;background:none;color:var(--part-mute);cursor:pointer}
.anuime-pop__close:hover{background:var(--part-hover);color:var(--part-hover-ink)}
.anuime-pop__body{margin-top:4px;color:var(--part-mute);font-size:16px;line-height:1.6}
.anuime-pop__sheet[data-character="kira"]{transition-duration:.24s}
.anuime-pop__sheet[data-character="mochi"]{padding:18px 24px 24px}
.anuime-pop__sheet[data-character="mochi"] .anuime-pop__title{font-weight:700}
.anuime-pop__sheet[data-character="atlas"]{border-top:4px solid var(--part-live)}
.anuime-pop__sheet[data-character="atlas"] .anuime-pop__title{font-family:var(--anuime-heading-font,inherit);font-size:20px;font-weight:700}
`;

/** A small panel beside its button. The page behind stays usable; a dialog is for when it should not. */
export function AnuimePopover({
  character = anuimeCharacter("kira"),
  recipe,
  trigger,
  title,
  children,
  className = "",
  ...props
}: AnuimePopoverProps) {
  const id = useId();
  const sheetRef = useRef<HTMLElement>(null);
  const { open, setOpen, close, rootRef, triggerRef } = useAnuimePopup<
    HTMLDivElement,
    HTMLButtonElement
  >();
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "popover");

  useEffect(() => {
    if (open) sheetRef.current?.focus();
  }, [open]);

  return (
    <>
      <AnuimeStyle name="popover" css={css} />
      <div
        {...props}
        ref={rootRef}
        {...anuimePart(resolved)}
        data-anuime-component="popover"
        className={`anuime-part anuime-pop ${className}`}
      >
        <button
          ref={triggerRef}
          type="button"
          data-character={resolved.structureSystem}
          aria-expanded={open}
          aria-controls={open ? id : undefined}
          onClick={() => setOpen(!open)}
          className="anuime-panel anuime-pop__trigger"
        >
          {trigger}
          <AnuimeIcon name="down" />
        </button>
        {open ? (
          <section
            ref={sheetRef}
            id={id}
            tabIndex={-1}
            aria-label={title}
            data-character={resolved.structureSystem}
            className="anuime-pop__sheet"
          >
            <div className="anuime-pop__head">
              <h2 className="anuime-pop__title">{title}</h2>
              <button
                type="button"
                aria-label="Close popover"
                onClick={close}
                className="anuime-pop__close"
              >
                <AnuimeIcon name="close" />
              </button>
            </div>
            <div className="anuime-pop__body">{children}</div>
          </section>
        ) : null}
      </div>
    </>
  );
}
