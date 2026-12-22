import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties } from "react";

import { designSystemKits } from "@/components/universe/design-system-kits";
import { useUniverse } from "@/components/universe/universe-provider";
import { WorldStage } from "@/components/worlds/world-stage";
import { directorEasings, directorEffects, directorTriggers } from "@/lib/anuime/scenes";
import type {
  CharacterDirectionV1,
  DirectorAction,
  DirectorRule,
  DirectorTrigger,
  SceneDocumentV1,
  SceneNode,
  TimelineKeyframe,
  TimelineTrack,
} from "@/lib/anuime/scenes";
import {
  actionsFor,
  activeKeyframes,
  characterCanon,
  addKeyframe,
  createDirection,
  dialogue,
  directionWarnings,
  estimateLineMs,
  hasRetiredSettings,
  isRetiredAction,
  isRetiredTrack,
  removeKeyframe,
  retargetDirection,
  setTimelineDuration,
  updateKeyframe,
} from "@/lib/anuime/universe";
import { worldIds } from "@/lib/anuime/worlds";

const easingCss: Record<CharacterDirectionV1["easing"], string> = {
  linear: "linear",
  decisive: "cubic-bezier(.2,.9,.1,1)",
  elastic: "cubic-bezier(.34,1.56,.64,1)",
  weighted: "cubic-bezier(.6,0,.2,1)",
};
const triggerLabel: Record<DirectorTrigger, string> = {
  "scene-load": "When the scene loads",
  "component-click": "When a component is clicked",
  success: "When an action succeeds",
  error: "When an action fails",
  "idle-timeout": "After 20 seconds idle",
};

function componentNodes(scene: SceneDocumentV1) {
  const found: { id: string; label: string }[] = [];
  const walk = (node: SceneNode) => {
    if (node.kind === "component") {
      found.push({ id: node.id, label: `${node.component} · ${node.id}` });
      Object.values(node.slots).flat().forEach(walk);
    } else node.children.forEach(walk);
  };
  scene.sections.forEach(walk);
  return found;
}

const fxStyle = (index: number): CSSProperties & { "--i": number } => ({ "--i": index });

let sequence = 0;
const newId = (prefix: string) =>
  `${prefix}-${Date.now().toString(36)}${(sequence++).toString(36)}`;

/** Studio 3.0 Character Director: settings, trigger rules and a multi-track timeline. */
export function CharacterDirector({
  scene,
  onChange,
}: {
  scene: SceneDocumentV1;
  onChange: (direction: CharacterDirectionV1 | undefined) => void;
}) {
  const direction = scene.direction;
  if (!direction)
    return (
      <div className="director-empty">
        <h2>Character Director</h2>
        <p>
          Add a character to direct their position, voice line and reactions to what happens in this
          scene.
        </p>
        <button
          type="button"
          className="world-primary-action"
          onClick={() => onChange(createDirection(scene.world))}
        >
          Add {characterCanon[scene.world].name}
        </button>
      </div>
    );
  return <DirectorWorkspace scene={scene} direction={direction} onChange={onChange} />;
}

function DirectorWorkspace({
  scene,
  direction,
  onChange,
}: {
  scene: SceneDocumentV1;
  direction: CharacterDirectionV1;
  onChange: (direction: CharacterDirectionV1 | undefined) => void;
}) {
  const { audio } = useUniverse();
  const character = direction.character;
  const lines = dialogue[character];
  const language = audio.subtitles.ja && !audio.subtitles.en ? "ja" : "en";
  const nodes = useMemo(() => componentNodes(scene), [scene]);
  const warnings = useMemo(() => directionWarnings(direction), [direction]);
  const Toast = designSystemKits[character].Toast;

  // Live preview state, driven either by rule tests or by timeline playback.
  const [subtitle, setSubtitle] = useState<string | null>(null);
  const [toast, setToast] = useState<{ tone: "info" | "success" | "error"; title: string } | null>(
    null,
  );
  const [effect, setEffect] = useState<{ name: string; key: number } | null>(null);
  const [highlight, setHighlight] = useState<string | null>(null);
  const timers = useRef<number[]>([]);
  const clearTimers = () => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  };
  useEffect(() => clearTimers, []);

  const lineText = useCallback(
    (id: string) => {
      const line = lines.find((item) => item.id === id);
      return line ? { text: line.text[language], ms: estimateLineMs(line, language) } : null;
    },
    [lines, language],
  );

  // Every action of a rule starts together; toasts and lines clear themselves.
  const run = (actions: DirectorAction[]) => {
    clearTimers();
    const later = (delay: number, fn: () => void) =>
      timers.current.push(window.setTimeout(fn, delay));
    for (const action of actions) {
      if (action.type === "particles") setEffect({ name: action.effect, key: Date.now() });
      else if (action.type === "toast") {
        setToast({ tone: action.tone, title: action.title });
        later(2800, () => setToast(null));
      } else if (action.type === "voice" && direction.subtitles) {
        const line = lineText(action.line);
        if (!line) continue;
        setSubtitle(line.text);
        later(line.ms, () => setSubtitle(null));
      }
    }
  };

  // Timeline playback.
  const [time, setTime] = useState(0);
  const [playing, setPlaying] = useState(false);
  const frame = useRef(0);
  useEffect(() => {
    if (!playing) return undefined;
    let last = performance.now();
    const tick = (now: number) => {
      setTime((value) => {
        const next = value + (now - last) * direction.speed;
        last = now;
        if (next >= direction.timeline.duration) {
          if (direction.loop) return 0;
          setPlaying(false);
          return direction.timeline.duration;
        }
        return next;
      });
      frame.current = requestAnimationFrame(tick);
    };
    frame.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame.current);
  }, [playing, direction.speed, direction.loop, direction.timeline.duration]);

  const active = activeKeyframes(direction, time);
  const timelineDriven = playing || time > 0;
  useEffect(() => {
    if (!timelineDriven) return;
    setSubtitle(
      active.dialogue && direction.subtitles
        ? (lineText(active.dialogue.value)?.text ?? null)
        : null,
    );
    setHighlight(active.components?.value ?? null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active.dialogue?.id, active.components?.id, timelineDriven]);
  const effectFrame = active.effects?.id;
  useEffect(() => {
    if (effectFrame && active.effects) setEffect({ name: active.effects.value, key: Date.now() });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effectFrame]);

  const update = (patch: Partial<CharacterDirectionV1>) => onChange({ ...direction, ...patch });
  const size = Math.min(1.4, 0.86 * direction.scale);
  const slotStyle: CSSProperties = {
    width: `${Math.round(size * 46)}%`,
    height: `${Math.round(size * 92)}%`,
    left: `${50 + direction.position.x * 30}%`,
    bottom: `${(-direction.position.y * 20) | 0}%`,
    transition: `all ${Math.round(420 / direction.speed)}ms ${easingCss[direction.easing]}`,
  };
  const layoutKey = `${direction.position.x}:${direction.position.y}:${direction.scale}`;

  // Keyframe selection.
  const [selectedFrame, setSelectedFrame] = useState<{ track: string; frame: string } | null>(null);
  const selected = selectedFrame
    ? direction.timeline.tracks
        .find((track) => track.id === selectedFrame.track)
        ?.keyframes.find((item) => item.id === selectedFrame.frame)
    : undefined;
  const selectedTrack = direction.timeline.tracks.find(
    (track) => track.id === selectedFrame?.track,
  );
  const valuesFor = (kind: TimelineTrack["kind"]) =>
    kind === "dialogue"
      ? lines.map((item) => ({ value: item.id, label: `${item.event} · ${item.text.en}` }))
      : kind === "effects"
        ? directorEffects.map((value) => ({ value, label: value }))
        : nodes.map((node) => ({ value: node.id, label: node.label }));

  return (
    <div className="director" data-character={character}>
      <div className="director-stage-wrap">
        <WorldStage
          worldId={character}
          theme={scene.lighting}
          layoutKey={layoutKey}
          className={`director-stage anuime-system-${character}${scene.lighting === "dark" ? " dark" : ""}`}
        >
          <div className="director-frame">
            <div
              className="director-slot"
              data-character-slot
              aria-hidden="true"
              style={slotStyle}
            />
            {effect ? (
              <div
                key={effect.key}
                className={`director-fx director-fx-${effect.name}`}
                aria-hidden="true"
              >
                {Array.from({ length: 12 }, (_, index) => (
                  <span key={index} style={fxStyle(index)} />
                ))}
              </div>
            ) : null}
            {toast ? (
              <div className="director-toast">
                <Toast tone={toast.tone} title={toast.title} />
              </div>
            ) : null}
            {subtitle ? (
              <p className="director-subtitle" aria-live="polite">
                {subtitle}
              </p>
            ) : null}
            {highlight ? <p className="director-readout">focus {highlight}</p> : null}
          </div>
        </WorldStage>
        <div className="director-stage-actions">
          {direction.voiceLine ? (
            <button
              type="button"
              className="motion-chip"
              onClick={() => run([{ type: "voice", line: direction.voiceLine ?? "" }])}
            >
              Speak line
            </button>
          ) : null}
          <button type="button" className="motion-chip" onClick={() => onChange(undefined)}>
            Remove character
          </button>
        </div>
        {hasRetiredSettings(direction) ? (
          <p className="director-hint">
            This scene was saved with clip or camera settings. They stay in the file, but they no
            longer change anything.
          </p>
        ) : null}
        {warnings.length ? (
          <ul className="director-warnings" role="status">
            {warnings.map((warning) => (
              <li key={warning}>{warning}</li>
            ))}
          </ul>
        ) : null}
      </div>

      <fieldset className="director-panel">
        <legend>Character</legend>
        <label>
          Character
          <select
            value={character}
            onChange={(event) => {
              const next = worldIds.find((id) => id === event.target.value);
              if (next) onChange(retargetDirection(direction, next));
            }}
          >
            {worldIds.map((id) => (
              <option key={id} value={id}>
                {characterCanon[id].name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Voice line
          <select
            value={direction.voiceLine ?? ""}
            onChange={(event) => update({ voiceLine: event.target.value || null })}
          >
            <option value="">No line</option>
            {lines.map((line) => (
              <option key={line.id} value={line.id}>
                {line.event}: {line.text.en}
              </option>
            ))}
          </select>
        </label>
        <label className="director-check">
          <input
            type="checkbox"
            checked={direction.subtitles}
            onChange={(event) => update({ subtitles: event.target.checked })}
          />
          Subtitles
        </label>
        <label>
          Horizontal position <output>{direction.position.x.toFixed(2)}</output>
          <input
            type="range"
            min={-1}
            max={1}
            step={0.05}
            value={direction.position.x}
            onChange={(event) =>
              update({ position: { ...direction.position, x: Number(event.target.value) } })
            }
          />
        </label>
        <label>
          Vertical position <output>{direction.position.y.toFixed(2)}</output>
          <input
            type="range"
            min={-1}
            max={1}
            step={0.05}
            value={direction.position.y}
            onChange={(event) =>
              update({ position: { ...direction.position, y: Number(event.target.value) } })
            }
          />
        </label>
        <label>
          Scale <output>{direction.scale.toFixed(2)}×</output>
          <input
            type="range"
            min={0.5}
            max={1.5}
            step={0.05}
            value={direction.scale}
            onChange={(event) => update({ scale: Number(event.target.value) })}
          />
        </label>
        <label>
          Animation speed <output>{direction.speed.toFixed(2)}×</output>
          <input
            type="range"
            min={0.25}
            max={2}
            step={0.25}
            value={direction.speed}
            onChange={(event) => update({ speed: Number(event.target.value) })}
          />
        </label>
        <label className="director-check">
          <input
            type="checkbox"
            checked={direction.loop}
            onChange={(event) => update({ loop: event.target.checked })}
          />
          Loop
        </label>
        <label>
          Transition easing
          <select
            value={direction.easing}
            onChange={(event) =>
              update({
                easing: directorEasings.find((value) => value === event.target.value) ?? "linear",
              })
            }
          >
            {directorEasings.map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
        </label>
      </fieldset>

      <section className="director-panel" aria-labelledby="director-rules">
        <h3 id="director-rules">Trigger rules</h3>
        {direction.rules.map((rule, ruleIndex) => (
          <RuleEditor
            key={rule.id}
            rule={rule}
            nodes={nodes}
            character={character}
            onTest={() => run(rule.actions)}
            onChange={(next) =>
              update({
                rules: next
                  ? direction.rules.map((item, index) => (index === ruleIndex ? next : item))
                  : direction.rules.filter((_, index) => index !== ruleIndex),
              })
            }
          />
        ))}
        <div className="director-row">
          <button
            type="button"
            className="motion-chip"
            disabled={direction.rules.length >= 20}
            onClick={() =>
              update({
                rules: [
                  ...direction.rules,
                  {
                    id: newId("rule"),
                    when: { trigger: "error" },
                    actions: [{ type: "toast", tone: "error", title: "Something went wrong" }],
                  },
                ],
              })
            }
          >
            Add rule
          </button>
          {directorTriggers.map((trigger) => (
            <button
              key={trigger}
              type="button"
              className="motion-chip"
              onClick={() => run(actionsFor(direction, trigger))}
            >
              Fire {trigger}
            </button>
          ))}
        </div>
      </section>

      <section className="director-panel director-timeline" aria-labelledby="director-timeline">
        <div className="director-row">
          <h3 id="director-timeline">Timeline</h3>
          <button
            type="button"
            className="motion-chip"
            aria-pressed={playing}
            onClick={() => setPlaying((value) => !value)}
          >
            {playing ? "Pause" : "Play"}
          </button>
          <button
            type="button"
            className="motion-chip"
            onClick={() => {
              setTime(0);
              setPlaying(true);
            }}
          >
            Replay
          </button>
          <label className="director-inline">
            Duration (s)
            <input
              type="number"
              min={1}
              max={60}
              step={0.5}
              value={direction.timeline.duration / 1000}
              onChange={(event) =>
                onChange(setTimelineDuration(direction, Number(event.target.value) * 1000))
              }
            />
          </label>
        </div>
        <label className="director-scrub">
          <span className="sr-only">Playhead</span>
          <input
            type="range"
            min={0}
            max={direction.timeline.duration}
            step={10}
            value={Math.round(time)}
            onChange={(event) => {
              setPlaying(false);
              setTime(Number(event.target.value));
            }}
          />
          <output>{(time / 1000).toFixed(2)}s</output>
        </label>
        <div className="director-tracks">
          {direction.timeline.tracks
            .filter((track) => !isRetiredTrack(track))
            .map((track) => (
              <div key={track.id} className="director-track" data-kind={track.kind}>
                <div className="director-track-head">
                  <span>{track.kind}</span>
                  <button
                    type="button"
                    aria-label={`Add ${track.kind} keyframe at playhead`}
                    disabled={valuesFor(track.kind).length === 0}
                    onClick={() => {
                      const value = valuesFor(track.kind)[0]?.value;
                      if (!value) return;
                      const id = newId("kf");
                      onChange(
                        addKeyframe(direction, track.id, {
                          id,
                          at: Math.round(time),
                          duration: 1000,
                          value,
                        }),
                      );
                      setSelectedFrame({ track: track.id, frame: id });
                    }}
                  >
                    +
                  </button>
                </div>
                <div className="director-lane">
                  <span
                    className="director-playhead"
                    aria-hidden="true"
                    style={{ left: `${(time / direction.timeline.duration) * 100}%` }}
                  />
                  {track.keyframes.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      className="director-key"
                      aria-pressed={selectedFrame?.frame === item.id}
                      aria-label={`${track.kind} keyframe ${item.value} at ${(item.at / 1000).toFixed(1)} seconds`}
                      style={{
                        left: `${(item.at / direction.timeline.duration) * 100}%`,
                        width: `${(item.duration / direction.timeline.duration) * 100}%`,
                      }}
                      onClick={() => {
                        setSelectedFrame({ track: track.id, frame: item.id });
                        setPlaying(false);
                        setTime(item.at);
                      }}
                    >
                      {item.value.split(".").slice(1).join(" ") || item.value}
                    </button>
                  ))}
                </div>
              </div>
            ))}
        </div>
        {selected && selectedTrack ? (
          <KeyframeEditor
            frame={selected}
            options={valuesFor(selectedTrack.kind)}
            max={direction.timeline.duration}
            onChange={(patch) =>
              onChange(updateKeyframe(direction, selectedTrack.id, selected.id, patch))
            }
            onRemove={() => {
              onChange(removeKeyframe(direction, selectedTrack.id, selected.id));
              setSelectedFrame(null);
            }}
          />
        ) : (
          <p className="director-hint">
            Select a keyframe to edit it, or add one at the playhead with +.
          </p>
        )}
      </section>
    </div>
  );
}

function KeyframeEditor({
  frame,
  options,
  max,
  onChange,
  onRemove,
}: {
  frame: TimelineKeyframe;
  options: { value: string; label: string }[];
  max: number;
  onChange: (patch: Partial<Omit<TimelineKeyframe, "id">>) => void;
  onRemove: () => void;
}) {
  return (
    <div className="director-row director-keyframe-editor">
      <label className="director-inline">
        Start (s)
        <input
          type="number"
          min={0}
          max={max / 1000}
          step={0.1}
          value={frame.at / 1000}
          onChange={(event) => onChange({ at: Number(event.target.value) * 1000 })}
        />
      </label>
      <label className="director-inline">
        Length (s)
        <input
          type="number"
          min={0.05}
          max={max / 1000}
          step={0.1}
          value={frame.duration / 1000}
          onChange={(event) => onChange({ duration: Number(event.target.value) * 1000 })}
        />
      </label>
      <label className="director-inline">
        Value
        <select value={frame.value} onChange={(event) => onChange({ value: event.target.value })}>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label.slice(0, 60)}
            </option>
          ))}
        </select>
      </label>
      <button type="button" className="motion-chip" onClick={onRemove}>
        Delete keyframe
      </button>
    </div>
  );
}

const actionTypes: DirectorAction["type"][] = ["particles", "toast", "voice"];

function RuleEditor({
  rule,
  nodes,
  character,
  onChange,
  onTest,
}: {
  rule: DirectorRule;
  nodes: { id: string; label: string }[];
  character: CharacterDirectionV1["character"];
  onChange: (rule: DirectorRule | null) => void;
  onTest: () => void;
}) {
  const lines = dialogue[character];
  const defaultAction = (type: DirectorAction["type"]): DirectorAction =>
    type === "particles"
      ? { type, effect: "sparks" }
      : type === "voice"
        ? { type, line: lines[0].id }
        : { type: "toast", tone: "success", title: "Done" };
  const setAction = (index: number, action: DirectorAction | null) =>
    onChange({
      ...rule,
      actions: action
        ? rule.actions.map((item, i) => (i === index ? action : item))
        : rule.actions.filter((_, i) => i !== index),
    });
  return (
    <div className="director-rule">
      <div className="director-row">
        <label className="director-inline">
          <span className="sr-only">Trigger</span>
          <select
            value={rule.when.trigger}
            onChange={(event) => {
              const trigger = directorTriggers.find((value) => value === event.target.value);
              if (trigger) onChange({ ...rule, when: { trigger } });
            }}
          >
            {directorTriggers.map((trigger) => (
              <option key={trigger} value={trigger}>
                {triggerLabel[trigger]}
              </option>
            ))}
          </select>
        </label>
        {rule.when.trigger === "component-click" ? (
          <label className="director-inline">
            <span className="sr-only">Component</span>
            <select
              value={rule.when.target ?? ""}
              onChange={(event) =>
                onChange({
                  ...rule,
                  when: {
                    trigger: "component-click",
                    ...(event.target.value ? { target: event.target.value } : {}),
                  },
                })
              }
            >
              <option value="">Any component</option>
              {nodes.map((node) => (
                <option key={node.id} value={node.id}>
                  {node.label}
                </option>
              ))}
            </select>
          </label>
        ) : null}
        <button type="button" className="motion-chip" onClick={onTest}>
          Test
        </button>
        <button type="button" className="motion-chip" onClick={() => onChange(null)}>
          Delete rule
        </button>
      </div>
      <ol className="director-actions">
        {rule.actions.map((action, index) =>
          isRetiredAction(action) ? null : (
            <li key={`${index}-${action.type}`} className="director-row">
              <span aria-hidden="true">→</span>
              <select
                aria-label="Action"
                value={action.type}
                onChange={(event) => {
                  const type = actionTypes.find((value) => value === event.target.value);
                  if (type) setAction(index, defaultAction(type));
                }}
              >
                {actionTypes.map((type) => (
                  <option key={type}>{type}</option>
                ))}
              </select>
              {action.type === "particles" ? (
                <select
                  aria-label="Effect"
                  value={action.effect}
                  onChange={(event) =>
                    setAction(index, {
                      ...action,
                      effect:
                        directorEffects.find((value) => value === event.target.value) ?? "sparks",
                    })
                  }
                >
                  {directorEffects.map((value) => (
                    <option key={value}>{value}</option>
                  ))}
                </select>
              ) : action.type === "toast" ? (
                <>
                  <select
                    aria-label="Tone"
                    value={action.tone}
                    onChange={(event) =>
                      setAction(index, {
                        ...action,
                        tone:
                          event.target.value === "error"
                            ? "error"
                            : event.target.value === "info"
                              ? "info"
                              : "success",
                      })
                    }
                  >
                    <option>success</option>
                    <option>error</option>
                    <option>info</option>
                  </select>
                  <input
                    aria-label="Toast title"
                    value={action.title}
                    maxLength={160}
                    onChange={(event) => setAction(index, { ...action, title: event.target.value })}
                  />
                </>
              ) : action.type === "voice" ? (
                <select
                  aria-label="Line"
                  value={action.line}
                  onChange={(event) => setAction(index, { ...action, line: event.target.value })}
                >
                  {lines.map((line) => (
                    <option key={line.id} value={line.id}>
                      {line.event}: {line.text.en.slice(0, 50)}
                    </option>
                  ))}
                </select>
              ) : null}
              <button
                type="button"
                aria-label="Remove action"
                disabled={rule.actions.length <= 1}
                onClick={() => setAction(index, null)}
              >
                ×
              </button>
            </li>
          ),
        )}
      </ol>
      <button
        type="button"
        className="motion-chip"
        disabled={rule.actions.length >= 8}
        onClick={() => onChange({ ...rule, actions: [...rule.actions, defaultAction("toast")] })}
      >
        Add action
      </button>
    </div>
  );
}
