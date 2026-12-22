"use client";

import { IconBookmark, IconBookmarkFilled, IconSearch, IconX } from "@tabler/icons-react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";

import { anuimeExtendedComponentNames } from "../../../registry/items/lib/anuime-recipe/anuime-recipe";
import { characterIds, type CharacterId } from "../../lib/anuime/characters";
import qualityData from "../../lib/anuime/component-quality.json";
import { conceptArt } from "../../lib/anuime/concept-art";
import { characterCanon } from "../../lib/anuime/universe";
import { heldLabel } from "../../lib/registry/held-items";
import { getRegistrySectionIdForType, type RegistryRouteItem } from "../../lib/registry/sections";
import { getCliAddCommand } from "../../lib/site-config";
import { useUniverse } from "../universe/universe-provider";
import { CompanionBust } from "./companion";
import { MiniTriptych } from "./mini-triptych";
import { inkStyle } from "./team-loop";

export type CatalogCard = RegistryRouteItem & { title: string; description: string };

export const moods = ["Calm", "Urgent", "Triumphant", "Cozy"] as const;
export type Mood = (typeof moods)[number];

const moodCopy: Record<Mood, string> = {
  Calm: "Steady inputs and layout that stay out of the way.",
  Urgent: "Alerts, dialogs and errors that need attention now.",
  Triumphant: "Success, progress and calls to action.",
  Cozy: "Cards, avatars, chips and friendly empty states.",
};

/** Which feeling a component serves, from its name and description. */
export function itemMood(item: Pick<CatalogCard, "name" | "title" | "description">): Mood {
  const value = `${item.name} ${item.title} ${item.description}`.toLowerCase();
  if (/alert|toast|dialog|error|destructive|warning|sonner|confirm/u.test(value)) return "Urgent";
  if (/success|progress|button|badge|reveal|meter|loader|celebrat/u.test(value))
    return "Triumphant";
  if (/card|avatar|chip|empty|pagination|carousel|tag|hover|tooltip|kbd|aspect/u.test(value))
    return "Cozy";
  return "Calm";
}

type QualityItem = { name: string; checks: Record<string, boolean>; status: string };
const qualityByName = new Map(
  (qualityData.items as QualityItem[]).map((item) => [item.name, item] as const),
);

/** The three stat pips on a card: A11y, Size (responsive layout) and Motion (reduced motion). */
export function qualityPips(name: string) {
  const item = qualityByName.get(name);
  return [
    { label: "A11y", title: "Accessibility and keyboard", ok: item?.checks.accessibility },
    { label: "Size", title: "Responsive layout", ok: item?.checks.responsive },
    { label: "Motion", title: "Reduced motion", ok: item?.checks.reducedMotion },
  ] as const;
}

const satchelKey = "anuime.satchel.v1";

function useSatchel() {
  const [saved, setSaved] = useState<string[]>([]);
  useEffect(() => {
    try {
      const value: unknown = JSON.parse(localStorage.getItem(satchelKey) ?? "[]");
      if (Array.isArray(value)) setSaved(value.filter((entry) => typeof entry === "string"));
    } catch {
      /* A broken value starts an empty satchel. */
    }
  }, []);
  const update = (next: string[]) => {
    setSaved(next);
    try {
      localStorage.setItem(satchelKey, JSON.stringify(next));
    } catch {
      /* Storage can be unavailable; the satchel still works for this visit. */
    }
  };
  return {
    saved,
    toggle: (name: string) =>
      update(saved.includes(name) ? saved.filter((entry) => entry !== name) : [...saved, name]),
    clear: () => update([]),
  };
}

/** Rank catalog items against a free-text question, best first. */
export function askCatalog(items: readonly CatalogCard[], question: string) {
  const words = question
    .toLowerCase()
    .split(/[^a-z0-9]+/u)
    .filter(
      (word) => word.length > 2 && !["the", "and", "with", "for", "want", "need"].includes(word),
    );
  if (words.length === 0) return [];
  return items
    .map((item) => {
      const title = item.title.toLowerCase();
      const body = `${item.name} ${item.description}`.toLowerCase();
      let score = 0;
      for (const word of words) {
        const stem = word.replace(/(ing|s)$/u, "");
        if (title.includes(stem)) score += 3;
        else if (body.includes(stem)) score += 1;
      }
      return { item, score };
    })
    .filter((entry) => entry.score > 0)
    .toSorted((a, b) => b.score - a.score || a.item.title.localeCompare(b.item.title))
    .map((entry) => entry.item);
}

export function ComponentsIndex({ items }: { items: CatalogCard[] }) {
  const { character, selectCharacter } = useUniverse();
  const [mood, setMood] = useState<Mood | null>(null);
  const [asking, setAsking] = useState(false);
  const satchel = useSatchel();
  const extended = useMemo(
    () => new Set(anuimeExtendedComponentNames.map((name) => `anuime-${name}`)),
    [],
  );
  const filtered = mood ? items.filter((item) => itemMood(item) === mood) : items;
  const savedItems = satchel.saved
    .map((name) => items.find((item) => item.name === name))
    .filter((item) => item !== undefined && !heldLabel(item.name)) as CatalogCard[];

  return (
    <div className="components-page" data-character={character} style={inkStyle(character)}>
      <div className="components-page-inner">
        <header className="components-head">
          <div>
            <p className="page-eyebrow">
              {items.length} components · {extended.size} extended · 3 worlds
            </p>
            <h1>Components</h1>
            <p className="components-lede">
              Every component ships in Kira, Mochi and Atlas. Pick a feeling, collect what you need
              in the Satchel, or ask {characterCanon[character].name} for it.
            </p>
          </div>
          <CompanionBust character={character} size={88} className="components-companion" />
        </header>

        <div className="components-toolbar">
          <div className="world-tabs" role="group" aria-label="Choose a world">
            {characterIds.map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={id === character}
                onClick={() => selectCharacter(id)}
                style={inkStyle(id)}
              >
                {characterCanon[id].name}
              </button>
            ))}
          </div>
          <button type="button" className="ask-trigger" onClick={() => setAsking(true)}>
            <IconSearch className="size-4" aria-hidden="true" />
            {conceptArt[character].ask}…
          </button>
        </div>

        <div className="mood-chips" role="group" aria-label="Filter by feeling">
          {moods.map((value) => (
            <button
              key={value}
              type="button"
              aria-pressed={mood === value}
              onClick={() => setMood(mood === value ? null : value)}
              title={moodCopy[value]}
            >
              {value}
            </button>
          ))}
          <span className="mood-count" aria-live="polite">
            Showing {filtered.length} of {items.length}
            {mood ? (
              <button type="button" onClick={() => setMood(null)}>
                Clear
              </button>
            ) : null}
          </span>
        </div>
        {mood ? <p className="mood-copy">{moodCopy[mood]}</p> : null}

        <ul className="trading-grid">
          {filtered.map((item) => (
            <li key={item.name}>
              <TradingCard
                item={item}
                saved={satchel.saved.includes(item.name)}
                onToggle={() => satchel.toggle(item.name)}
                beta={extended.has(item.name)}
              />
            </li>
          ))}
        </ul>
      </div>

      <Satchel items={savedItems} onRemove={satchel.toggle} onClear={satchel.clear} />
      {asking ? (
        <AskPalette items={items} character={character} onClose={() => setAsking(false)} />
      ) : null}
    </div>
  );
}

function TradingCard({
  item,
  saved,
  onToggle,
  beta,
}: {
  item: CatalogCard;
  saved: boolean;
  onToggle: () => void;
  beta: boolean;
}) {
  const held = heldLabel(item.name);
  return (
    <article className="trading-card" data-mood={itemMood(item)}>
      <div className="trading-card-art">
        <MiniTriptych itemName={item.name} title={item.title} />
      </div>
      <div className="trading-card-body">
        <div className="trading-card-meta">
          <span>{itemMood(item)}</span>
          <span>{held ?? (beta ? "Beta" : "Stable")}</span>
        </div>
        <h2>
          <Link
            to="/$section/$name"
            params={{ section: getRegistrySectionIdForType(item.type), name: item.name }}
            className="trading-card-link"
          >
            {item.title}
          </Link>
        </h2>
        <p>{item.description}</p>
        <ul className="trading-card-pips" aria-label="Quality">
          {qualityPips(item.name).map((pip) => (
            <li key={pip.label} title={pip.title} data-ok={pip.ok ? "" : undefined}>
              {pip.label}
            </li>
          ))}
        </ul>
      </div>
      {held ? null : (
        <button
          type="button"
          className="trading-card-save"
          aria-pressed={saved}
          aria-label={
            saved ? `Remove ${item.title} from the Satchel` : `Save ${item.title} to the Satchel`
          }
          onClick={onToggle}
        >
          {saved ? <IconBookmarkFilled className="size-4" /> : <IconBookmark className="size-4" />}
        </button>
      )}
    </article>
  );
}

function Satchel({
  items,
  onRemove,
  onClear,
}: {
  items: CatalogCard[];
  onRemove: (name: string) => void;
  onClear: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const command = getCliAddCommand(items.map((item) => item.name));
  return (
    <aside
      className="satchel"
      aria-label="Satchel"
      data-empty={items.length === 0 ? "" : undefined}
    >
      <span className="satchel-label">Satchel</span>
      {items.length === 0 ? (
        <span className="satchel-hint">Save cards with the bookmark to collect them here.</span>
      ) : (
        <ul className="satchel-items">
          {items.map((item) => (
            <li key={item.name}>
              <Link
                to="/$section/$name"
                params={{ section: getRegistrySectionIdForType(item.type), name: item.name }}
              >
                {item.title}
              </Link>
              <button
                type="button"
                aria-label={`Remove ${item.title}`}
                onClick={() => onRemove(item.name)}
              >
                <IconX className="size-3" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {items.length > 0 ? (
        <div className="satchel-actions">
          <button
            type="button"
            className="satchel-copy"
            onClick={() => {
              void navigator.clipboard?.writeText(command).then(() => {
                setCopied(true);
                setTimeout(() => setCopied(false), 1600);
              });
            }}
          >
            {copied ? "Copied" : `Copy install (${items.length})`}
          </button>
          <button type="button" className="satchel-clear" onClick={onClear}>
            Empty
          </button>
        </div>
      ) : null}
    </aside>
  );
}

function AskPalette({
  items,
  character: initial,
  onClose,
}: {
  items: CatalogCard[];
  character: CharacterId;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();
  const [voice, setVoice] = useState<CharacterId>(initial);
  const [question, setQuestion] = useState("");
  const [active, setActive] = useState(0);
  const results = askCatalog(items, question).slice(0, 3);
  const pick = results[Math.min(active, results.length - 1)];
  const name = characterCanon[voice].name;

  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) element.showModal?.();
    input.current?.focus();
  }, []);

  return (
    <dialog
      ref={dialog}
      className="ask-palette"
      style={inkStyle(voice)}
      data-character={voice}
      aria-label={`Ask ${name}`}
      onClose={onClose}
    >
      <div className="ask-palette-panel">
        <div className="ask-palette-top">
          <div className="world-tabs" role="group" aria-label="Who answers">
            {characterIds.map((id) => (
              <button
                key={id}
                type="button"
                aria-pressed={id === voice}
                onClick={() => setVoice(id)}
                style={inkStyle(id)}
              >
                {characterCanon[id].name}
              </button>
            ))}
          </div>
          <CompanionBust character={voice} size={44} />
        </div>
        <form
          className="ask-palette-form"
          onSubmit={(event) => {
            event.preventDefault();
            if (!pick) return;
            dialog.current?.close();
            void navigate({
              to: "/$section/$name",
              params: { section: getRegistrySectionIdForType(pick.type), name: pick.name },
            });
          }}
        >
          <label className="sr-only" htmlFor="ask-palette-input">
            Ask {name} for a component
          </label>
          <span className="ask-palette-prefix" aria-hidden="true">
            Ask {name}:
          </span>
          <input
            id="ask-palette-input"
            ref={input}
            value={question}
            placeholder="a table with sorting"
            onChange={(event) => {
              setQuestion(event.target.value);
              setActive(0);
            }}
            onKeyDown={(event) => {
              if (event.key === "ArrowDown") {
                event.preventDefault();
                setActive((value) => Math.min(value + 1, results.length - 1));
              }
              if (event.key === "ArrowUp") {
                event.preventDefault();
                setActive((value) => Math.max(value - 1, 0));
              }
            }}
            autoComplete="off"
          />
        </form>
        {results.length > 0 ? (
          <ul className="ask-palette-results">
            {results.map((item, index) => (
              <li key={item.name} data-active={index === active ? "" : undefined}>
                <Link
                  to="/$section/$name"
                  params={{ section: getRegistrySectionIdForType(item.type), name: item.name }}
                  onClick={() => dialog.current?.close()}
                  onMouseEnter={() => setActive(index)}
                >
                  <strong>{item.title}</strong>
                  <span>{item.description}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : null}
        <div className="ask-palette-reply" aria-live="polite">
          {pick ? (
            <>
              <p>
                You want the {pick.title}.{" "}
                {heldLabel(pick.name) ? `${heldLabel(pick.name)}.` : "Here’s the install."}
              </p>
              {heldLabel(pick.name) ? null : <code>{getCliAddCommand(pick.name)}</code>}
            </>
          ) : (
            <p>
              {question.trim()
                ? "Nothing matches that yet. Try a component name or a task."
                : `Tell ${name} what you are building.`}
            </p>
          )}
        </div>
        <button
          type="button"
          className="ask-palette-close"
          aria-label="Close"
          onClick={() => dialog.current?.close()}
        >
          <IconX className="size-4" />
        </button>
      </div>
    </dialog>
  );
}
