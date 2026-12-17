import { Link } from "@tanstack/react-router";
import { useState } from "react";

import { AnuimeButton as Button } from "@/components/ui/anuime-button";
import { characterCues, type CharacterCue, worldIds, worlds } from "@/lib/anuime/worlds";
import type { WorldId, WorldTheme } from "@/lib/anuime/worlds";

import { ExperienceControls, useExperience } from "./experience-provider";
import { WorldStage } from "./world-stage";

export function WorldShowcase({
  worldId,
  setWorldId,
}: {
  worldId: WorldId;
  setWorldId: (id: WorldId) => void;
}) {
  const [theme, setTheme] = useState<WorldTheme>("dark");
  const [model, setModel] = useState(false);
  const [cue, chooseCue] = useState<CharacterCue>("greeting");
  const [pulse, trigger] = useState(0);
  const { resolved } = useExperience();
  const world = worlds[worldId];
  const showModel = model && resolved.render3d && resolved.characterVisible;

  return (
    <WorldStage
      cue={cue}
      pulse={pulse}
      className={"home-stage anuime-system-" + worldId + (theme === "dark" ? " dark" : "")}
      model={showModel}
      worldId={worldId}
      theme={theme}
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
                  setWorldId(id);
                  setModel(false);
                  trigger((v) => v + 1);
                }}
              >
                <span>{worlds[id].character}</span>
                <small>{worlds[id].name}</small>
              </Button>
            ))}
          </div>
        </div>
        <div className="world-showcase-copy">
          <p className="world-eyebrow">Open-source React components</p>
          <h1>
            Give your interface
            <br />
            <em>a personality.</em>
          </h1>
          <p className="world-showcase-description">
            Choose a character. Try the controls, build a screen in Studio and take the React source
            with you.
          </p>
          <div className="world-showcase-actions">
            <Link to="/studio" className="world-secondary-action">
              Open Studio <span aria-hidden="true">↗</span>
            </Link>
            <Link
              to="/$section"
              params={{ section: "components" }}
              className="world-primary-action"
            >
              Browse components
            </Link>
          </div>
        </div>
        <div className="world-showcase-cast">
          <div className="world-character-slot" data-character-slot aria-hidden="true" />
          <div className="world-location">
            <div className="world-location-actions">
              {showModel && (
                <label className="cue-picker">
                  Motion{" "}
                  <select
                    value={cue}
                    onChange={(event) => {
                      const next = characterCues.find((item) => item === event.target.value);
                      if (next) chooseCue(next);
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
                    chooseCue("action");
                    trigger((v) => v + 1);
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
                    chooseCue("greeting");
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
                onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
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
      <ExperienceControls />
    </WorldStage>
  );
}
