"use client";

import { useId, type InputHTMLAttributes } from "react";

import { AnuimeBox, AnuimeFormField } from "@/lib/anuime-form-parts";
import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";

export type AnuimeInputProps = InputHTMLAttributes<HTMLInputElement> & {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  label: string;
  hint?: string;
  error?: string;
};

export function AnuimeInput({
  character = anuimeCharacter("kira"),
  recipe,
  label,
  hint,
  error,
  id,
  className = "",
  ...props
}: AnuimeInputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const noteId = `${inputId}-note`;
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "input");
  return (
    <AnuimeFormField
      recipe={resolved}
      name="input"
      label={label}
      htmlFor={inputId}
      hint={hint}
      error={error}
      noteId={noteId}
    >
      <AnuimeBox recipe={resolved} error={Boolean(error)}>
        <input
          id={inputId}
          aria-invalid={error ? true : undefined}
          aria-describedby={hint || error ? noteId : undefined}
          className={`anuime-box__input ${className}`}
          {...props}
        />
      </AnuimeBox>
    </AnuimeFormField>
  );
}
