import { Link } from "@tanstack/react-router";
import { Fragment } from "react";
import type { ReactNode } from "react";

import { characterBibles, characterCanon } from "@/lib/anuime/universe";
import type { CharacterId } from "@/lib/anuime/universe";

function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <p className="font-mono text-xs tracking-[0.18em] text-muted-foreground uppercase">
      {children}
    </p>
  );
}

function Block({
  id,
  eyebrow,
  title,
  lead,
  children,
}: {
  id: string;
  eyebrow: string;
  title: string;
  lead?: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={id}
      className="grid gap-8 border-t py-12 lg:grid-cols-[0.72fr_1.28fr]"
    >
      <div>
        <Eyebrow>{eyebrow}</Eyebrow>
        <h3 id={id} className="mt-3 text-2xl font-semibold text-balance">
          {title}
        </h3>
        {lead ? <p className="mt-3 leading-7 text-muted-foreground">{lead}</p> : null}
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

function Table({
  head,
  rows,
}: {
  head: readonly string[];
  rows: readonly (readonly ReactNode[])[];
}) {
  return (
    <div className="overflow-x-auto border">
      <table className="w-full text-left text-sm">
        <thead className="bg-muted/50">
          <tr>
            {head.map((cell) => (
              <th key={cell} scope="col" className="px-4 py-3 font-semibold">
                {cell}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, rowIndex) => (
            // Rows are static bible data; their order never changes.
            // eslint-disable-next-line react/no-array-index-key
            <tr key={rowIndex} className="border-t align-top">
              {row.map((cell, cellIndex) =>
                cellIndex === 0 ? (
                  // eslint-disable-next-line react/no-array-index-key
                  <th key={cellIndex} scope="row" className="px-4 py-3 font-medium">
                    {cell}
                  </th>
                ) : (
                  // eslint-disable-next-line react/no-array-index-key
                  <td key={cellIndex} className="px-4 py-3 text-muted-foreground">
                    {cell}
                  </td>
                ),
              )}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function List({ items, ordered = false }: { items: readonly ReactNode[]; ordered?: boolean }) {
  const Tag = ordered ? "ol" : "ul";
  return (
    <Tag className={`grid gap-2 pl-5 leading-7 ${ordered ? "list-decimal" : "list-disc"}`}>
      {items.map((item, index) => (
        // eslint-disable-next-line react/no-array-index-key
        <li key={index}>{item}</li>
      ))}
    </Tag>
  );
}

/** The full character bible: who the character is, how they speak, fight, relate and change. */
export function CharacterBible({ character }: { character: CharacterId }) {
  const bible = characterBibles[character];
  const canon = characterCanon[character];
  const prefix = `bible-${character}`;

  return (
    <div data-character-bible={character}>
      <div className="grid gap-8 pb-12 lg:grid-cols-[0.72fr_1.28fr]">
        <div>
          <Eyebrow>Character bible</Eyebrow>
          <h2 className="mt-3 text-4xl font-semibold tracking-tight">{bible.fullName}</h2>
          <p className="mt-4 text-lg leading-8 text-muted-foreground">{bible.logline}</p>
          <Link to="/story" className="mt-5 inline-flex font-semibold underline underline-offset-4">
            Read the shared story
          </Link>
        </div>
        <dl className="grid gap-px border bg-border sm:grid-cols-2">
          {[
            ["Title", canon.title],
            ["Age", `${bible.age} (${bible.ageAtFracture} at the Fracture)`],
            ["Height", `${bible.heightCm} cm`],
            ["Home", bible.home],
            ["Weapon", `${canon.weapon.name}, ${canon.weapon.kind.toLowerCase()}`],
            ["Signature", canon.ability.name],
            ...(bible.companion ? [["Companion", bible.companion]] : []),
            ["Believes", canon.belief],
            ["Secretly", bible.secret],
          ].map(([term, value]) => (
            <div key={term} className="bg-background p-4">
              <dt className="font-mono text-[10px] tracking-[0.14em] text-muted-foreground uppercase">
                {term}
              </dt>
              <dd className="mt-1 font-medium">{value}</dd>
            </div>
          ))}
        </dl>
      </div>

      <Block
        id={`${prefix}-origin`}
        eyebrow="Origin"
        title="Origin and wound"
        lead={bible.origin.wound}
      >
        <div className="grid gap-5">
          {bible.origin.chapters.map((chapter) => (
            <div key={chapter.title}>
              <h4 className="font-semibold">{chapter.title}</h4>
              <p className="mt-1 leading-7 text-muted-foreground">{chapter.text}</p>
            </div>
          ))}
          <dl className="grid gap-px border bg-border sm:grid-cols-3">
            {(
              [
                ["Wants", bible.origin.want],
                ["Needs", bible.origin.need],
                ["Fears", bible.origin.fear],
              ] as const
            ).map(([term, value]) => (
              <div key={term} className="bg-background p-4">
                <dt className="font-semibold">{term}</dt>
                <dd className="mt-1 text-sm leading-6 text-muted-foreground">{value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </Block>

      <Block
        id={`${prefix}-personality`}
        eyebrow="Personality"
        title={canon.personality.join(" · ")}
        lead={bible.personality.contradiction}
      >
        <Table
          head={["Situation", `How ${canon.name} behaves`]}
          rows={bible.personality.traits.map((trait) => [trait.situation, trait.behaviour])}
        />
      </Block>

      <Block
        id={`${prefix}-voice`}
        eyebrow="Voice"
        title="How they speak"
        lead={bible.speech.summary}
      >
        <div className="grid gap-6">
          <List items={bible.speech.rules} />
          <p className="flex flex-wrap gap-2">
            {bible.speech.catchphrases.map((phrase) => (
              <span key={phrase} className="border px-3 py-1 text-sm font-medium">
                “{phrase}”
              </span>
            ))}
          </p>
          <Table
            head={["Moment", "Line"]}
            rows={bible.speech.sampleLines.map((sample) => [sample.moment, `“${sample.line}”`])}
          />
          <dl className="grid gap-px border bg-border sm:grid-cols-2">
            <div className="bg-background p-4">
              <dt className="font-semibold">English casting</dt>
              <dd className="mt-1 text-sm leading-6 text-muted-foreground">
                {bible.speech.casting.en}
              </dd>
            </div>
            <div className="bg-background p-4">
              <dt className="font-semibold">Japanese casting</dt>
              <dd className="mt-1 text-sm leading-6 text-muted-foreground">
                {bible.speech.casting.ja}
              </dd>
            </div>
          </dl>
        </div>
      </Block>

      <Block
        id={`${prefix}-mannerisms`}
        eyebrow="Body language"
        title="Mannerisms"
        lead={bible.mannerisms.signaturePose}
      >
        <div className="grid gap-6 sm:grid-cols-2">
          <div>
            <h4 className="mb-2 font-semibold">Everyday</h4>
            <List items={bible.mannerisms.everyday} />
          </div>
          <div>
            <h4 className="mb-2 font-semibold">Tells</h4>
            <List items={bible.mannerisms.tells} />
          </div>
          <div>
            <h4 className="mb-2 font-semibold">Before a real fight</h4>
            <p className="leading-7 text-muted-foreground">{bible.mannerisms.beforeFight}</p>
          </div>
          <div>
            <h4 className="mb-2 font-semibold">Afterwards</h4>
            <p className="leading-7 text-muted-foreground">{bible.mannerisms.after}</p>
          </div>
        </div>
      </Block>

      <Block
        id={`${prefix}-weapon`}
        eyebrow={`Weapon · ${canon.weapon.name}`}
        title={canon.weapon.kind}
        lead={bible.weapon.summary}
      >
        <div className="grid gap-5">
          <p className="leading-7 text-muted-foreground">{bible.weapon.history}</p>
          <div>
            <h4 className="mb-2 font-semibold">Rules</h4>
            <List ordered items={bible.weapon.rules} />
          </div>
          <dl className="grid gap-px border bg-border sm:grid-cols-2">
            <div className="bg-background p-4">
              <dt className="font-semibold">The cost</dt>
              <dd className="mt-1 text-sm leading-6 text-muted-foreground">{bible.weapon.cost}</dd>
            </div>
            <div className="bg-background p-4">
              <dt className="font-semibold">How it sounds</dt>
              <dd className="mt-1 text-sm leading-6 text-muted-foreground">{bible.weapon.sound}</dd>
            </div>
          </dl>
        </div>
      </Block>

      <Block
        id={`${prefix}-combat`}
        eyebrow="Combat"
        title={character === "mochi" ? "Spell list" : "Move list"}
        lead={bible.combat.style}
      >
        <div className="grid gap-6">
          <Table
            head={["Move", "What happens", "Cost"]}
            rows={bible.combat.moves.map((move) => [
              <Fragment key="name">
                {move.name}
                {move.signature ? (
                  <span className="mt-1 block font-mono text-[10px] tracking-[0.12em] text-muted-foreground uppercase">
                    Signature
                  </span>
                ) : null}
                {move.ultimate ? (
                  <span className="mt-1 block font-mono text-[10px] tracking-[0.12em] text-muted-foreground uppercase">
                    Ultimate
                  </span>
                ) : null}
              </Fragment>,
              move.effect,
              move.cost,
            ])}
          />
          <div>
            <h4 className="mb-2 font-semibold">Weaknesses</h4>
            <List items={bible.combat.weaknesses} />
          </div>
        </div>
      </Block>

      <Block id={`${prefix}-relationships`} eyebrow="Relationships" title="Who matters to them">
        <Table
          head={["Person", "Who they are", "How it plays out"]}
          rows={bible.relationships.map((person) => [
            person.character ? (
              <Link
                key="name"
                to="/characters/$character"
                params={{ character: person.character }}
                className="underline underline-offset-4"
              >
                {person.name}
              </Link>
            ) : (
              person.name
            ),
            person.role,
            person.dynamic,
          ])}
        />
      </Block>

      <Block
        id={`${prefix}-arc`}
        eyebrow="Arc"
        title="Where they start and where they end"
        lead={bible.arc.summary}
      >
        <ol className="grid gap-px border bg-border">
          {bible.arc.beats.map((beat, index) => (
            <li key={beat.title} className="grid gap-1 bg-background p-4 sm:grid-cols-[3rem_1fr]">
              <span className="font-mono text-sm text-muted-foreground">
                {String(index + 1).padStart(2, "0")}
              </span>
              <span>
                <span className="font-semibold">{beat.title}.</span>{" "}
                <span className="text-muted-foreground">{beat.text}</span>
              </span>
            </li>
          ))}
        </ol>
        <p className="mt-4 leading-7">
          <span className="font-semibold">Where they end.</span> {bible.arc.ending}
        </p>
      </Block>

      <Block id={`${prefix}-look`} eyebrow="Look" title="Outfits" lead={bible.look.summary}>
        <div className="grid gap-5">
          <Table
            head={["Outfit", "When", "Details"]}
            rows={bible.look.outfits.map((outfit) => [outfit.name, outfit.when, outfit.details])}
          />
          <p className="leading-7 text-muted-foreground">
            <span className="font-semibold text-foreground">Fixed details.</span>{" "}
            {bible.look.fixedDetails}
          </p>
        </div>
      </Block>
    </div>
  );
}
