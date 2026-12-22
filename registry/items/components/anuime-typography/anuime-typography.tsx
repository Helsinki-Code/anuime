"use client";

import type { HTMLAttributes, ReactNode } from "react";

import { AnuimeStyle, anuimePart } from "@/lib/anuime-parts";
import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";

type TypographyProps = HTMLAttributes<HTMLElement> & {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  children?: ReactNode;
};

const css = `
.anuime-type{display:grid;gap:14px;color:var(--foreground)}
.anuime-type__heading{margin:0;color:var(--foreground);font-family:var(--anuime-heading-font,inherit);font-size:clamp(28px,4vw,38px);line-height:1.15;text-wrap:balance}
.anuime-type__text{max-width:62ch;margin:0;color:var(--part-mute);font-size:17px;line-height:1.65;text-wrap:pretty}
.anuime-type__lead{max-width:52ch;margin:0;color:var(--foreground);font-size:clamp(19px,2.4vw,22px);line-height:1.5;text-wrap:pretty}
.anuime-type__code{border-radius:5px;padding:2px 7px;background:var(--part-well);color:var(--foreground);font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:.9em;overflow-wrap:anywhere}
.anuime-type__heading[data-character="kira"]{font-weight:650;letter-spacing:-.025em}
.anuime-type__heading[data-character="mochi"]{font-weight:700;letter-spacing:-.01em}
.anuime-type__text[data-character="mochi"]{line-height:1.75}
.anuime-type__code[data-character="mochi"]{border-radius:10px;padding:3px 10px}
.anuime-type__heading[data-character="atlas"]{font-size:clamp(32px,4.6vw,44px);font-weight:700;line-height:1.05}
.anuime-type__code[data-character="atlas"]{border-radius:0;box-shadow:inset 0 -2px var(--input)}
`;

function typeMarks(character: AnuimeCharacter, recipe: AnuimeRecipeV2 | undefined) {
  return anuimePart(resolveAnuimeRecipe(recipe, character, "typography").recipe);
}
const typeStyle = <AnuimeStyle name="typography" css={css} />;

/** A heading with a paragraph under it. */
export function AnuimeTypography({
  character = anuimeCharacter("kira"),
  recipe,
  heading = "Character-driven typography",
  children,
  className = "",
  ...props
}: TypographyProps & { heading?: ReactNode }) {
  return (
    <>
      {typeStyle}
      <div
        {...props}
        {...typeMarks(character, recipe)}
        data-anuime-component="typography"
        className={`anuime-part anuime-type ${className}`}
      >
        <AnuimeHeading character={character} recipe={recipe}>
          {heading}
        </AnuimeHeading>
        <AnuimeText character={character} recipe={recipe}>
          {children}
        </AnuimeText>
      </div>
    </>
  );
}

export function AnuimeHeading({
  character = anuimeCharacter("kira"),
  recipe,
  children = "Heading",
  className = "",
  ...props
}: TypographyProps) {
  return (
    <>
      {typeStyle}
      <h2
        {...props}
        {...typeMarks(character, recipe)}
        className={`anuime-part anuime-type__heading ${className}`}
      >
        {children}
      </h2>
    </>
  );
}

export function AnuimeText({
  character = anuimeCharacter("kira"),
  recipe,
  children = "Body text",
  className = "",
  ...props
}: TypographyProps) {
  return (
    <>
      {typeStyle}
      <p
        {...props}
        {...typeMarks(character, recipe)}
        className={`anuime-part anuime-type__text ${className}`}
      >
        {children}
      </p>
    </>
  );
}

export function AnuimeLead({
  character = anuimeCharacter("kira"),
  recipe,
  children = "Lead text",
  className = "",
  ...props
}: TypographyProps) {
  return (
    <>
      {typeStyle}
      <p
        {...props}
        {...typeMarks(character, recipe)}
        className={`anuime-part anuime-type__lead ${className}`}
      >
        {children}
      </p>
    </>
  );
}

export function AnuimeCode({
  character = anuimeCharacter("kira"),
  recipe,
  children = "code",
  className = "",
  ...props
}: TypographyProps) {
  return (
    <>
      {typeStyle}
      <code
        {...props}
        {...typeMarks(character, recipe)}
        className={`anuime-part anuime-type__code ${className}`}
      >
        {children}
      </code>
    </>
  );
}
