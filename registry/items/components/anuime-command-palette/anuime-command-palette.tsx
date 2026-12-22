"use client";

import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type HTMLAttributes,
  type KeyboardEvent,
} from "react";

import {
  AnuimeOverlay,
  useAnuimeOverlay,
  type AnuimeOverlayState,
} from "@/lib/anuime-overlay-parts";
import { AnuimeIcon, AnuimeStyle } from "@/lib/anuime-parts";
import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";

export type AnuimeCommand = {
  id: string;
  label: string;
  group?: string;
  shortcut?: string;
  onSelect?: () => void;
};
type AnuimeCommandPaletteOwnProps = AnuimeOverlayState & {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  commands: AnuimeCommand[];
  /** A letter that opens it with Ctrl or Command, such as `k`. */
  hotkey?: string;
  placeholder?: string;
  /** Added to the root element's classes. */
  className?: string;
};
export type AnuimeCommandPaletteProps = AnuimeCommandPaletteOwnProps &
  Omit<HTMLAttributes<HTMLDialogElement>, keyof AnuimeCommandPaletteOwnProps>;

const css = `
.anuime-command__find{position:relative;display:flex;align-items:center;gap:12px;padding:0 14px;color:var(--part-mute)}
.anuime-command__input{width:100%;min-height:52px;border:0;padding:0;background:none;color:var(--foreground);font:inherit;font-size:17px}
.anuime-command__input::placeholder{color:var(--part-mute);opacity:1}
.anuime-part .anuime-command__input:focus-visible{outline:0}
.anuime-command__find:focus-within{box-shadow:inset 0 -2px var(--ring)}
.anuime-command__list{display:grid;max-height:min(50vh,22rem);margin:0;overflow-y:auto;padding:10px 0 0;list-style:none}
.anuime-command__item{display:flex;min-height:46px;align-items:center;gap:12px;border-radius:var(--part-r-row);padding:4px 14px;cursor:pointer}
.anuime-command__item[aria-selected="true"]{background:var(--part-hover);color:var(--part-hover-ink)}
.anuime-command__item[data-character="mochi"][aria-selected="true"]{box-shadow:inset 0 0 0 1.5px var(--ring)}
.anuime-command__group{margin-inline-start:auto;color:var(--part-mute);font-size:14px}
.anuime-command__item[aria-selected="true"] .anuime-command__group{color:inherit}
.anuime-command__key{min-width:26px;border-radius:4px;padding:2px 7px;background:var(--part-well);color:var(--part-mute);font:inherit;font-size:13px;text-align:center}
.anuime-command__key[data-character="mochi"]{border-radius:99px;padding:3px 10px;font-weight:700}
.anuime-command__key[data-character="atlas"]{border-radius:0;font-weight:600}
.anuime-command__none{margin:0;padding:18px 14px;color:var(--part-mute)}
.anuime-command__find[data-character="kira"]{border-bottom:1px solid var(--border)}
.anuime-command__find[data-character="mochi"]{border-radius:26px;background:var(--part-well)}
.anuime-command__find[data-character="atlas"]{background:var(--part-face)}
.anuime-command__list[data-character="atlas"]{gap:2px}
.anuime-command__item[data-character="atlas"]:not([aria-selected="true"]){background:var(--card)}
.anuime-command__item[data-character="atlas"]{font-weight:600}
`;

const none = {
  kira: "Not a command.",
  mochi: "Ooh, I don't know that one yet.",
  atlas: "Not yet.",
} as const;

/** Type what you want, choose with the arrow keys, and press Enter. */
export function AnuimeCommandPalette({
  character = anuimeCharacter("kira"),
  recipe,
  commands,
  triggerLabel = "Open command palette",
  open,
  onOpenChange,
  hotkey,
  placeholder = "Type a command",
  className = "",
  ...props
}: AnuimeCommandPaletteProps) {
  const id = useId();
  const listRef = useRef<HTMLUListElement>(null);
  const [query, setQuery] = useState("");
  const [at, setAt] = useState(0);
  const overlay = useAnuimeOverlay({ open, onOpenChange });
  const { show } = overlay;
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character, "command-palette");
  const system = resolved.structureSystem;
  const results = useMemo(
    () =>
      commands.filter((command) =>
        `${command.group ?? ""} ${command.label}`.toLowerCase().includes(query.toLowerCase()),
      ),
    [commands, query],
  );

  useEffect(() => {
    if (!hotkey) return undefined;
    const pressed = (event: globalThis.KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== hotkey) return;
      event.preventDefault();
      show();
    };
    document.addEventListener("keydown", pressed);
    return () => document.removeEventListener("keydown", pressed);
  }, [hotkey, show]);

  const point = (next: number) => {
    setAt(next);
    listRef.current?.children[next]?.scrollIntoView({ block: "nearest" });
  };
  const run = (command: AnuimeCommand | undefined) => {
    if (!command) return;
    overlay.hide();
    command.onSelect?.();
  };
  const move = (event: KeyboardEvent) => {
    const steps: Record<string, number> = { ArrowDown: at + 1, ArrowUp: at - 1 + results.length };
    const step = steps[event.key];
    if (step !== undefined && results.length > 0) {
      event.preventDefault();
      point(step % results.length);
    }
    if (event.key === "Enter") {
      event.preventDefault();
      run(results[at]);
    }
  };

  return (
    <>
      <AnuimeStyle name="command-palette" css={css} />
      <AnuimeOverlay
        aria-label="Command palette"
        {...props}
        part={resolved}
        character={character}
        recipe={recipe}
        name="command-palette"
        place="top"
        window={overlay}
        triggerLabel={triggerLabel}
        triggerVariant="secondary"
        triggerExtra={
          hotkey ? (
            <kbd data-character={system} className="anuime-command__key">
              Ctrl {hotkey.toUpperCase()}
            </kbd>
          ) : null
        }
        open={open}
        onOpenChange={(next) => {
          if (!next) {
            setQuery("");
            setAt(0);
          }
          onOpenChange?.(next);
        }}
        className={className}
      >
        <div data-character={system} className="anuime-command__find">
          <AnuimeIcon name="search" />
          <input
            role="combobox"
            aria-label="Search commands"
            aria-expanded={results.length > 0}
            aria-controls={`${id}-list`}
            aria-activedescendant={results[at] ? `${id}-${results[at].id}` : undefined}
            aria-autocomplete="list"
            autoComplete="off"
            value={query}
            placeholder={placeholder}
            className="anuime-command__input"
            onKeyDown={move}
            onChange={(event) => {
              setQuery(event.target.value);
              setAt(0);
            }}
          />
        </div>
        <ul
          ref={listRef}
          id={`${id}-list`}
          role="listbox"
          aria-label="Commands"
          data-character={system}
          className="anuime-command__list"
        >
          {results.map((command, index) => (
            // The input keeps focus and reads out the row it points at.
            <li
              key={command.id}
              id={`${id}-${command.id}`}
              role="option"
              aria-selected={index === at}
              data-character={system}
              className="anuime-command__item"
              onPointerDown={(event) => event.preventDefault()}
              onPointerMove={() => setAt(index)}
              onClick={() => run(command)}
              onKeyDown={(event) => {
                if (event.key === "Enter") run(command);
              }}
            >
              {command.label}
              {command.group ? (
                <span className="anuime-command__group">{command.group}</span>
              ) : null}
              {command.shortcut ? (
                <kbd data-character={system} className="anuime-command__key">
                  {command.shortcut}
                </kbd>
              ) : null}
            </li>
          ))}
        </ul>
        <p aria-live="polite" className={results.length ? "sr-only" : "anuime-command__none"}>
          {results.length ? `${results.length} commands` : none[system]}
        </p>
      </AnuimeOverlay>
    </>
  );
}
