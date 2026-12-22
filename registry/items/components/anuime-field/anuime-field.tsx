"use client";

import {
  useEffect,
  useId,
  useRef,
  type FieldsetHTMLAttributes,
  type HTMLAttributes,
  type LabelHTMLAttributes,
  type ReactNode,
} from "react";

import { AnuimeBox, AnuimeFormStyle, AnuimeNote } from "@/lib/anuime-form-parts";
import { anuimePart } from "@/lib/anuime-parts";
import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";

type RecipeProps = { character?: AnuimeCharacter; recipe?: AnuimeRecipeV2 };
export type AnuimeFieldProps = HTMLAttributes<HTMLDivElement> &
  RecipeProps & {
    label?: ReactNode;
    /** The id of your control. Leave it out and the first control inside is used. */
    htmlFor?: string;
    description?: ReactNode;
    error?: ReactNode;
    required?: boolean;
  };

const css = `
.anuime-label__must{margin-inline-start:4px;color:var(--part-bad,var(--destructive))}
.anuime-set{display:grid;width:100%;min-width:0;max-width:28rem;gap:18px;margin:0;padding:24px}
.anuime-set__name{float:left;padding:0;font-size:17px;font-weight:650;line-height:1.35}
.anuime-set[data-character="mochi"]{padding:28px}
.anuime-set[data-character="atlas"] .anuime-set__name{font-family:var(--anuime-heading-font,inherit);font-size:21px;font-weight:700}
`;

/**
 * The label, the note and the error around any control. It ties them to the control for screen
 * readers. With nothing inside, it draws a plain text box.
 */
export function AnuimeField({
  character = anuimeCharacter("kira"),
  recipe,
  label = "Label",
  htmlFor,
  description,
  error,
  required,
  children,
  className = "",
  ...props
}: AnuimeFieldProps) {
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "field");
  const id = useId();
  const controlId = htmlFor ?? id;
  const noteId = `${id}-note`;
  const rootRef = useRef<HTMLDivElement>(null);
  const noted = Boolean(description || error);
  const wrong = Boolean(error);

  useEffect(() => {
    const control = rootRef.current?.querySelector(
      "input,select,textarea,button,[contenteditable=true]",
    );
    if (!control) return undefined;
    if (!control.id) control.id = controlId;
    if (!noted || control.hasAttribute("aria-describedby")) return undefined;
    control.setAttribute("aria-describedby", noteId);
    if (wrong) control.setAttribute("aria-invalid", "true");
    return () => {
      control.removeAttribute("aria-describedby");
      if (wrong) control.removeAttribute("aria-invalid");
    };
  }, [controlId, noteId, noted, wrong]);

  return (
    <>
      <AnuimeFormStyle name="field" css={css} />
      <div
        {...props}
        ref={rootRef}
        {...anuimePart(resolved)}
        data-anuime-component="field"
        className={`anuime-part anuime-field ${className}`}
      >
        <AnuimeLabel htmlFor={controlId} required={required}>
          {label}
        </AnuimeLabel>
        {children ?? (
          <AnuimeBox recipe={resolved} error={wrong}>
            <input id={controlId} required={required} className="anuime-box__input" />
          </AnuimeBox>
        )}
        <AnuimeNote id={noteId} hint={description} error={error} />
      </div>
    </>
  );
}

export function AnuimeLabel({
  required,
  children,
  className = "",
  ...props
}: LabelHTMLAttributes<HTMLLabelElement> & { required?: boolean }) {
  return (
    <label className={`anuime-field__label ${className}`} {...props}>
      {children}
      {required ? (
        <span aria-hidden="true" className="anuime-label__must">
          *
        </span>
      ) : null}
    </label>
  );
}

/** A named set of fields that belong together. */
export function AnuimeFieldset({
  character = anuimeCharacter("kira"),
  recipe,
  legend = "Field group",
  className = "",
  children,
  ...props
}: FieldsetHTMLAttributes<HTMLFieldSetElement> & RecipeProps & { legend?: ReactNode }) {
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "field");
  return (
    <>
      <AnuimeFormStyle name="field" css={css} />
      <fieldset
        {...props}
        {...anuimePart(resolved)}
        data-anuime-component="field-set"
        className={`anuime-part anuime-panel anuime-set ${className}`}
      >
        <legend className="anuime-set__name">{legend}</legend>
        {children}
      </fieldset>
    </>
  );
}

export const AnuimeFormField = AnuimeField;
