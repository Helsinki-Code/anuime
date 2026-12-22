"use client";

import { useId, type ReactNode } from "react";

import { useAnuimeValue } from "@/lib/anuime-form-parts";
import { anuimePart } from "@/lib/anuime-parts";
import {
  anuimeCharacter,
  resolveAnuimeRecipe,
  type AnuimeCharacter,
  type AnuimeRecipeV2,
} from "@/lib/anuime-recipe";
import { AnuimeSpecialStyle, anuimeNames } from "@/lib/anuime-special-parts";

export type AnuimeThreeVerdictsProps = {
  character?: AnuimeCharacter;
  recipe?: AnuimeRecipeV2;
  label?: ReactNode;
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string) => void;
  /** Where the three portraits are kept. */
  imageBase?: string;
  className?: string;
};

const css = `
.anuime-three-verdicts{--kira:oklch(.62 .2 292);--mochi:oklch(.74 .13 355);--atlas:oklch(.68 .11 220);display:grid;width:100%;max-width:680px;gap:14px;color:var(--foreground)}
.anuime-three-verdicts__label{font-size:15px;font-weight:var(--part-weight)}
.anuime-three-verdicts__draft{width:100%;min-height:128px;border:1.5px solid var(--input);border-radius:var(--part-r-sheet);padding:14px 16px;background:var(--card);color:inherit;font:inherit;font-size:16px;line-height:1.55;resize:vertical}
.anuime-three-verdicts__marks{min-height:1.75em;margin:0;font-size:17px;line-height:1.75}
.anuime-three-verdicts__marks s{text-decoration-color:var(--kira);text-decoration-thickness:3px}
.anuime-three-verdicts__marks u{text-decoration:underline wavy var(--atlas);text-decoration-thickness:2px;text-underline-offset:5px}
.anuime-three-verdicts__marks mark{border-radius:7px;padding:3px 2px;background:color-mix(in oklab,var(--mochi) 28%,transparent);color:inherit;box-decoration-break:clone}
.anuime-three-verdicts__verdicts{margin:0;padding:0;list-style:none}
.anuime-three-verdicts__verdict{display:grid;grid-template-columns:48px 1fr;align-items:center;gap:16px;border-top:1px solid var(--border);padding:12px 0}
.anuime-three-verdicts__verdict>img{width:48px;height:48px;object-fit:cover}
.anuime-three-verdicts__verdict:nth-child(1)>img{border-radius:5px}
.anuime-three-verdicts__verdict:nth-child(2)>img{border-radius:50%}
.anuime-three-verdicts__verdict:nth-child(3)>img{clip-path:polygon(0 0,calc(100% - 8px) 0,100% 8px,100% 100%,0 100%)}
.anuime-three-verdicts__verdict>p{margin:0;color:var(--part-mute);line-height:1.45}
.anuime-three-verdicts__verdict b{color:var(--foreground);font-weight:700}
`;

const filler =
  "very|really|just|actually|basically|simply|quite|truly|literally|in order to|seamless(?:ly)?|leverage|robust|cutting-edge";
const claims =
  "always|never|everyone|nobody|guaranteed?|the best|perfect(?:ly)?|impossible|instantly|all your problems";
const people = /\b(my|mum|dad|we|i|she|he|friend|grandpa|sister|brother|uncle|aunt|kids?)\b/iu;
const senses =
  /\b(rain|smell|warm|cold|night|midnight|noon|morning|kitchen|hands?|laugh\w*|cried)\b/iu;

const find = (text: string, words: string) =>
  text.match(new RegExp(`\\b(?:${words})\\b`, "giu")) ?? [];
const quote = (words: string[]) =>
  anuimeNames([...new Set(words.map((word) => word.toLowerCase()))].map((word) => `"${word}"`));

/** How easy a sentence is to see: someone in it, a number, a smell, and no padding. */
function vivid(sentence: string) {
  return (
    (/\d/u.test(sentence) ? 3 : 0) +
    (people.test(sentence) ? 2 : 0) +
    (senses.test(sentence) ? 2 : 0) -
    find(sentence, filler).length -
    find(sentence, claims).length
  );
}

function marked(sentence: string) {
  const isFiller = new RegExp(`^(?:${filler})$`, "iu");
  return sentence.split(new RegExp(`(\\b(?:${filler}|${claims})\\b)`, "giu")).map((part, index) =>
    index % 2 === 0 ? (
      part
    ) : isFiller.test(part) ? (
      // The same word can turn up twice, so its place is the key.
      <s key={index}>{part}</s>
    ) : (
      <u key={index}>{part}</u>
    ),
  );
}

/** All three, one draft. Kira cuts, Mochi keeps, and Atlas tests what's left. */
export function AnuimeThreeVerdicts({
  character = anuimeCharacter("kira"),
  recipe,
  label = "Your words",
  value,
  defaultValue = "",
  onValueChange,
  imageBase = "https://anuime.com/characters/concepts/",
  className = "",
}: AnuimeThreeVerdictsProps) {
  const { recipe: resolved } = resolveAnuimeRecipe(recipe, character);
  const id = useId();
  const [draft, setDraft] = useAnuimeValue(value, defaultValue, onValueChange);
  const sentences = draft
    .split(/(?<=[.!?]\s)(?=[\p{Lu}"'])/u)
    .filter((sentence) => sentence.trim());
  const cuts = find(draft, filler);
  const loose = find(draft, claims);
  let keep = -1;
  let best = 0;
  sentences.forEach((sentence, index) => {
    const score = vivid(sentence);
    if (score > best) {
      best = score;
      keep = index;
    }
  });
  const kept = sentences[keep]
    ?.trim()
    .split(/\s+/u)
    .slice(0, 5)
    .join(" ")
    .replace(/[.,!?]+$/u, "");
  const empty = sentences.length === 0;
  const verdicts = [
    {
      name: "Kira",
      face: "kira-face-calm",
      says: empty ? (
        "Nothing here yet."
      ) : cuts.length > 0 ? (
        <>
          <b>Cut {quote(cuts)}.</b> Nothing changes without {cuts.length > 1 ? "them" : "it"}.
        </>
      ) : (
        <b>Nothing to cut. Clean.</b>
      ),
    },
    {
      name: "Mochi",
      face: "mochi-face-curious",
      says: empty ? (
        "Tell me something!"
      ) : kept ? (
        <>
          <b>Keep the one about &quot;{kept}...&quot;</b> I could see it!
        </>
      ) : (
        <>
          <b>I can&apos;t see anyone in it.</b> Who was there? What time?
        </>
      ),
    },
    {
      name: "Atlas",
      face: "atlas-face-raised-eyebrow",
      says: empty ? (
        "Whenever you're ready."
      ) : loose.length > 0 ? (
        <>
          <b>{quote(loose)} won&apos;t take the weight.</b> Prove it or soften it.
        </>
      ) : (
        <b>No loose claims. It holds.</b>
      ),
    },
  ];
  return (
    <>
      <AnuimeSpecialStyle name="three-verdicts" css={css} />
      <div
        {...anuimePart(resolved)}
        data-anuime-component="three-verdicts"
        className={`anuime-part anuime-three-verdicts ${className}`}
      >
        <label htmlFor={id} className="anuime-three-verdicts__label">
          {label}
        </label>
        <textarea
          id={id}
          value={draft}
          placeholder="Paste something you wrote."
          className="anuime-three-verdicts__draft"
          onChange={(event) => setDraft(event.target.value)}
        />
        {empty ? null : (
          <p aria-hidden="true" className="anuime-three-verdicts__marks">
            {sentences.map((sentence, index) =>
              index === keep ? (
                <mark key={index}>{marked(sentence)}</mark>
              ) : (
                <span key={index}>{marked(sentence)}</span>
              ),
            )}
          </p>
        )}
        <ul aria-live="polite" className="anuime-three-verdicts__verdicts">
          {verdicts.map((verdict) => (
            <li key={verdict.name} className="anuime-three-verdicts__verdict">
              <img src={`${imageBase}${verdict.face}.webp`} alt={verdict.name} />
              <p>{verdict.says}</p>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
