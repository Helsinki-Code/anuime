"use client";

import { useId, useRef, useState } from "react";

import { AnuimeBox, AnuimeFormField } from "@/lib/anuime-form-parts";
import { AnuimeIcon } from "@/lib/anuime-parts";
import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";

export type AnuimeTagInputProps = {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  label: string;
  hint?: string;
  error?: string;
  placeholder?: string;
  value?: string[];
  defaultValue?: string[];
  onValueChange?: (tags: string[]) => void;
  /** The most tags it will take. */
  maxTags?: number;
  /** Sends one value per tag with a form. */
  name?: string;
  id?: string;
  disabled?: boolean;
};

const css = `
.anuime-tags{flex-wrap:wrap;gap:8px;min-height:62px;padding:8px}
.anuime-tags[data-character="mochi"]{border-radius:30px;padding:9px}
.anuime-tags__list{display:contents;list-style:none}
.anuime-tags__tag{display:inline-flex;max-width:100%;min-height:42px;align-items:center;padding-left:14px;border-radius:5px;font-size:15px}
.anuime-tags__word{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.anuime-tags__tag[data-character="kira"]{background:color-mix(in oklab,var(--accent) 20%,transparent)}
.anuime-tags__tag[data-character="mochi"]{padding-left:18px;border-radius:99px;background:var(--accent);color:var(--accent-foreground);font-weight:700;transition:transform .35s var(--part-ease)}
.anuime-tags__tag[data-character="mochi"][data-tone="1"]{background:var(--anuime-secondary-accent,var(--accent))}
.anuime-tags__tag[data-character="mochi"][data-tone="2"]{background:color-mix(in oklab,var(--accent) 42%,white)}
.anuime-tags__tag[data-character="atlas"]{gap:9px;border-radius:0;background:var(--anuime-subtle-hover,var(--card));clip-path:polygon(9px 0,100% 0,100% 100%,9px 100%,0 calc(100% - 9px),0 9px);font-weight:600}
.anuime-tags__tag[data-character="atlas"]::before{content:"";width:8px;height:8px;flex:none;border-radius:50%;background:var(--muted)}
@starting-style{.anuime-tags__tag[data-character="mochi"]{transform:scale(.6)}}
.anuime-tags__remove{display:grid;width:40px;height:42px;flex:none;place-items:center;border:0;border-radius:var(--part-r-row);padding:0;background:none;color:inherit;cursor:pointer}
.anuime-part .anuime-tags__remove:focus-visible{outline-color:currentColor;outline-offset:-5px}
.anuime-tags__remove .anuime-part-icon{width:15px;height:15px}
.anuime-tags__remove[data-character="kira"]:hover{color:var(--part-ink)}
.anuime-tags__remove[data-character="atlas"]:hover{background:var(--destructive);color:var(--destructive-foreground)}
.anuime-tags__input{width:auto;min-width:130px;min-height:42px;flex:1;padding:0 8px}
.anuime-tags__status{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}
`;

/** Words you type and press Enter or comma to keep. Backspace on an empty field takes the last one. */
export function AnuimeTagInput({
  character = anuimeCharacter("kira"),
  recipe,
  label,
  hint,
  error,
  placeholder = "Add, then Enter",
  value,
  defaultValue = [],
  onValueChange,
  maxTags = Number.POSITIVE_INFINITY,
  name,
  id,
  disabled,
}: AnuimeTagInputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const noteId = `${inputId}-note`;
  const inputRef = useRef<HTMLInputElement>(null);
  const [kept, setKept] = useState(defaultValue);
  const [draft, setDraft] = useState("");
  const [status, setStatus] = useState("");
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "tag-input");
  const system = resolved.structureSystem;
  const tags = value ?? kept;
  const full = tags.length >= maxTags;

  function update(next: string[], message: string) {
    setKept(next);
    setStatus(message);
    onValueChange?.(next);
  }
  function add(text: string) {
    const fresh = [...new Set(text.split(",").map((word) => word.trim()))]
      .filter((word) => word && !tags.includes(word))
      .slice(0, maxTags - tags.length);
    if (fresh.length) update([...tags, ...fresh], `${fresh.join(", ")} added.`);
    setDraft("");
  }
  function remove(tag: string) {
    update(
      tags.filter((other) => other !== tag),
      `${tag} removed.`,
    );
    inputRef.current?.focus();
  }

  return (
    <AnuimeFormField
      recipe={resolved}
      name="tag-input"
      css={css}
      label={label}
      htmlFor={inputId}
      hint={hint}
      error={error}
      noteId={noteId}
      wide
    >
      <AnuimeBox recipe={resolved} error={Boolean(error)} className="anuime-tags">
        <span role="list" className="anuime-tags__list" aria-label={`${label}: added`}>
          {tags.map((tag, index) => (
            <span
              role="listitem"
              key={tag}
              className="anuime-tags__tag"
              data-character={system}
              data-tone={index % 3}
            >
              <span className="anuime-tags__word">{tag}</span>
              <button
                type="button"
                aria-label={`Remove ${tag}`}
                disabled={disabled}
                data-character={system}
                className="anuime-tags__remove"
                onClick={() => remove(tag)}
              >
                <AnuimeIcon name="close" />
              </button>
              {name ? <input type="hidden" name={name} value={tag} disabled={disabled} /> : null}
            </span>
          ))}
        </span>
        <input
          ref={inputRef}
          id={inputId}
          value={draft}
          disabled={disabled}
          readOnly={full}
          placeholder={full ? "" : placeholder}
          autoComplete="off"
          aria-invalid={error ? true : undefined}
          aria-describedby={hint || error ? noteId : undefined}
          className="anuime-box__input anuime-tags__input"
          onChange={(event) => {
            // Phone keyboards do not always send a key press for the comma.
            if (event.target.value.includes(",")) add(event.target.value);
            else setDraft(event.target.value);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.nativeEvent.isComposing && draft.trim()) {
              event.preventDefault();
              add(draft);
            } else if (event.key === "Backspace" && !draft && tags.length) {
              remove(tags[tags.length - 1]);
            }
          }}
        />
        <span className="anuime-tags__status" aria-live="polite">
          {status}
        </span>
      </AnuimeBox>
    </AnuimeFormField>
  );
}
