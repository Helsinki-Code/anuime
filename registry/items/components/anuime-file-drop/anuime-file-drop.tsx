"use client";

import { useId, useRef, useState } from "react";

import { AnuimeFormStyle, AnuimeNote } from "@/lib/anuime-form-parts";
import { AnuimeIcon, anuimePart } from "@/lib/anuime-parts";
import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";

export type AnuimeFileDropProps = {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  /** Names the field, such as "Attachments". */
  label: string;
  /** The line inside the drop area. Each character has their own by default. */
  prompt?: string;
  hint?: string;
  error?: string;
  /** File types to take, written as the browser's `accept`: ".pdf,image/*". */
  accept?: string;
  maxFiles?: number;
  /** The largest file to take, in bytes. */
  maxSize?: number;
  onFilesChange?: (files: File[]) => void;
  name?: string;
  id?: string;
  required?: boolean;
  disabled?: boolean;
  className?: string;
};

const css = `
.anuime-drop{display:grid;width:100%;max-width:32rem;gap:10px;color:var(--foreground);font-size:16px}
.anuime-drop__label{font-size:15px;font-weight:var(--part-weight)}
.anuime-drop__area{position:relative;display:grid;min-height:200px;align-content:center;justify-items:center;gap:4px;overflow:hidden;padding:20px;text-align:center}
.anuime-drop__area:has(:disabled){opacity:.5}
.anuime-drop__input{position:absolute;inset:0;width:100%;height:100%;opacity:0;cursor:pointer}
.anuime-drop__input:disabled{cursor:not-allowed}
.anuime-drop__area:has(:focus-visible){outline:2px solid var(--ring);outline-offset:3px}
.anuime-drop__prompt{font-size:17px;font-weight:var(--part-weight);overflow-wrap:anywhere}
.anuime-drop__help{color:var(--part-mute);font-size:15px}
.anuime-drop__area[data-character="kira"]{border:1.5px dashed var(--input);border-radius:8px}
.anuime-drop__area[data-character="kira"]::before{content:"";position:absolute;inset:0 auto 0 82%;width:1px;background:var(--border);transform:skewX(-17deg);transition:width .3s cubic-bezier(.2,.8,.2,1)}
.anuime-drop__area[data-character="kira"]:is(:hover,[data-over="true"])::before{width:6px;background:var(--ring)}
.anuime-drop__area[data-character="kira"][data-over="true"]{border-color:var(--ring)}
.anuime-drop__area[data-character="kira"] .anuime-part-icon{width:28px;height:28px;color:var(--part-ink)}
.anuime-drop__area[data-character="mochi"]{border-radius:28px}
.anuime-drop__bag{width:min(300px,100%);fill:none;stroke-linecap:round;transform-origin:50% 100%;transition:transform .4s var(--part-ease)}
.anuime-drop__area:hover .anuime-drop__bag{transform:scale(1.03,.96)}
.anuime-drop__area[data-over="true"] .anuime-drop__bag{transform:scale(1.06)}
.anuime-drop__strap{stroke:var(--anuime-accent,var(--accent));stroke-width:7}
.anuime-drop__body{fill:color-mix(in oklab,var(--accent) 7%,white);stroke:color-mix(in oklab,var(--accent) 70%,var(--input));stroke-width:3}
.anuime-drop__area[data-full="true"] .anuime-drop__body{fill:color-mix(in oklab,var(--accent) 22%,white)}
.anuime-drop__line{stroke:var(--accent-foreground);stroke-width:5}
.anuime-drop__blush{fill:var(--accent)}
.anuime-drop__mouth{fill:color-mix(in oklab,var(--accent) 45%,var(--accent-foreground));transform:scale(0);transform-origin:150px 128px;transition:transform .32s var(--part-ease)}
.anuime-drop__area[data-over="true"] .anuime-drop__mouth{transform:none}
.anuime-drop__area[data-over="true"] .anuime-drop__smile{opacity:0}
.anuime-drop__area[data-character="atlas"]{padding-top:0;background:var(--muted)}
.anuime-drop__area[data-character="atlas"][data-over="true"]{outline:3px solid var(--ring);outline-offset:-3px}
.anuime-drop__crane{width:min(100%,440px);margin-bottom:8px;fill:none;stroke:var(--anuime-border-strong,var(--input));stroke-width:2.5}
.anuime-drop__trolley{fill:var(--anuime-border-strong,var(--input))}
.anuime-drop__crate-face{fill:var(--card)}
.anuime-drop__claw{stroke-width:5;stroke-linecap:round}
.anuime-drop__hook,.anuime-drop__crate{transition:transform .5s var(--part-settle)}
.anuime-drop__area:is(:hover,[data-over="true"]) .anuime-drop__hook{transform:translateY(16px)}
.anuime-drop__area[data-full="true"] .anuime-drop__hook{transform:translateY(-14px)}
.anuime-drop__area[data-full="true"] .anuime-drop__crate{stroke:var(--ring);transform:translateY(-30px)}
.anuime-drop__area[data-character="atlas"] .anuime-drop__prompt{font-family:var(--anuime-heading-font,inherit);font-size:24px;font-weight:700}
.anuime-drop__files{display:grid;gap:4px;margin:0;padding:0;list-style:none}
.anuime-drop__file{display:flex;min-height:44px;align-items:center;gap:10px;border-radius:var(--part-r-row);padding-left:14px;background:var(--part-face);font-size:15px}
.anuime-drop__name{min-width:0;flex:1;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.anuime-drop__size{color:var(--part-mute);font-size:14px}
.anuime-drop__remove{display:grid;width:44px;height:44px;flex:none;place-items:center;border:0;border-radius:var(--part-r-row);padding:0;background:none;color:inherit;cursor:pointer}
.anuime-part .anuime-drop__remove:focus-visible{outline-offset:-4px}
.anuime-drop__remove .anuime-part-icon{width:16px;height:16px}
`;

const words = {
  kira: { empty: "Drop it here", full: "Held." },
  mochi: { empty: "Feed me files", full: "Nom! Thank you." },
  atlas: { empty: "Set it down here", full: "Got it." },
} as const;

/** 1536 becomes "1.5 KB". */
function fileSize(bytes: number) {
  const units = ["B", "KB", "MB", "GB"];
  const power = bytes < 1 ? 0 : Math.min(3, Math.floor(Math.log2(bytes) / 10));
  const amount = bytes / 1024 ** power;
  return `${power === 0 || amount >= 10 ? Math.round(amount) : amount.toFixed(1)} ${units[power]}`;
}

/** Does a file fit an `accept` list such as ".pdf,image/*"? Dropped files skip the browser's check. */
function fits(file: File, accept: string) {
  const type = file.type.toLowerCase();
  const name = file.name.toLowerCase();
  return accept
    .toLowerCase()
    .split(",")
    .map((rule) => rule.trim())
    .some((rule) => {
      if (rule.startsWith(".")) return name.endsWith(rule);
      if (rule.endsWith("/*")) return type.startsWith(rule.slice(0, -1));
      return type === rule;
    });
}

function MochiBag() {
  return (
    <svg aria-hidden="true" viewBox="0 0 300 190" className="anuime-drop__bag">
      <path className="anuime-drop__strap" d="M62 66C90 -8 210 -8 238 66" />
      <path
        className="anuime-drop__body"
        d="M150 34C226 34 282 76 284 122C286 168 236 184 150 184C64 184 14 168 16 122C18 76 74 34 150 34Z"
      />
      <path className="anuime-drop__line" d="M92 104q11 -12 22 0M186 104q11 -12 22 0" />
      <ellipse className="anuime-drop__blush" cx="80" cy="124" rx="13" ry="7" />
      <ellipse className="anuime-drop__blush" cx="220" cy="124" rx="13" ry="7" />
      <path className="anuime-drop__line anuime-drop__smile" d="M134 116q16 14 32 0" />
      <ellipse className="anuime-drop__mouth" cx="150" cy="128" rx="24" ry="20" />
    </svg>
  );
}

function Crane() {
  return (
    <svg aria-hidden="true" viewBox="0 0 420 200" className="anuime-drop__crane">
      <path d="M0 14H420V32H0ZM20 14L40 32L60 14L80 32L100 14L120 32L140 14L160 32L180 14L200 32L220 14L240 32L260 14L280 32L300 14L320 32L340 14L360 32L380 14L400 32" />
      <rect className="anuime-drop__trolley" x="180" y="32" width="60" height="16" />
      <g className="anuime-drop__hook">
        <path d="M210 32V62" />
        <path className="anuime-drop__claw" d="M210 62V74a11 11 0 1 1 -11 11" />
      </g>
      <g className="anuime-drop__crate">
        <path className="anuime-drop__crate-face" d="M158 146H262V196H158Z" />
        <path d="M158 146L262 196M262 146L158 196" />
        <path d="M158 146L210 108L262 146" />
      </g>
    </svg>
  );
}

/** Drop files, or tap to choose them. The files stay in the page until your form sends them. */
export function AnuimeFileDrop({
  character = anuimeCharacter("kira"),
  recipe,
  label,
  prompt,
  hint,
  error,
  accept,
  maxFiles = 1,
  maxSize = Number.POSITIVE_INFINITY,
  onFilesChange,
  name,
  id,
  required,
  disabled,
  className = "",
}: AnuimeFileDropProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const inputRef = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<File[]>([]);
  const [over, setOver] = useState(false);
  const [refused, setRefused] = useState("");
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "file-drop");
  const system = resolved.structureSystem;
  const full = files.length > 0;

  function hold(next: File[], problem = "") {
    setFiles(next);
    setRefused(problem);
    // Keep the real input in step, so a plain form sends exactly what the list shows.
    if (inputRef.current) {
      const transfer = new DataTransfer();
      for (const file of next) transfer.items.add(file);
      inputRef.current.files = transfer.files;
    }
    onFilesChange?.(next);
  }

  function take(list: FileList) {
    const problems: string[] = [];
    const good = Array.from(list).filter((file) => {
      if (accept && !fits(file, accept)) problems.push(`${file.name} is not a type this takes.`);
      else if (file.size > maxSize) {
        problems.push(`${file.name} is larger than ${fileSize(maxSize)}.`);
      } else return true;
      return false;
    });
    const same = (a: File, b: File) =>
      a.name === b.name && a.size === b.size && a.lastModified === b.lastModified;
    const together =
      maxFiles === 1
        ? good.length
          ? good
          : files
        : [...files, ...good.filter((file) => !files.some((held) => same(held, file)))];
    if (together.length > maxFiles) {
      problems.push(`Only ${maxFiles} ${maxFiles === 1 ? "file fits" : "files fit"}.`);
    }
    hold(together.slice(0, maxFiles), problems.join(" "));
  }

  const help =
    hint ??
    (maxFiles === 1 ? "Or tap to choose one." : `Or tap to choose. Up to ${maxFiles} files.`);
  const problem = error || refused;
  return (
    <>
      <AnuimeFormStyle name="file-drop" css={css} />
      <div
        {...anuimePart(resolved)}
        data-anuime-component="file-drop"
        className={`anuime-part anuime-drop ${className}`}
      >
        <label htmlFor={inputId} className="anuime-drop__label">
          {label}
        </label>
        <div
          className="anuime-drop__area"
          data-character={system}
          data-over={over || undefined}
          data-full={full || undefined}
          onDragOver={(event) => {
            event.preventDefault();
            if (!disabled) setOver(true);
          }}
          onDragLeave={() => setOver(false)}
          onDrop={(event) => {
            event.preventDefault();
            setOver(false);
            if (!disabled && event.dataTransfer.files.length) take(event.dataTransfer.files);
          }}
        >
          <input
            ref={inputRef}
            id={inputId}
            type="file"
            name={name}
            accept={accept}
            multiple={maxFiles > 1}
            required={required}
            disabled={disabled}
            aria-describedby={`${inputId}-help ${inputId}-note`}
            aria-invalid={problem ? true : undefined}
            className="anuime-drop__input"
            onChange={(event) => {
              // Closing the browser's file window without choosing empties the input. Keep the list.
              if (event.target.files?.length) take(event.target.files);
              else hold(files);
            }}
          />
          {system === "kira" ? <AnuimeIcon name="upload" /> : null}
          {system === "mochi" ? <MochiBag /> : null}
          {system === "atlas" ? <Crane /> : null}
          <span className="anuime-drop__prompt" aria-live="polite">
            {full ? words[system].full : (prompt ?? words[system].empty)}
          </span>
          <span id={`${inputId}-help`} className="anuime-drop__help">
            {help}
          </span>
        </div>
        {full ? (
          <ul className="anuime-drop__files" aria-label={`${label}: chosen`}>
            {files.map((file) => (
              <li key={`${file.name}-${file.size}`} className="anuime-drop__file">
                <span className="anuime-drop__name">{file.name}</span>
                <span className="anuime-drop__size">{fileSize(file.size)}</span>
                <button
                  type="button"
                  aria-label={`Remove ${file.name}`}
                  disabled={disabled}
                  className="anuime-drop__remove"
                  onClick={() => {
                    hold(files.filter((other) => other !== file));
                    inputRef.current?.focus();
                  }}
                >
                  <AnuimeIcon name="close" />
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        <AnuimeNote id={`${inputId}-note`} error={problem} live />
      </div>
    </>
  );
}
