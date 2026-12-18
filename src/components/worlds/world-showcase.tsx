import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";

import { AnuimeButton as Button } from "@/components/ui/anuime-button";
import { AudioControls, CharacterSubtitles } from "@/components/universe/audio-controls";
import { performerCue, useUniverse } from "@/components/universe/universe-provider";
import { conceptArt } from "@/lib/anuime/concept-art";
import { characterCanon } from "@/lib/anuime/universe";
import { characterCues, type CharacterCue, worldIds, worlds } from "@/lib/anuime/worlds";
import type { WorldTheme } from "@/lib/anuime/worlds";

import { ExperienceControls, useExperience } from "./experience-provider";
import { WorldStage } from "./world-stage";

/**
 * Scene 04, "Enter their world". The selected character is site-wide (see UniverseProvider);
 * every action here goes through the performer runtime, so animations and voice lines never
 * compete with each other.
 */
export function WorldShowcase() {
  const { character: worldId, selectCharacter, performer, request, say, sfx } = useUniverse();
  const [theme, setTheme] = useState<WorldTheme>("dark");
  const [model, setModel] = useState(false);
  const [manualCue, setManualCue] = useState<CharacterCue | null>(null);
  const [panel, setPanel] = useState<"weapon" | "story" | null>(null);
  const { resolved } = useExperience();
  const world = worlds[worldId];
  const canon = characterCanon[worldId];
  const showModel = model && resolved.render3d && resolved.characterVisible;

  // The performer drives the stage; the Motion picker is a manual override for exploring clips.
  const performerDriven = performer.state !== "idle";
  const performed = performerCue(performer);
  const cue: CharacterCue = performerDriven
    ? (characterCues.find((item) => item === performed) ?? "idle")
    : (manualCue ?? "greeting");
  const pulse = Math.round(performer.startedAt);

  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (panel && !element.open) element.showModal?.();
    if (!panel && element.open) element.close();
  }, [panel]);

  return (
    <WorldStage
      cue={cue}
      pulse={pulse}
      className={"home-stage anuime-system-" + worldId + (theme === "dark" ? " dark" : "")}
      model={showModel}
      worldId={worldId}
      theme={theme}
      art={conceptArt[worldId].heroScene}
    >
      <div key={worldId + String(pulse)} aria-hidden="true" className="world-signature">
        {Array.from({ length: 8 }, (_, i) => (
          <i
            key={i}
            style={{
              animationDelay: i * 64 + "ms",
              left: 52 + i * 6 + "%",
              top: 10 + ((i * 37) % 74) + "%",
            }}
          />
        ))}
      </div>
      <div className="world-showcase-layout">
        <div className="world-showcase-top">
          <div className="world-selector" role="group" aria-label="Choose a character world">
            {worldIds.map((id) => (
              <Button
                character={worldId}
                variant="secondary"
                key={id}
                type="button"
                aria-pressed={worldId === id}
                onClick={() => {
                  selectCharacter(id);
                  setModel(false);
                  setManualCue(null);
                }}
              >
                <span>{worlds[id].character}</span>
                <small>{worlds[id].name}</small>
              </Button>
            ))}
          </div>
        </div>
        <div className="world-showcase-copy">
          <p className="world-eyebrow">
            {canon.name} · {canon.title}
          </p>
          <h1>
            Give your interface
            <br />
            <em>a personality.</em>
          </h1>
          <p className="world-showcase-description">
            An anime-themed React component library and studio. Pick a world, try the controls and
            take the source with you.
          </p>
          <div className="world-showcase-actions">
            <Link
              to="/$section"
              params={{ section: "components" }}
              className="world-primary-action"
            >
              Explore components
            </Link>
            <Link to="/studio" className="world-secondary-action">
              Open Studio <span aria-hidden="true">↗</span>
            </Link>
          </div>
          <div className="world-actions" role="group" aria-label={`Interact with ${canon.name}`}>
            <button
              type="button"
              onClick={() => {
                say("encourage", 2);
                request("attention");
              }}
            >
              Speak a line
            </button>
            <button
              type="button"
              onClick={() => {
                setPanel("weapon");
                sfx("weapon");
                say("weapon", 3);
                request("interaction");
              }}
            >
              Inspect {canon.weapon.name}
            </button>
            <button type="button" onClick={() => setPanel("story")}>
              Read backstory
            </button>
            <Link to="/characters/$character" params={{ character: worldId }}>
              {canon.name}’s world
            </Link>
            <Link to="/templates">Matching templates</Link>
          </div>
        </div>
        <div className="world-showcase-cast">
          <div className="world-character-slot" data-character-slot aria-hidden="true">
            {!showModel && (
              <span key={worldId} className="world-hero-bubble">
                {conceptArt[worldId].bubble}
              </span>
            )}
          </div>
          <CharacterSubtitles className="world-subtitles" />
          <div className="world-location">
            <div className="world-location-actions">
              {showModel && (
                <label className="cue-picker">
                  Motion{" "}
                  <select
                    value={cue}
                    onChange={(event) => {
                      const next = characterCues.find((item) => item === event.target.value);
                      if (next) setManualCue(next);
                    }}
                  >
                    {characterCues.map((item) => (
                      <option key={item}>{item}</option>
                    ))}
                  </select>
                </label>
              )}
              {resolved.characterVisible && (
                <Button
                  character={worldId}
                  className="signature-trigger"
                  variant="secondary"
                  onClick={() => {
                    request("signature");
                    sfx("signature");
                    say("signature", 6);
                  }}
                >
                  Play {world.character}’s signature ↗
                </Button>
              )}
              {resolved.render3d && resolved.characterVisible && (
                <Button
                  character={worldId}
                  variant="secondary"
                  aria-pressed={showModel}
                  onClick={() => {
                    if (!showModel) {
                      request("greeting");
                      say("greeting", 1);
                    }
                    setModel(!model);
                  }}
                >
                  {showModel ? "Show illustration" : "View in 3D"}
                </Button>
              )}
              <Button
                character={worldId}
                variant="secondary"
                className="world-theme-button"
                type="button"
                onClick={() => {
                  setTheme(theme === "dark" ? "light" : "dark");
                  sfx("lighting");
                  say("lighting", 1);
                }}
              >
                {theme === "dark" ? "Day lighting" : "Night lighting"}
              </Button>
            </div>
            <div className="world-location-caption">
              <span>0{worldIds.indexOf(worldId) + 1} / WORLD</span>
              <strong>{world.name}</strong>
              <span>{world.location}</span>
            </div>
          </div>
        </div>
      </div>
      <div className="world-cut-line" aria-hidden="true" />
      <div className="world-controls-row">
        <ExperienceControls />
        <AudioControls />
      </div>
      <dialog
        ref={dialog}
        className="world-panel"
        aria-labelledby="world-panel-title"
        onClose={() => setPanel(null)}
      >
        {panel === "weapon" && (
          <>
            <h2 id="world-panel-title">
              {canon.weapon.name} <small>{canon.weapon.kind}</small>
            </h2>
            <p>{canon.weapon.description}</p>
            <h3>{canon.ability.name}</h3>
            <p>{canon.ability.summary}</p>
            <ol>
              {canon.ability.beats.map((beat) => (
                <li key={beat}>{beat}</li>
              ))}
            </ol>
          </>
        )}
        {panel === "story" && (
          <>
            <h2 id="world-panel-title">
              {canon.name} <small>{canon.title}</small>
            </h2>
            <blockquote>{canon.quote}</blockquote>
            {canon.backstory.map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
            <p>
              <em>{canon.belief}</em>
            </p>
            <h3>Mannerisms</h3>
            <ul>
              {canon.mannerisms.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
          </>
        )}
        <form method="dialog">
          <button type="submit">Close</button>
        </form>
      </dialog>
    </WorldStage>
  );
}
