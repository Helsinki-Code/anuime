import { Link } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import type { KeyboardEvent } from "react";

import { characterCanon, cinematics, linesFor } from "@/lib/anuime/universe";
import type { CharacterId } from "@/lib/anuime/universe";
import { worldIds, worlds } from "@/lib/anuime/worlds";

import { CharacterSubtitles } from "./audio-controls";
import { useUniverse } from "./universe-provider";

import "./universe.css";

/**
 * Opening (scene 01), character selection (scene 02) and the individual introduction
 * (scene 03). Rendered as an overlay above the homepage world, so the page itself, its
 * links and its content are always present underneath and usable without JavaScript.
 */

type Phase = "emblem" | "select" | "cinematic" | "done";

const permanentLinks = (
  <nav className="universe-overlay-links" aria-label="Skip the opening">
    <Link to="/$section" params={{ section: "components" }}>
      Components
    </Link>
    <Link to="/studio">Studio</Link>
    <Link to="/docs">Docs</Link>
  </nav>
);

function usePrefersReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const sync = () => setReduced(query.matches);
    sync();
    query.addEventListener("change", sync);
    return () => query.removeEventListener("change", sync);
  }, []);
  return reduced;
}

/** Controller-friendly navigation: d-pad / left stick moves, A selects, B skips. */
function useGamepad(onMove: (delta: number) => void, onSelect: () => void, onBack: () => void) {
  const handlers = useRef({ onMove, onSelect, onBack });
  handlers.current = { onMove, onSelect, onBack };
  useEffect(() => {
    if (typeof navigator === "undefined" || !("getGamepads" in navigator)) return;
    let frame = 0;
    let previous = { left: false, right: false, a: false, b: false };
    const poll = () => {
      const pad = navigator.getGamepads().find(Boolean);
      if (pad) {
        const axis = pad.axes[0] ?? 0;
        const state = {
          left: Boolean(pad.buttons[14]?.pressed) || axis < -0.6,
          right: Boolean(pad.buttons[15]?.pressed) || axis > 0.6,
          a: Boolean(pad.buttons[0]?.pressed),
          b: Boolean(pad.buttons[1]?.pressed),
        };
        if (state.left && !previous.left) handlers.current.onMove(-1);
        if (state.right && !previous.right) handlers.current.onMove(1);
        if (state.a && !previous.a) handlers.current.onSelect();
        if (state.b && !previous.b) handlers.current.onBack();
        previous = state;
      }
      frame = requestAnimationFrame(poll);
    };
    const start = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(poll);
    };
    window.addEventListener("gamepadconnected", start);
    if (navigator.getGamepads().some(Boolean)) start();
    return () => {
      window.removeEventListener("gamepadconnected", start);
      cancelAnimationFrame(frame);
    };
  }, []);
}

export function CharacterOpening() {
  const { returning, ready, character, selectCharacter, say, sfx, request } = useUniverse();
  const reduced = usePrefersReducedMotion();
  const [phase, setPhase] = useState<Phase | null>(null);
  const [focused, setFocused] = useState<CharacterId>(character);
  const cards = useRef<Record<string, HTMLButtonElement | null>>({});

  // Decide on the client: returning visitors resume their character without the opening.
  // Wait until the provider has read storage (parent effects run after this component's).
  useEffect(() => {
    if (!ready) return;
    setPhase((current) => current ?? (returning ? "done" : "emblem"));
    // Decide once, when storage has been read.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready]);

  useEffect(() => {
    if (phase !== "emblem") return;
    const timer = window.setTimeout(() => setPhase("select"), reduced ? 0 : 1600);
    return () => window.clearTimeout(timer);
  }, [phase, reduced]);

  useEffect(() => {
    if (phase === "select") cards.current[focused]?.focus();
  }, [phase, focused]);

  const skip = useCallback(() => {
    if (!returning) selectCharacter(character);
    setPhase("done");
  }, [character, returning, selectCharacter]);

  const choose = useCallback(
    (id: CharacterId) => {
      selectCharacter(id);
      sfx("select");
      setPhase("cinematic");
    },
    [selectCharacter, sfx],
  );

  const move = useCallback(
    (delta: number) => {
      const index = worldIds.indexOf(focused);
      const next = worldIds[(index + delta + worldIds.length) % worldIds.length];
      setFocused(next);
      sfx("hover");
    },
    [focused, sfx],
  );

  useGamepad(move, () => (phase === "select" ? choose(focused) : setPhase("done")), skip);

  if (phase === null || phase === "done") return null;

  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      event.preventDefault();
      move(1);
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      event.preventDefault();
      move(-1);
    } else if (event.key === "Escape") skip();
  };

  return (
    <div
      className="universe-overlay"
      role="dialog"
      aria-modal="true"
      aria-label={
        phase === "cinematic"
          ? `${characterCanon[character].name} introduction`
          : "Choose your character"
      }
      data-phase={phase}
      data-reduced={reduced}
      onKeyDown={onKeyDown}
    >
      <div className="universe-overlay-bar">
        <span className="universe-emblem-mini" aria-hidden="true">
          <img src="/logo/dark_theme_logo_site.png" alt="" decoding="async" draggable={false} />
        </span>
        {permanentLinks}
        <button type="button" className="universe-skip" onClick={skip}>
          Skip
        </button>
      </div>

      {phase === "emblem" && (
        <div className="universe-emblem" aria-hidden="true">
          <img
            className="universe-emblem-word"
            src="/logo/dark_theme_logo_site.png"
            alt=""
            decoding="async"
            draggable={false}
          />
        </div>
      )}

      {phase === "select" && (
        <section className="universe-select">
          <header>
            <h2>Choose your character</h2>
            <p>Three worlds. Three design systems. One way to bring your interface to life.</p>
          </header>
          <div className="universe-roster" role="radiogroup" aria-label="Characters">
            {worldIds.map((id) => {
              const canon = characterCanon[id];
              const preview = linesFor(id, "greeting")[0];
              return (
                <div
                  key={id}
                  className="universe-card"
                  data-character={id}
                  data-focused={focused === id}
                >
                  <button
                    ref={(element) => {
                      cards.current[id] = element;
                    }}
                    type="button"
                    role="radio"
                    aria-checked={focused === id}
                    tabIndex={focused === id ? 0 : -1}
                    className="universe-card-select"
                    onFocus={() => setFocused(id)}
                    onMouseEnter={() => setFocused(id)}
                    onClick={() => choose(id)}
                  >
                    <img
                      src={worlds[id].assets.portrait}
                      alt=""
                      width="1003"
                      height="1568"
                      loading="eager"
                    />
                    <span className="universe-card-name">{canon.name}</span>
                    <span className="universe-card-title">{canon.title}</span>
                    <span className="universe-card-world">{canon.world}</span>
                  </button>
                  <dl className="universe-card-facts">
                    <div>
                      <dt>Weapon</dt>
                      <dd>
                        {canon.weapon.name} · {canon.weapon.kind}
                      </dd>
                    </div>
                    <div>
                      <dt>Ability</dt>
                      <dd>{canon.ability.name}</dd>
                    </div>
                  </dl>
                  <div className="universe-card-actions">
                    <button
                      type="button"
                      tabIndex={focused === id ? 0 : -1}
                      onClick={() => {
                        setFocused(id);
                        sfx("notify");
                        if (preview) say("greeting", 5);
                      }}
                    >
                      Voice preview
                    </button>
                    <button
                      type="button"
                      tabIndex={focused === id ? 0 : -1}
                      onClick={() => {
                        setFocused(id);
                        sfx("signature");
                        request("signature");
                      }}
                    >
                      {canon.ability.name}
                    </button>
                  </div>
                  <span className="universe-card-ability" aria-hidden="true" />
                </div>
              );
            })}
          </div>
          <CharacterSubtitles className="universe-select-subtitles" />
          <p className="universe-select-hint">
            Use arrow keys, touch or a controller. Enter selects, Escape skips.
          </p>
        </section>
      )}

      {phase === "cinematic" && (
        <RealtimeCinematic
          character={character}
          reduced={reduced}
          onDone={() => setPhase("done")}
        />
      )}
    </div>
  );
}

/**
 * Real-time introduction built from the authored shot list. When prerendered footage is
 * delivered for an orientation it plays instead; reduced motion gets a still storyboard.
 */
function RealtimeCinematic({
  character,
  reduced,
  onDone,
}: {
  character: CharacterId;
  reduced: boolean;
  onDone: () => void;
}) {
  const scene = cinematics[character];
  const canon = characterCanon[character];
  const { say, sfx } = useUniverse();
  const [elapsed, setElapsed] = useState(0);
  const [portrait, setPortrait] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(orientation: portrait)");
    setPortrait(query.matches);
  }, []);
  const render = scene.renders[portrait ? "portrait" : "landscape"];

  useEffect(() => {
    if (reduced || render) return;
    const start = performance.now();
    const timer = window.setInterval(() => {
      const seconds = (performance.now() - start) / 1000;
      setElapsed(seconds);
      if (seconds >= scene.durationSeconds) {
        window.clearInterval(timer);
        onDone();
      }
    }, 100);
    return () => window.clearInterval(timer);
  }, [reduced, render, scene.durationSeconds, onDone]);

  let shotIndex = 0;
  scene.shots.forEach((shot, index) => {
    if (elapsed >= shot.at) shotIndex = index;
  });
  useEffect(() => {
    if (reduced) return;
    const shot = scene.shots[shotIndex];
    if (shot?.audio?.includes(canon.ability.name)) sfx("signature");
    if (shotIndex === scene.shots.length - 1) say("signature", 8);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shotIndex]);

  if (render && !reduced) {
    return (
      <video
        className="universe-cinematic-video"
        src={render.src}
        poster={render.poster}
        autoPlay
        muted
        playsInline
        onEnded={onDone}
      />
    );
  }

  return (
    <section className="universe-cinematic" data-character={character} data-shot={shotIndex}>
      <img
        className="universe-cinematic-art"
        src={worlds[character].assets.portrait}
        alt=""
        width="1003"
        height="1568"
      />
      <div className="universe-cinematic-copy">
        <p className="universe-cinematic-setting">{scene.setting}</p>
        <h2>
          {canon.name}
          <small>{canon.title}</small>
        </h2>
        {reduced ? (
          <ol className="universe-storyboard">
            {scene.shots.map((shot) => (
              <li key={shot.at}>{shot.description}</li>
            ))}
          </ol>
        ) : (
          <p className="universe-cinematic-shot" aria-live="polite">
            {scene.shots[shotIndex]?.description}
          </p>
        )}
        <blockquote>{canon.quote}</blockquote>
        <button type="button" className="universe-enter" onClick={onDone}>
          Enter {canon.world}
        </button>
      </div>
      {!reduced && (
        <div
          className="universe-cinematic-progress"
          role="progressbar"
          aria-label="Introduction progress"
          aria-valuemin={0}
          aria-valuemax={Math.round(scene.durationSeconds)}
          aria-valuenow={Math.round(elapsed)}
        >
          <span style={{ width: `${Math.min(100, (elapsed / scene.durationSeconds) * 100)}%` }} />
        </div>
      )}
      <CharacterSubtitles className="universe-cinematic-subtitles" />
    </section>
  );
}
