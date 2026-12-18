import { useEffect, useRef, useState, type CSSProperties } from "react";

import { useUniverse } from "@/components/universe/universe-provider";
import type { CharacterId } from "@/lib/anuime/characters";
import { worldInk } from "@/lib/anuime/concept-art";
import { sharedStory } from "@/lib/anuime/universe/bible";

import { CompanionBust } from "./companion";

/** Inline CSS variables for one world's fixed palette. */
export function inkStyle(character: CharacterId): CSSProperties {
  const ink = worldInk[character];
  return {
    "--ink-bg": ink.bg,
    "--ink-surface": ink.surface,
    "--ink-accent": ink.accent,
    "--ink-accent-text": ink.accentText,
    "--ink-on-accent": ink.onAccent,
    "--ink-text": ink.text,
    "--ink-muted": ink.muted,
  } as CSSProperties;
}

/**
 * Home, section two: "Cut. Remember. Rebuild." The three cards tell the team loop from the
 * shared story; the tiles below resolve out of static from left to right when they scroll in.
 */
export function TeamLoop() {
  const { character } = useUniverse();
  const tiles = useRef<HTMLDivElement>(null);
  const [resolved, setResolved] = useState(false);
  const [range, setRange] = useState(62);
  const [on, setOn] = useState(true);
  const [pressed, setPressed] = useState(0);

  useEffect(() => {
    const element = tiles.current;
    if (!element || typeof IntersectionObserver === "undefined") {
      setResolved(true);
      return;
    }
    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        setResolved(true);
        observer.disconnect();
      }
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, []);

  return (
    <section className="team-loop" style={inkStyle(character)} data-character={character}>
      <div className="team-loop-inner">
        <p className="page-eyebrow">The team loop</p>
        <h2 className="team-loop-title">Cut. Remember. Rebuild.</h2>
        <p className="team-loop-lede">{sharedStory.hook}</p>

        <div className="team-loop-cards">
          {sharedStory.teamLoop.map((beat) => (
            <article
              key={beat.character}
              className="team-loop-card"
              data-loop={beat.character}
              style={inkStyle(beat.character)}
            >
              <div className="team-loop-art" aria-hidden="true">
                {beat.character === "kira" && <CutArt />}
                {beat.character === "mochi" && <RememberArt />}
                {beat.character === "atlas" && <RebuildArt />}
              </div>
              <h3>{beat.verb}</h3>
              <p>{beat.summary}</p>
            </article>
          ))}
        </div>

        <div
          ref={tiles}
          className="team-loop-tiles"
          data-resolved={resolved ? "" : undefined}
          aria-label="Components resolving out of static"
          role="group"
        >
          <div className="loop-tile" style={{ "--tile-delay": "0ms" } as CSSProperties}>
            <span className="loop-tile-label">Button</span>
            <button
              type="button"
              className="loop-button"
              onClick={() => setPressed((count) => count + 1)}
            >
              {pressed ? `Summoned ×${pressed}` : "Summon"}
            </button>
          </div>
          <div className="loop-tile" style={{ "--tile-delay": "260ms" } as CSSProperties}>
            <label className="loop-tile-label" htmlFor="team-loop-slider">
              Slider · {range}
            </label>
            <input
              id="team-loop-slider"
              type="range"
              min={0}
              max={100}
              value={range}
              onChange={(event) => setRange(event.target.valueAsNumber)}
              className="loop-slider"
              data-thumb={character}
              style={{ "--fill": `${range}%` } as CSSProperties}
            />
          </div>
          <div className="loop-tile" style={{ "--tile-delay": "520ms" } as CSSProperties}>
            <span className="loop-tile-label" id="team-loop-toggle-label">
              Toggle
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={on}
              aria-labelledby="team-loop-toggle-label"
              className="loop-toggle"
              onClick={() => setOn((value) => !value)}
            >
              <span />
            </button>
          </div>
          <div className="loop-tile" style={{ "--tile-delay": "780ms" } as CSSProperties}>
            <span className="loop-tile-label">Card</span>
            <div className="loop-card">
              <i />
              <i />
              <i />
            </div>
          </div>
        </div>
        <CompanionBust character={character} className="team-loop-companion" nod size={84} />
      </div>
    </section>
  );
}

function CutArt() {
  return (
    <div className="cut-art">
      <div className="cut-art-dashboard">
        <i />
        <i />
        <i />
        <b />
      </div>
      <div className="cut-art-static" />
      <div className="cut-art-blade" />
    </div>
  );
}

function RememberArt() {
  return (
    <div className="remember-art">
      <div className="remember-art-page">
        <i />
        <i />
        <i />
      </div>
      {Array.from({ length: 5 }, (_, index) => (
        <span
          key={index}
          className="remember-art-pearl"
          style={{ "--i": index } as CSSProperties}
        />
      ))}
    </div>
  );
}

function RebuildArt() {
  return (
    <div className="rebuild-art">
      {Array.from({ length: 6 }, (_, index) => (
        <span key={index} className="rebuild-art-panel" style={{ "--i": index } as CSSProperties} />
      ))}
    </div>
  );
}
