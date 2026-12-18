import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { CSSProperties } from "react";

import { designSystemKits } from "@/components/universe/design-system-kits";
import { useUniverse } from "@/components/universe/universe-provider";
import { WorldStage } from "@/components/worlds/world-stage";
import {
  directorCameras,
  directorEasings,
  directorEffects,
  directorTriggers,
  timelineTrackKinds,
} from "@/lib/anuime/scenes";
import type {
  CharacterDirectionV1,
  DirectorAction,
  DirectorRule,
  DirectorTrigger,
  SceneDocumentV1,
  SceneNode,
  TimelineKeyframe,
} from "@/lib/anuime/scenes";
import {
  actionsFor,
  activeKeyframes,
  characterCanon,
  addKeyframe,
  clipCategories,
  clipInventory,
  createDirection,
  dialogue,
  directionWarnings,
  estimateLineMs,
  removeKeyframe,
  retargetDirection,
  setTimelineDuration,
  updateKeyframe,
} from "@/lib/anuime/universe";
import { characterCues, worldIds } from "@/lib/anuime/worlds";
import type { CharacterCue } from "@/lib/anuime/worlds";

const cameraFrame: Record<CharacterDirectionV1["camera"], { size: number; lift: number }> = {
  wide: { size: 0.62, lift: 0 },
  medium: { size: 0.86, lift: 0 },
  close: { size: 1.3, lift: -0.18 },
  "low-angle": { size: 1, lift: 0.08 },
};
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

const asCue = (runtimeClip: string): CharacterCue =>
  characterCues.find((cue) => cue === runtimeClip) ?? "idle";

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
          Add a character to direct their pose, clip, voice line, camera and reactions to what
          happens in this scene.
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
  const clips = clipInventory[character];
  const lines = dialogue[character];
  const language = audio.subtitles.ja && !audio.subtitles.en ? "ja" : "en";
  const nodes = useMemo(() => componentNodes(scene), [scene]);
  const warnings = useMemo(() => directionWarnings(direction), [direction]);
  const Toast = designSystemKits[character].Toast;

  // Live preview state, driven either by rule tests or by timeline playback.
  const [clipId, setClipId] = useState(direction.clip);
  const [pulse, setPulse] = useState(0);
  const [subtitle, setSubtitle] = useState<string | null>(null);
  const [toast, setToast] = useState<{ tone: "info" | "success" | "error"; title: string } | null>(
    null,
  );
  const [effect, setEffect] = useState<{ name: string; key: number } | null>(null);
  const [cameraOverride, setCameraOverride] = useState<CharacterDirectionV1["camera"] | null>(null);
  const [highlight, setHighlight] = useState<string | null>(null);
  const [show3d, setShow3d] = useState(false);
  const timers = useRef<number[]>([]);
  const clearTimers = () => {
    timers.current.forEach((id) => window.clearTimeout(id));
    timers.current = [];
  };
  useEffect(() => clearTimers, []);
  useEffect(() => setClipId(direction.clip), [direction.clip]);

  const playClip = useCallback((id: string) => {
    setClipId(id);
    setPulse((value) => value + 1);
  }, []);
  const lineText = useCallback(
    (id: string) => {
      const line = lines.find((item) => item.id === id);
      return line ? { text: line.text[language], ms: estimateLineMs(line, language) } : null;
    },
    [lines, language],
  );

  // Clips play in sequence; effects, toasts and lines start alongside the clip before them;
  // return-idle waits until every clip and line has finished.
  const run = (actions: DirectorAction[]) => {
    clearTimers();
    let nextClipAt = 0;
    let lastClipStart = 0;
    let end = 0;
    const at = (delay: number, fn: () => void) => {
      if (delay <= 0) fn();
      else timers.current.push(window.setTimeout(fn, delay));
    };
    for (const action of actions) {
      if (action.type === "play-clip") {
        const clip = clips.find((item) => item.id === action.clip);
        const length = Math.round(((clip?.durationSeconds ?? 1.5) * 1000) / direction.speed);
        const start = nextClipAt;
        at(start, () => playClip(action.clip));
        lastClipStart = start;
        nextClipAt = start + length;
        end = Math.max(end, nextClipAt);
      } else if (action.type === "particles") {
        at(lastClipStart, () => setEffect({ name: action.effect, key: Date.now() }));
      } else if (action.type === "toast") {
        at(lastClipStart, () => setToast({ tone: action.tone, title: action.title }));
        at(lastClipStart + 2800, () => setToast(null));
        end = Math.max(end, lastClipStart + 2800);
      } else if (action.type === "voice") {
        const line = lineText(action.line);
        if (line && direction.subtitles) {
          at(lastClipStart, () => setSubtitle(line.text));
          at(lastClipStart + line.ms, () => setSubtitle(null));
        }
        end = Math.max(end, lastClipStart + (line?.ms ?? 0));
      } else if (action.type === "return-idle") {
        at(end, () => {
          if (!direction.loop)
            playClip(clips.find((item) => item.category === "idle")?.id ?? direction.clip);
        });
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
    if (active.character && active.character.value !== clipId) playClip(active.character.value);
    setCameraOverride(directorCameras.find((camera) => camera === active.camera?.value) ?? null);
    setSubtitle(
      active.dialogue && direction.subtitles
        ? (lineText(active.dialogue.value)?.text ?? null)
        : null,
    );
    setHighlight(active.components?.value ?? null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    active.character?.id,
    active.camera?.id,
    active.dialogue?.id,
    active.components?.id,
    timelineDriven,
  ]);
  const effectFrame = active.effects?.id;
  useEffect(() => {
    if (effectFrame && active.effects) setEffect({ name: active.effects.value, key: Date.now() });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effectFrame]);

  const update = (patch: Partial<CharacterDirectionV1>) => onChange({ ...direction, ...patch });
  const camera = cameraOverride ?? direction.camera;
  const frameSpec = cameraFrame[camera];
  const size = Math.min(1.4, frameSpec.size * direction.scale);
  const slotStyle: CSSProperties = {
    width: `${Math.round(size * 46)}%`,
    height: `${Math.round(size * 92)}%`,
    left: `${50 + direction.position.x * 30}%`,
    bottom: `${(-direction.position.y * 20 + frameSpec.lift * 100) | 0}%`,
    transition: `all ${Math.round(420 / direction.speed)}ms ${easingCss[direction.easing]}`,
  };
  const layoutKey = `${camera}:${direction.position.x}:${direction.position.y}:${direction.scale}`;
  const clip = clips.find((item) => item.id === clipId);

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
  const valuesFor = (kind: (typeof timelineTrackKinds)[number]) =>
    kind === "character"
      ? clips.map((item) => ({ value: item.id, label: `${item.category} · ${item.label}` }))
      : kind === "dialogue"
        ? lines.map((item) => ({ value: item.id, label: `${item.event} · ${item.text.en}` }))
        : kind === "camera"
          ? directorCameras.map((value) => ({ value, label: value }))
          : kind === "effects"
            ? directorEffects.map((value) => ({ value, label: value }))
            : nodes.map((node) => ({ value: node.id, label: node.label }));

  return (
    <div className="director" data-character={character}>
      <div className="director-stage-wrap">
        <WorldStage
          worldId={character}
          theme={scene.lighting}
          model={show3d}
          cue={asCue(clip?.runtimeClip ?? "idle")}
          pulse={pulse}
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
            <p className="director-readout">
              {clip ? `${clip.category} · ${clip.label}` : "idle"} · {camera}
              {direction.weaponVisible ? "" : " · weapon hidden"}
              {highlight ? ` · focus ${highlight}` : ""}
            </p>
          </div>
        </WorldStage>
        <div className="director-stage-actions">
          <button
            type="button"
            className="motion-chip"
            aria-pressed={show3d}
            onClick={() => setShow3d((value) => !value)}
          >
            {show3d ? "Show illustration" : "View in 3D"}
          </button>
          <button type="button" className="motion-chip" onClick={() => playClip(direction.clip)}>
            Play clip
          </button>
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
          Pose and clip
          <select value={direction.clip} onChange={(event) => update({ clip: event.target.value })}>
            {clipCategories.map((category) => (
              <optgroup key={category} label={category}>
                {clips
                  .filter((item) => item.category === category)
                  .map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.label}
                    </option>
                  ))}
              </optgroup>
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
        <label className="director-check">
          <input
            type="checkbox"
            checked={direction.weaponVisible}
            onChange={(event) => update({ weaponVisible: event.target.checked })}
          />
          Weapon visible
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
          Camera angle
          <select
            value={direction.camera}
            onChange={(event) =>
              update({
                camera: directorCameras.find((value) => value === event.target.value) ?? "medium",
              })
            }
          >
            {directorCameras.map((value) => (
              <option key={value}>{value}</option>
            ))}
          </select>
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
                    actions: [{ type: "return-idle" }],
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
          {direction.timeline.tracks.map((track) => (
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

const actionTypes: DirectorAction["type"][] = [
  "play-clip",
  "particles",
  "toast",
  "voice",
  "return-idle",
];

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
  const clips = clipInventory[character];
  const lines = dialogue[character];
  const defaultAction = (type: DirectorAction["type"]): DirectorAction =>
    type === "play-clip"
      ? { type, clip: clips[0].id }
      : type === "particles"
        ? { type, effect: "sparks" }
        : type === "toast"
          ? { type, tone: "success", title: "Done" }
          : type === "voice"
            ? { type, line: lines[0].id }
            : { type: "return-idle" };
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
        {rule.actions.map((action, index) => (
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
            {action.type === "play-clip" ? (
              <select
                aria-label="Clip"
                value={action.clip}
                onChange={(event) => setAction(index, { ...action, clip: event.target.value })}
              >
                {clips.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.category} · {item.label}
                  </option>
                ))}
              </select>
            ) : action.type === "particles" ? (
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
        ))}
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
