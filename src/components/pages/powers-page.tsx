import { Link } from "@tanstack/react-router";
import { useEffect, useRef, useState } from "react";

import { InstallCommand } from "@/components/docs/install-command";
import { useUniverse } from "@/components/universe/universe-provider";
import { useExperience } from "@/components/worlds/experience-provider";
import { AnuimePower, type AnuimePowerHandle, type AnuimePowerSpeed } from "@/lib/anuime-power";
import { powers, powerShelves, type PowerId } from "@/lib/anuime/powers";
import { characterItemNames } from "@/lib/registry/character-items";

import { AnuimeSoundBoard } from "../../../registry/items/components/anuime-sound-board/anuime-sound-board";
import { AnuimeWeaponSelect } from "../../../registry/items/components/anuime-weapon-select/anuime-weapon-select";

import "./powers-page.css";

type Picked = PowerId | "weapon-select";

const speeds: { id: AnuimePowerSpeed; name: string }[] = [
  { id: "app", name: "App speed" },
  { id: "show", name: "Show speed" },
  { id: "slow", name: "Slow motion" },
];

export function PowersPage({ picked, onPick }: { picked: Picked; onPick: (next: Picked) => void }) {
  const { character, selectCharacter, audio, enableSound, disableSound } = useUniverse();
  const { preferences } = useExperience();
  const [speed, setSpeed] = useState<AnuimePowerSpeed>("show");
  const stage = useRef<AnuimePowerHandle>(null);
  const top = useRef<HTMLDivElement>(null);
  const asked = useRef(false);
  const move = picked === "weapon-select" ? null : powers[picked];
  const motion = preferences.mode === "still" ? "still" : "expressive";

  // A power picked from the rail plays at once, with its sound if the sound is on.
  useEffect(() => {
    if (!asked.current) return;
    asked.current = false;
    const bounds = top.current?.getBoundingClientRect();
    if (bounds && bounds.top < 0) top.current?.scrollIntoView({ block: "start" });
    stage.current?.play();
  }, [picked]);

  const pick = (next: Picked) => {
    if (next === picked) {
      stage.current?.play();
      return;
    }
    asked.current = true;
    onPick(next);
  };

  const soundButton = (
    <button
      type="button"
      className="powers-tool"
      aria-pressed={audio.enabled}
      onClick={() => (audio.enabled ? disableSound() : void enableSound())}
    >
      {audio.enabled ? "Sound on" : "Sound off"}
    </button>
  );

  return (
    <main className="powers">
      <header className="powers-head">
        <h1>Powers</h1>
        <p>
          {characterItemNames("powers").length} pieces, each doing one real job in an app. Play
          them, slow them down, or drag through them by hand.
        </p>
      </header>

      <div
        ref={top}
        className={`powers-stage anuime-system anuime-system-${move ? move.character : character}`}
      >
        {move ? (
          <AnuimePower
            key={picked}
            handle={stage}
            move={{ ...move, wide: true }}
            speed={speed}
            motion={motion}
            art="/characters"
            tools={
              <>
                <label className="powers-speed">
                  <span className="sr-only">Speed</span>
                  <select
                    value={speed}
                    onChange={(event) => setSpeed(event.target.value as AnuimePowerSpeed)}
                  >
                    {speeds.map((choice) => (
                      <option key={choice.id} value={choice.id}>
                        {choice.name}
                      </option>
                    ))}
                  </select>
                </label>
                {soundButton}
              </>
            }
          />
        ) : (
          <>
            <AnuimeWeaponSelect
              value={character}
              onValueChange={selectCharacter}
              speed={speed}
              motion={motion}
              art="/characters"
            />
            <div className="powers-row">
              <p>Pick a weapon, and the whole site follows.</p>
              {soundButton}
            </div>
          </>
        )}
        <div className="powers-install">
          <InstallCommand
            item={{
              name: move ? `anuime-${picked}-move` : "anuime-weapon-select",
            }}
          />
          <Link
            to="/$section/$name"
            params={{
              section: "components",
              name: move ? `anuime-${picked}-move` : "anuime-weapon-select",
            }}
          >
            Props and code
          </Link>
        </div>
      </div>

      <nav className="powers-rail" aria-label="All powers">
        {powerShelves.map((shelf) => (
          <div
            key={shelf.id}
            className={
              shelf.id === "all"
                ? "powers-shelf"
                : `powers-shelf anuime-system anuime-system-${shelf.id}`
            }
          >
            <h2>{shelf.name}</h2>
            <ul>
              {shelf.ids.map((id) => (
                <li key={id}>
                  <button
                    type="button"
                    aria-current={picked === id || undefined}
                    onClick={() => pick(id)}
                  >
                    {powers[id].name}
                  </button>
                </li>
              ))}
              {shelf.id === "all" ? (
                <>
                  <li>
                    <button
                      type="button"
                      aria-current={picked === "weapon-select" || undefined}
                      onClick={() => pick("weapon-select")}
                    >
                      Weapon Select
                    </button>
                  </li>
                  <li>
                    <a href="#sound-board">Sound Board</a>
                  </li>
                </>
              ) : null}
            </ul>
          </div>
        ))}
      </nav>

      <div id="sound-board" className={`powers-board anuime-system anuime-system-${character}`}>
        <AnuimeSoundBoard character={character} />
      </div>
    </main>
  );
}
