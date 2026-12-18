import { IconArrowLeft } from "@tabler/icons-react";
import { Link } from "@tanstack/react-router";
import { useId, useState, type ReactNode } from "react";

import type { CharacterId } from "@/lib/anuime/characters";
import { conceptArt } from "@/lib/anuime/concept-art";
import { characterCanon } from "@/lib/anuime/universe";
import { characterBibles } from "@/lib/anuime/universe/bible";

import { inkStyle } from "./team-loop";

/** The three moves the weapon card lists: the signature, the everyday guard, the ultimate. */
export function weaponMoves(character: CharacterId) {
  const moves = characterBibles[character].combat.moves;
  const signature = moves.find((move) => move.signature);
  const ultimate = moves.find((move) => move.ultimate);
  const everyday = moves.find((move) => !move.signature && !move.ultimate);
  return [signature, everyday, ultimate].filter((move) => move !== undefined);
}

function bibleOutfit(character: CharacterId, label: string, index: number) {
  const outfits = characterBibles[character].look.outfits;
  const key = label.toLowerCase().split(/[\s’']/u)[0] ?? "";
  return outfits.find((outfit) => outfit.name.toLowerCase().includes(key)) ?? outfits[index];
}

/**
 * Character page hero, built to the character page mockups: name and title, the full-body
 * artwork with outfit chips, the six-expression strip, the weapon card and the quote.
 */
export function CharacterHero({
  character,
  actions,
}: {
  character: CharacterId;
  actions?: ReactNode;
}) {
  const art = conceptArt[character];
  const canon = characterCanon[character];
  const bible = characterBibles[character];
  const id = useId();
  const [outfitIndex, setOutfitIndex] = useState(art.defaultOutfit);
  const [faceIndex, setFaceIndex] = useState(0);
  const outfit = art.outfits[outfitIndex] ?? art.outfits[0];
  const outfitNote = bibleOutfit(character, outfit.label, outfitIndex);
  const face = art.expressions[faceIndex] ?? art.expressions[0];
  const quote = canon.quote;

  return (
    <section className="character-hero" data-character={character} style={inkStyle(character)}>
      <div className="character-hero-backdrop" aria-hidden="true" />
      <div className="character-hero-inner">
        <div className="character-hero-bar">
          <Link to="/characters" className="character-hero-back">
            <IconArrowLeft className="size-4" aria-hidden="true" /> All characters
          </Link>
          {actions}
        </div>

        <header className="character-hero-header">
          <p className="character-hero-title">{canon.title}</p>
          <h1>{bible.fullName}</h1>
        </header>

        <div className="character-hero-grid">
          <figure className="character-hero-art">
            <img
              key={outfit.src}
              src={outfit.src}
              alt={`${canon.name} in the ${outfit.label} outfit`}
              width={520}
              height={1100}
            />
            <figcaption>
              <span>
                {String(outfitIndex + 1).padStart(2, "0")} / {outfit.label}
              </span>
              {outfitNote ? <small>{outfitNote.when}</small> : null}
            </figcaption>
          </figure>

          <div className="character-hero-side">
            <fieldset className="character-panel">
              <legend className="character-panel-label">Outfits</legend>
              <div className="character-chips">
                {art.outfits.map((item, index) => (
                  <label key={item.id} data-checked={index === outfitIndex ? "" : undefined}>
                    <input
                      type="radio"
                      name={`${id}-outfit`}
                      value={item.id}
                      checked={index === outfitIndex}
                      onChange={() => setOutfitIndex(index)}
                    />
                    {item.label}
                  </label>
                ))}
              </div>
            </fieldset>

            <fieldset className="character-panel">
              <legend className="character-panel-label">
                Expressions <span>· {face.label}</span>
              </legend>
              <div className="character-faces">
                {art.expressions.map((item, index) => (
                  <label
                    key={item.id}
                    data-checked={index === faceIndex ? "" : undefined}
                    title={item.label}
                  >
                    <input
                      type="radio"
                      name={`${id}-face`}
                      value={item.id}
                      checked={index === faceIndex}
                      onChange={() => setFaceIndex(index)}
                      aria-label={item.label}
                    />
                    <img src={item.src} alt="" width={120} height={120} loading="lazy" />
                  </label>
                ))}
              </div>
            </fieldset>

            <article className="character-weapon" data-tone={art.weaponTone}>
              <div className="character-weapon-art">
                <img
                  src={art.weaponSheet}
                  alt={`${canon.weapon.name} design sheet`}
                  loading="lazy"
                  width={1100}
                  height={614}
                />
              </div>
              <div className="character-weapon-copy">
                <h2>{canon.weapon.name}</h2>
                <p className="character-weapon-kind">{canon.weapon.kind}</p>
                <ul>
                  {weaponMoves(character).map((move) => (
                    <li key={move.name}>
                      <strong>{move.name}</strong>
                      <span>{move.cost}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </article>

            <blockquote className="character-quote">“{quote}”</blockquote>
          </div>
        </div>
      </div>
    </section>
  );
}
