import { useId, useState } from "react";

import { CharacterThemeSurface } from "@/components/anuime-v2/system-preview";
import { AnuimeAlert } from "@/components/ui/anuime-alert";
import { AnuimeAvatar } from "@/components/ui/anuime-avatar";
import { AnuimeBadge } from "@/components/ui/anuime-badge";
import { AnuimeButton } from "@/components/ui/anuime-button";
import { AnuimeCard } from "@/components/ui/anuime-card";
import { AnuimeEmptyState } from "@/components/ui/anuime-empty-state";
import { AnuimeInput } from "@/components/ui/anuime-input";
import { AnuimeProgress } from "@/components/ui/anuime-progress";
import { AnuimeSkeleton } from "@/components/ui/anuime-skeleton";
import { AnuimeSwitch } from "@/components/ui/anuime-switch";
import { AnuimeTextarea } from "@/components/ui/anuime-textarea";
import type { CharacterId } from "@/lib/anuime/characters";
import type { ProBlock, ProScreen } from "@/lib/anuime/pro-screens";

function Block({ block, character }: { block: ProBlock; character: CharacterId }) {
  const id = useId();
  const [done, setDone] = useState(false);
  const [choice, setChoice] = useState(block.kind === "choices" ? block.selected : 0);
  const [chat, setChat] = useState(block.kind === "chat" ? block.messages : []);
  const [draft, setDraft] = useState("");
  switch (block.kind) {
    case "heading":
      return (
        <header className="pro-heading">
          {block.eyebrow && <p className="pro-eyebrow">{block.eyebrow}</p>}
          <h3>{block.title}</h3>
          {block.text && <p>{block.text}</p>}
        </header>
      );
    case "form":
      return done ? (
        <AnuimeAlert character={character} tone="success" title={block.success} />
      ) : (
        <form
          className="pro-form"
          onSubmit={(event) => {
            event.preventDefault();
            setDone(true);
          }}
        >
          {block.fields.map((field) =>
            field.textarea ? (
              <AnuimeTextarea
                key={field.label}
                character={character}
                label={field.label}
                hint={field.hint}
                defaultValue={field.value}
              />
            ) : (
              <AnuimeInput
                key={field.label}
                character={character}
                label={field.label}
                type={field.type ?? "text"}
                hint={field.hint}
                defaultValue={field.value}
              />
            ),
          )}
          <div className="pro-actions">
            <AnuimeButton character={character} type="submit">
              {block.submit}
            </AnuimeButton>
            {block.secondary && (
              <AnuimeButton character={character} type="button" variant="secondary">
                {block.secondary}
              </AnuimeButton>
            )}
          </div>
        </form>
      );
    case "stats":
      return (
        <dl className="pro-stats">
          {block.items.map((item) => (
            <div key={item.label}>
              <dt>{item.label}</dt>
              <dd>
                {item.value}
                {item.trend && <small>{item.trend}</small>}
              </dd>
            </div>
          ))}
        </dl>
      );
    case "list":
      return (
        <ul className="pro-list">
          {block.items.map((item) => (
            <li key={item.title}>
              <span>
                <strong>{item.title}</strong>
                {item.meta && <small>{item.meta}</small>}
              </span>
              {item.badge && (
                <AnuimeBadge character={character} tone={item.tone ?? "neutral"}>
                  {item.badge}
                </AnuimeBadge>
              )}
            </li>
          ))}
        </ul>
      );
    case "cards":
      return (
        <div className="pro-cards">
          {block.items.map((item) => (
            <AnuimeCard
              key={item.title}
              character={character}
              eyebrow={item.eyebrow}
              title={item.title}
              description={item.description}
              action={
                item.action ? (
                  <AnuimeButton character={character} variant="secondary">
                    {item.action}
                  </AnuimeButton>
                ) : undefined
              }
            />
          ))}
        </div>
      );
    case "toggles":
      return (
        <div className="pro-stack">
          {block.items.map((item) => (
            <AnuimeSwitch
              key={item.label}
              character={character}
              label={item.label}
              description={item.description}
              defaultChecked={item.on}
            />
          ))}
        </div>
      );
    case "choices":
      return (
        <fieldset className="pro-choices">
          <legend>{block.label}</legend>
          {block.options.map((option, index) => (
            <AnuimeButton
              key={option}
              character={character}
              type="button"
              variant={choice === index ? "primary" : "secondary"}
              aria-pressed={choice === index}
              onClick={() => setChoice(index)}
            >
              {option}
            </AnuimeButton>
          ))}
        </fieldset>
      );
    case "progress":
      return <AnuimeProgress character={character} label={block.label} value={block.value} />;
    case "alert":
      return (
        <AnuimeAlert
          character={character}
          tone={block.tone}
          title={block.title}
          description={block.text}
        />
      );
    case "empty":
      return (
        <AnuimeEmptyState
          character={character}
          title={block.title}
          description={block.text}
          action={<AnuimeButton character={character}>{block.action}</AnuimeButton>}
        />
      );
    case "skeleton":
      return <AnuimeSkeleton character={character} label={block.label} lines={block.lines} />;
    case "chat":
      return (
        <div className="pro-chat">
          <ol aria-live="polite">
            {chat.map((message, index) => (
              <li key={`${message.from}-${index}`} data-from={message.from}>
                {message.text}
              </li>
            ))}
          </ol>
          <form
            className="pro-actions"
            onSubmit={(event) => {
              event.preventDefault();
              const text = draft.trim();
              if (!text) return;
              setChat((list) => [
                ...list,
                { from: "you", text },
                {
                  from: "assistant",
                  text: "Here is a sample answer. Connect your model to make it real.",
                },
              ]);
              setDraft("");
            }}
          >
            <AnuimeInput
              id={`${id}-chat`}
              character={character}
              label="Message"
              placeholder={block.placeholder}
              value={draft}
              onChange={(event) => setDraft(event.target.value)}
            />
            <AnuimeButton character={character} type="submit" disabled={!draft.trim()}>
              Send
            </AnuimeButton>
          </form>
        </div>
      );
    case "actions":
      return (
        <div className="pro-actions">
          <AnuimeButton character={character}>{block.primary}</AnuimeButton>
          {block.secondary && (
            <AnuimeButton character={character} variant="secondary">
              {block.secondary}
            </AnuimeButton>
          )}
        </div>
      );
    case "people":
      return (
        <ul className="pro-list">
          {block.items.map((person) => (
            <li key={person.name}>
              <span className="pro-person">
                <AnuimeAvatar
                  character={character}
                  fallback={person.name
                    .split(" ")
                    .map((part) => part[0])
                    .join("")}
                  status={person.status}
                  alt={person.name}
                />
                <span>
                  <strong>{person.name}</strong>
                  <small>{person.role}</small>
                </span>
              </span>
            </li>
          ))}
        </ul>
      );
    default:
      return null;
  }
}

/** One Pro screen in one character system. */
export function ProScreenView({
  screen,
  character,
  mode = "dark",
}: {
  screen: ProScreen;
  character: CharacterId;
  mode?: "light" | "dark";
}) {
  return (
    <CharacterThemeSurface character={character} mode={mode} className="pro-screen">
      <p className="pro-eyebrow">
        {screen.collection} · {screen.title}
      </p>
      {screen.blocks.map((block, index) => (
        <Block key={`${block.kind}-${index}`} block={block} character={character} />
      ))}
    </CharacterThemeSurface>
  );
}
