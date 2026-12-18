import { clipForState } from "./clips";
import { linesFor } from "./dialogue";
import type {
  AnimationClipSpec,
  CharacterId,
  DialogueEvent,
  PerformerState,
  VoiceLine,
} from "./types";

/**
 * Character runtime (2.5 plan, section 12).
 *
 * A pure state machine with explicit states for idle, greeting, attention, speaking,
 * interaction, signature, success, recovery and departure. Higher-priority requests interrupt
 * lower ones; lower-priority requests never cut into a performance in progress. Only one
 * animation and one voice line are ever active, and dialogue has cooldowns so a character does
 * not repeat herself.
 */

export const statePriority: Record<PerformerState, number> = {
  idle: 0,
  speaking: 10,
  attention: 20,
  interaction: 30,
  greeting: 40,
  success: 50,
  recovery: 60,
  signature: 70,
  departure: 90,
};

/** States worth remembering if they arrive while something more important is playing. */
const queueable = new Set<PerformerState>(["success", "recovery"]);

export interface ActiveVoice {
  line: VoiceLine;
  startedAt: number;
  endsAt: number;
  priority: number;
}

export interface PerformerSnapshot {
  character: CharacterId;
  state: PerformerState;
  clip: AnimationClipSpec | null;
  startedAt: number;
  /** When the current non-looping performance ends; null for idle and loops. */
  endsAt: number | null;
  queued: PerformerState | null;
  voice: ActiveVoice | null;
  /** Last time each line id and each event was spoken (ms). */
  spoken: Record<string, number>;
  variant: number;
}

export type PerformerEvent =
  | { type: "request"; state: PerformerState; at: number }
  | { type: "tick"; at: number }
  | { type: "speak"; event: DialogueEvent; at: number; durationMs?: number; priority?: number }
  | { type: "silence"; at: number }
  | { type: "switch"; character: CharacterId; at: number };

export const dialogueCooldown = {
  /** Minimum gap between any two lines for the same event. */
  eventMs: 8_000,
  /** Minimum gap before the same line can be repeated. */
  lineMs: 90_000,
  /** Reading-speed estimate when a line has no recorded audio yet. */
  msPerCharacter: { en: 55, ja: 120 },
  minimumMs: 1_400,
};

export function createPerformer(character: CharacterId, at = 0): PerformerSnapshot {
  return {
    character,
    state: "idle",
    clip: clipForState(character, "idle"),
    startedAt: at,
    endsAt: null,
    queued: null,
    voice: null,
    spoken: {},
    variant: 0,
  };
}

function enter(snapshot: PerformerSnapshot, state: PerformerState, at: number): PerformerSnapshot {
  const variant = snapshot.variant + 1;
  const clip =
    clipForState(snapshot.character, state, variant) ?? clipForState(snapshot.character, "idle");
  const loops = !clip || clip.loop || state === "idle";
  return {
    ...snapshot,
    state,
    clip,
    variant,
    startedAt: at,
    endsAt: loops ? null : at + (clip?.durationSeconds ?? 1) * 1000,
  };
}

/** Estimated spoken duration for a line without audio. */
export function estimateLineMs(line: VoiceLine, language: "en" | "ja" = "en") {
  const recorded = line.audio?.[language]?.durationMs;
  if (recorded) return recorded;
  return Math.max(
    dialogueCooldown.minimumMs,
    line.text[language].length * dialogueCooldown.msPerCharacter[language],
  );
}

/** Least-recently spoken line for an event that is outside every cooldown, if any. */
export function chooseLine(
  snapshot: PerformerSnapshot,
  event: DialogueEvent,
  at: number,
): VoiceLine | null {
  const lastEvent = snapshot.spoken[`event:${event}`];
  if (lastEvent !== undefined && at - lastEvent < dialogueCooldown.eventMs) return null;
  const candidates = linesFor(snapshot.character, event).filter((line) => {
    const last = snapshot.spoken[line.id];
    return last === undefined || at - last >= dialogueCooldown.lineMs;
  });
  if (!candidates.length) return null;
  return [...candidates].toSorted(
    (a, b) => (snapshot.spoken[a.id] ?? -Infinity) - (snapshot.spoken[b.id] ?? -Infinity),
  )[0];
}

export function performerReducer(
  snapshot: PerformerSnapshot,
  event: PerformerEvent,
): PerformerSnapshot {
  switch (event.type) {
    case "switch":
      return createPerformer(event.character, event.at);
    case "request": {
      if (event.state === "speaking") return snapshot;
      const incoming = statePriority[event.state];
      const current = statePriority[snapshot.state];
      const busy =
        snapshot.state !== "idle" && snapshot.endsAt !== null && event.at < snapshot.endsAt;
      if (!busy || incoming >= current)
        return { ...enter(snapshot, event.state, event.at), queued: null };
      if (queueable.has(event.state)) {
        const queued =
          snapshot.queued && statePriority[snapshot.queued] > incoming
            ? snapshot.queued
            : event.state;
        return { ...snapshot, queued };
      }
      return snapshot;
    }
    case "tick": {
      let next = snapshot;
      if (next.voice && event.at >= next.voice.endsAt) next = { ...next, voice: null };
      if (next.endsAt !== null && event.at >= next.endsAt) {
        next = next.queued
          ? { ...enter(next, next.queued, event.at), queued: null }
          : enter(next, "idle", event.at);
      }
      return next;
    }
    case "speak": {
      const priority = event.priority ?? 0;
      if (snapshot.voice && event.at < snapshot.voice.endsAt && priority <= snapshot.voice.priority)
        return snapshot;
      const line = chooseLine(snapshot, event.event, event.at);
      if (!line) return snapshot;
      const duration = event.durationMs ?? estimateLineMs(line);
      return {
        ...snapshot,
        voice: { line, startedAt: event.at, endsAt: event.at + duration, priority },
        spoken: { ...snapshot.spoken, [line.id]: event.at, [`event:${event.event}`]: event.at },
      };
    }
    case "silence":
      return snapshot.voice ? { ...snapshot, voice: null } : snapshot;
  }
}

/** Is the character's mouth moving? Speaking overlays any body state. */
export function isSpeaking(snapshot: PerformerSnapshot, at: number) {
  return Boolean(snapshot.voice && at < snapshot.voice.endsAt);
}
