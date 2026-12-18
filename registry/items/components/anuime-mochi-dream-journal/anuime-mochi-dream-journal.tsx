"use client";

import { useId, useState } from "react";
import type { FormEvent } from "react";

export type AnuimeMochiDreamJournalEntry = {
  id: string;
  text: string;
  mood: "calm" | "bright" | "wistful";
};

export type AnuimeMochiDreamJournalProps = {
  title?: string;
  entries?: AnuimeMochiDreamJournalEntry[];
  defaultEntries?: AnuimeMochiDreamJournalEntry[];
  onAdd?: (entry: AnuimeMochiDreamJournalEntry) => void;
  className?: string;
};

const moods = { calm: "☾", bright: "✦", wistful: "❀" } as const;
const moodOptions: AnuimeMochiDreamJournalEntry["mood"][] = ["calm", "bright", "wistful"];
const starter: AnuimeMochiDreamJournalEntry[] = [
  { id: "1", text: "The lanterns hummed a song I almost remembered.", mood: "wistful" },
  { id: "2", text: "Shipped the onboarding flow. It felt light.", mood: "bright" },
];

/** A small journal: write a line, pick a mood, keep it. Controlled or uncontrolled. */
export function AnuimeMochiDreamJournal({
  title = "Dream journal",
  entries,
  defaultEntries = starter,
  onAdd,
  className = "",
}: AnuimeMochiDreamJournalProps) {
  const [internal, setInternal] = useState(defaultEntries);
  const [text, setText] = useState("");
  const [mood, setMood] = useState<AnuimeMochiDreamJournalEntry["mood"]>("calm");
  const list = entries ?? internal;
  const id = useId();
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const value = text.trim();
    if (!value) return;
    const entry = { id: `${Date.now()}`, text: value, mood };
    if (!entries) setInternal((current) => [entry, ...current]);
    onAdd?.(entry);
    setText("");
  };
  return (
    <section
      data-character="mochi"
      aria-labelledby={`${id}-title`}
      className={`grid w-full max-w-md gap-4 rounded-3xl border border-[var(--anuime-border-strong,var(--border))] bg-[var(--anuime-surface,var(--background))] p-5 ${className}`}
    >
      <h3 id={`${id}-title`} className="text-lg font-semibold">
        {title}
      </h3>
      <form onSubmit={submit} className="grid gap-3">
        <label htmlFor={`${id}-text`} className="sr-only">
          New entry
        </label>
        <textarea
          id={`${id}-text`}
          value={text}
          onChange={(event) => setText(event.target.value)}
          rows={2}
          maxLength={280}
          placeholder="What did you dream of?"
          className="resize-none rounded-2xl border border-[var(--anuime-border-strong,var(--border))] bg-transparent p-3 text-sm outline-none focus-visible:ring-2 focus-visible:ring-[var(--anuime-accent,var(--ring))]"
        />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <fieldset className="flex gap-1">
            <legend className="sr-only">Mood</legend>
            {moodOptions.map((option) => (
              <label
                key={option}
                className="cursor-pointer rounded-full border border-transparent px-3 py-1 text-xs has-checked:border-[var(--anuime-accent,var(--primary))] has-checked:bg-[var(--anuime-secondary,var(--muted))] has-focus-visible:ring-2 has-focus-visible:ring-[var(--anuime-accent,var(--ring))]"
              >
                <input
                  type="radio"
                  name={`${id}-mood`}
                  value={option}
                  checked={mood === option}
                  onChange={() => setMood(option)}
                  className="sr-only"
                />
                <span aria-hidden="true">{moods[option]}</span> {option}
              </label>
            ))}
          </fieldset>
          <button
            type="submit"
            disabled={!text.trim()}
            className="min-h-9 rounded-full bg-primary px-4 text-sm font-semibold text-primary-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--anuime-accent,var(--ring))] disabled:opacity-50"
          >
            Keep it
          </button>
        </div>
      </form>
      {list.length === 0 ? (
        <p className="text-sm text-muted-foreground">No entries yet. Your first dream goes here.</p>
      ) : (
        <ol className="grid gap-2" aria-live="polite">
          {list.map((entry) => (
            <li
              key={entry.id}
              className="flex gap-3 rounded-2xl bg-[var(--anuime-secondary,var(--muted))] p-3 text-sm"
            >
              <span aria-label={entry.mood}>{moods[entry.mood]}</span>
              <span>{entry.text}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
