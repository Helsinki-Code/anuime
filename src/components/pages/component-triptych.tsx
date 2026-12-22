"use client";

import { IconWand } from "@tabler/icons-react";
import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
  type ReactNode,
} from "react";

import { conceptArt } from "../../lib/anuime/concept-art";
import { sceneCatalog, supportsCharacter } from "../../lib/anuime/scene-catalog";
import type { JsonValue } from "../../lib/anuime/scenes";
import { characterCanon } from "../../lib/anuime/universe";
import { getCliAddCommand } from "../../lib/site-config";
import { playgroundComponentId, playgroundScene, studioLink } from "../docs/component-playground";
import { ScenePreview } from "../studio/scene-preview";
import { useUniverse } from "../universe/universe-provider";
import { CompanionBust } from "./companion";
import { qualityPips } from "./components-index";
import { triptychWorlds, worldLighting } from "./mini-triptych";
import { inkStyle } from "./team-loop";

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

/**
 * Lays the preview out at its natural size, then shrinks the whole picture to fit its third. A
 * phone's third is 119px wide, and laying a button out in that broke its label.
 */
function FitPreview({ wide, children }: { wide: boolean; children: ReactNode }) {
  const frame = useRef<HTMLDivElement>(null);
  const picture = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(0.6);
  useEffect(() => {
    if (!frame.current || !picture.current) return undefined;
    const fit = () => {
      const room = (frame.current?.clientWidth ?? 0) - 20;
      const needed = picture.current?.offsetWidth ?? 0;
      if (room > 0 && needed > 0) setScale(Math.min(1, room / needed));
    };
    const observer = new ResizeObserver(fit);
    observer.observe(frame.current);
    observer.observe(picture.current);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={frame} className="triptych-layer-preview">
      <div ref={picture} data-wide={wide || undefined} style={{ scale }}>
        {children}
      </div>
    </div>
  );
}

/**
 * Component detail hero (components-page mockup 02): the live component in all three worlds,
 * split by two draggable handles, with props, moment chips, quality bars and a Summon bar.
 */
export function ComponentTriptych({
  itemName,
  title,
  wide = false,
}: {
  itemName: string;
  title: string;
  /** A whole page section needs more room to lay out than a single control. */
  wide?: boolean;
}) {
  const componentId = playgroundComponentId(itemName);
  const definition = componentId ? sceneCatalog[componentId] : undefined;
  const { character } = useUniverse();
  const id = useId();
  const stage = useRef<HTMLDivElement>(null);
  const [cuts, setCuts] = useState<[number, number]>([33.4, 66.6]);
  const [dragging, setDragging] = useState<0 | 1 | null>(null);
  const [state, setState] = useState(definition?.states[0] ?? "default");
  const [props, setProps] = useState<Record<string, JsonValue>>(() =>
    definition ? structuredClone(definition.defaultProps) : {},
  );
  const [summoned, setSummoned] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const scenes = useMemo(
    () =>
      componentId
        ? triptychWorlds.map((world) =>
            playgroundScene(componentId, {
              character: supportsCharacter(componentId, world)
                ? world
                : (triptychWorlds.find((other) => supportsCharacter(componentId, other)) ?? world),
              lighting: worldLighting[world],
              motion: "calm",
              state,
              props,
            }),
          )
        : [],
    [componentId, state, props],
  );

  if (!componentId || !definition) return null;

  const booleans = Object.entries(definition.props).filter(([, field]) => field.type === "boolean");
  const command = getCliAddCommand(itemName);
  const art = conceptArt[character];

  const moveTo = (handle: 0 | 1, clientX: number) => {
    const rect = stage.current?.getBoundingClientRect();
    if (!rect) return;
    const percent = ((clientX - rect.left) / rect.width) * 100;
    setCuts(([a, b]) =>
      handle === 0 ? [clamp(percent, 6, b - 6), b] : [a, clamp(percent, a + 6, 94)],
    );
  };
  const onKey = (handle: 0 | 1) => (event: KeyboardEvent) => {
    const step = event.shiftKey ? 10 : 2;
    const delta = event.key === "ArrowLeft" ? -step : event.key === "ArrowRight" ? step : null;
    if (delta === null) return;
    event.preventDefault();
    setCuts(([a, b]) =>
      handle === 0 ? [clamp(a + delta, 6, b - 6), b] : [a, clamp(b + delta, a + 6, 94)],
    );
  };
  const onPointerDown = (handle: 0 | 1) => (event: PointerEvent) => {
    event.currentTarget.setPointerCapture(event.pointerId);
    setDragging(handle);
  };
  const onPointerMove = (event: PointerEvent) => {
    if (dragging !== null) moveTo(dragging, event.clientX);
  };

  const summon = () => {
    void navigator.clipboard?.writeText(command).catch(() => undefined);
    setSummoned(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setSummoned(false), 2600);
  };

  const edges = [0, cuts[0], cuts[1], 100] as const;

  return (
    <section className="triptych" style={inkStyle(character)} aria-labelledby={`${id}-title`}>
      <h2 id={`${id}-title`} className="sr-only">
        {title} in three worlds
      </h2>
      <div className="triptych-grid">
        <div
          ref={stage}
          className="triptych-stage"
          data-dragging={dragging !== null ? "" : undefined}
          onPointerMove={onPointerMove}
          onPointerUp={() => setDragging(null)}
          onPointerCancel={() => setDragging(null)}
        >
          {triptychWorlds.map((world, index) => (
            <div
              key={world}
              className="triptych-layer"
              data-world={world}
              style={
                {
                  ...inkStyle(world),
                  left: `${edges[index]}%`,
                  width: `${edges[index + 1] - edges[index]}%`,
                } as CSSProperties
              }
              aria-label={`${characterCanon[world].name} world`}
              role="group"
            >
              <FitPreview wide={wide}>
                {scenes[index] ? <ScenePreview scene={scenes[index]} /> : null}
              </FitPreview>
            </div>
          ))}
          <div className="triptych-labels" aria-hidden="true">
            {triptychWorlds.map((world, index) => {
              const start = index === 0 ? 0 : cuts[index - 1];
              const end = index === 2 ? 100 : cuts[index];
              return (
                <span
                  key={world}
                  style={{ ...inkStyle(world), left: `${(start + end) / 2}%` } as CSSProperties}
                >
                  {characterCanon[world].name}
                </span>
              );
            })}
          </div>
          {([0, 1] as const).map((handle) => (
            <div
              key={handle}
              role="slider"
              tabIndex={0}
              aria-label={handle === 0 ? "Kira and Mochi divider" : "Mochi and Atlas divider"}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(cuts[handle])}
              aria-orientation="horizontal"
              className="triptych-handle"
              style={{ left: `${cuts[handle]}%` }}
              onPointerDown={onPointerDown(handle)}
              onKeyDown={onKey(handle)}
            >
              <span />
            </div>
          ))}
        </div>

        <aside className="triptych-side">
          {booleans.length > 0 ? (
            <fieldset className="triptych-panel">
              <legend>Props</legend>
              {booleans.map(([name, field]) => (
                <label key={name} className="triptych-toggle">
                  <span>{field.label}</span>
                  <input
                    type="checkbox"
                    role="switch"
                    checked={props[name] === true}
                    onChange={(event) =>
                      setProps((current) => ({ ...current, [name]: event.target.checked }))
                    }
                  />
                </label>
              ))}
            </fieldset>
          ) : null}
          <fieldset className="triptych-panel">
            <legend>Moments</legend>
            <div className="moment-chips">
              {definition.states.map((value) => (
                <label key={value} data-checked={value === state ? "" : undefined}>
                  <input
                    type="radio"
                    name={`${id}-moment`}
                    value={value}
                    checked={value === state}
                    onChange={() => setState(value)}
                  />
                  {value.charAt(0).toUpperCase() + value.slice(1)}
                </label>
              ))}
            </div>
          </fieldset>
          <div className="triptych-panel">
            <p className="triptych-panel-label">Quality</p>
            <ul className="quality-bars">
              {qualityPips(itemName).map((pip) => (
                <li key={pip.label} data-ok={pip.ok ? "" : undefined} title={pip.title}>
                  <span>{pip.label}</span>
                  <i style={{ "--q": pip.ok ? 1 : 0.35 } as CSSProperties} />
                  <small>{pip.ok ? "Pass" : "Polish"}</small>
                </li>
              ))}
            </ul>
          </div>
          <a href={studioLink(scenes[0])} className="triptych-studio">
            <IconWand className="size-4" aria-hidden="true" /> Open in Studio
          </a>
        </aside>
      </div>

      <div className="summon-bar">
        <code>{command}</code>
        <button
          type="button"
          className="summon-button"
          onClick={summon}
          data-sparking={summoned ? "" : undefined}
        >
          Summon
        </button>
        <CompanionBust
          character={character}
          size={52}
          line={summoned ? art.summonLine : null}
          className="summon-companion"
        />
      </div>
      <p className="summon-toast" role="status" data-show={summoned ? "" : undefined}>
        {summoned ? `Summoned: ${title}` : ""}
      </p>
    </section>
  );
}
