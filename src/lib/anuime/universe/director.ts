import type {
  CharacterDirectionV1,
  DirectorAction,
  DirectorTrigger,
  TimelineKeyframe,
  TimelineTrack,
} from "../scenes";
import { timelineLimits, timelineTrackKinds } from "../scenes";
import { clipInventory } from "./clips";
import { dialogue, linesFor } from "./dialogue";
import type { AnimationClipSpec, CharacterId } from "./types";

/**
 * Character Director (2.5 plan, section 9): pure helpers over the versioned direction data
 * stored on a Studio scene. The UI, the exporter and tests all go through these.
 */

const firstClip = (character: CharacterId, category: AnimationClipSpec["category"]) =>
  clipInventory[character].find((clip) => clip.category === category)?.id ??
  clipInventory[character][0].id;
const firstLine = (character: CharacterId, event: Parameters<typeof linesFor>[1]) =>
  linesFor(character, event)[0]?.id ?? null;

export const directorEffectFor: Record<CharacterId, "sparks" | "pearls" | "grid"> = {
  kira: "sparks",
  mochi: "pearls",
  atlas: "grid",
};

/** The plan's example rule: when checkout succeeds, celebrate, effect, toast, line, idle. */
export function createDirection(character: CharacterId): CharacterDirectionV1 {
  const celebration = firstClip(character, "celebration");
  const successLine = firstLine(character, "success");
  return {
    version: 1,
    character,
    clip: firstClip(character, "greeting"),
    voiceLine: firstLine(character, "greeting"),
    subtitles: true,
    weaponVisible: true,
    position: { x: 0, y: 0 },
    scale: 1,
    camera: "medium",
    speed: 1,
    loop: false,
    easing: character === "kira" ? "decisive" : character === "mochi" ? "elastic" : "weighted",
    rules: [
      {
        id: "rule-success",
        when: { trigger: "success" },
        actions: [
          { type: "play-clip", clip: celebration },
          { type: "particles", effect: directorEffectFor[character] },
          { type: "toast", tone: "success", title: "Checkout complete" },
          ...(successLine ? [{ type: "voice" as const, line: successLine }] : []),
          { type: "return-idle" },
        ],
      },
    ],
    timeline: {
      duration: 6000,
      tracks: timelineTrackKinds.map((kind) => ({
        id: `track-${kind}`,
        kind,
        keyframes:
          kind === "character"
            ? [{ id: "kf-greet", at: 0, duration: 2400, value: firstClip(character, "greeting") }]
            : kind === "dialogue" && firstLine(character, "greeting")
              ? [
                  {
                    id: "kf-line",
                    at: 400,
                    duration: 2200,
                    value: firstLine(character, "greeting") ?? "",
                  },
                ]
              : kind === "camera"
                ? [{ id: "kf-cam", at: 0, duration: 6000, value: "medium" }]
                : [],
      })),
    },
  };
}

/** Actions for an event, in rule order. `target` narrows component-click rules to a node. */
export function actionsFor(
  direction: CharacterDirectionV1,
  trigger: DirectorTrigger,
  target?: string,
): DirectorAction[] {
  return direction.rules
    .filter(
      (rule) =>
        rule.when.trigger === trigger &&
        (!rule.when.target || !target || rule.when.target === target),
    )
    .flatMap((rule) => rule.actions);
}

/** References that no longer resolve (a clip or line from another character, a renamed id). */
export function directionWarnings(direction: CharacterDirectionV1): string[] {
  const clips = new Set(clipInventory[direction.character].map((clip) => clip.id));
  const lines = new Set(dialogue[direction.character].map((line) => line.id));
  const warnings: string[] = [];
  if (!clips.has(direction.clip)) warnings.push(`Unknown clip ${direction.clip}.`);
  if (direction.voiceLine && !lines.has(direction.voiceLine))
    warnings.push(`Unknown voice line ${direction.voiceLine}.`);
  for (const rule of direction.rules)
    for (const action of rule.actions) {
      if (action.type === "play-clip" && !clips.has(action.clip))
        warnings.push(`Rule ${rule.id} plays unknown clip ${action.clip}.`);
      if (action.type === "voice" && !lines.has(action.line))
        warnings.push(`Rule ${rule.id} speaks unknown line ${action.line}.`);
    }
  for (const track of direction.timeline.tracks)
    for (const frame of track.keyframes) {
      if (track.kind === "character" && !clips.has(frame.value))
        warnings.push(`Keyframe ${frame.id} uses unknown clip ${frame.value}.`);
      if (track.kind === "dialogue" && !lines.has(frame.value))
        warnings.push(`Keyframe ${frame.id} uses unknown line ${frame.value}.`);
    }
  return warnings;
}

/** Switching character keeps the structure but re-points clips and lines at the new cast. */
export function retargetDirection(
  direction: CharacterDirectionV1,
  character: CharacterId,
): CharacterDirectionV1 {
  const fresh = createDirection(character);
  const mapClip = (id: string) => {
    const category = id.split(".")[1];
    return clipInventory[character].find((clip) => clip.category === category)?.id ?? fresh.clip;
  };
  const mapLine = (id: string) => {
    const event = dialogue[direction.character].find((line) => line.id === id)?.event;
    return (event && linesFor(character, event)[0]?.id) || fresh.voiceLine || id;
  };
  return {
    ...direction,
    character,
    clip: mapClip(direction.clip),
    voiceLine: direction.voiceLine ? mapLine(direction.voiceLine) : null,
    rules: direction.rules.map((rule) => ({
      ...rule,
      actions: rule.actions.map((action) =>
        action.type === "play-clip"
          ? { ...action, clip: mapClip(action.clip) }
          : action.type === "voice"
            ? { ...action, line: mapLine(action.line) }
            : action.type === "particles"
              ? { ...action, effect: directorEffectFor[character] }
              : action,
      ),
    })),
    timeline: {
      ...direction.timeline,
      tracks: direction.timeline.tracks.map((track) => ({
        ...track,
        keyframes: track.keyframes.map((frame) =>
          track.kind === "character"
            ? { ...frame, value: mapClip(frame.value) }
            : track.kind === "dialogue"
              ? { ...frame, value: mapLine(frame.value) }
              : frame,
        ),
      })),
    },
  };
}

const clampFrame = (frame: TimelineKeyframe, duration: number): TimelineKeyframe => {
  const at = Math.round(Math.min(Math.max(0, frame.at), duration - 50));
  return {
    ...frame,
    at,
    duration: Math.round(Math.min(Math.max(50, frame.duration), duration - at)),
  };
};

function mapTrack(
  direction: CharacterDirectionV1,
  trackId: string,
  update: (track: TimelineTrack) => TimelineTrack,
): CharacterDirectionV1 {
  return {
    ...direction,
    timeline: {
      ...direction.timeline,
      tracks: direction.timeline.tracks.map((track) =>
        track.id === trackId ? update(track) : track,
      ),
    },
  };
}

export function addKeyframe(
  direction: CharacterDirectionV1,
  trackId: string,
  frame: TimelineKeyframe,
): CharacterDirectionV1 {
  const total = direction.timeline.tracks.reduce((n, track) => n + track.keyframes.length, 0);
  if (total >= timelineLimits.keyframes) return direction;
  return mapTrack(direction, trackId, (track) => ({
    ...track,
    keyframes: [...track.keyframes, clampFrame(frame, direction.timeline.duration)].toSorted(
      (a, b) => a.at - b.at,
    ),
  }));
}

export function updateKeyframe(
  direction: CharacterDirectionV1,
  trackId: string,
  frameId: string,
  patch: Partial<Omit<TimelineKeyframe, "id">>,
): CharacterDirectionV1 {
  return mapTrack(direction, trackId, (track) => ({
    ...track,
    keyframes: track.keyframes
      .map((frame) =>
        frame.id === frameId
          ? clampFrame({ ...frame, ...patch }, direction.timeline.duration)
          : frame,
      )
      .toSorted((a, b) => a.at - b.at),
  }));
}

export function removeKeyframe(
  direction: CharacterDirectionV1,
  trackId: string,
  frameId: string,
): CharacterDirectionV1 {
  return mapTrack(direction, trackId, (track) => ({
    ...track,
    keyframes: track.keyframes.filter((frame) => frame.id !== frameId),
  }));
}

/** Changing the length keeps every keyframe inside the new duration. */
export function setTimelineDuration(direction: CharacterDirectionV1, duration: number) {
  const next = Math.round(Math.min(Math.max(1000, duration), timelineLimits.duration));
  return {
    ...direction,
    timeline: {
      duration: next,
      tracks: direction.timeline.tracks.map((track) => ({
        ...track,
        keyframes: track.keyframes.map((frame) => clampFrame(frame, next)),
      })),
    },
  };
}

/** The keyframe playing on each track at time `t` (the latest one that has started). */
export function activeKeyframes(direction: CharacterDirectionV1, t: number) {
  const active: Record<TimelineTrack["kind"], TimelineKeyframe | null> = {
    components: null,
    character: null,
    dialogue: null,
    camera: null,
    effects: null,
  };
  for (const track of direction.timeline.tracks) {
    const playing = track.keyframes.filter(
      (frame) => frame.at <= t && t < frame.at + frame.duration,
    );
    active[track.kind] = playing.at(-1) ?? null;
  }
  return active;
}
