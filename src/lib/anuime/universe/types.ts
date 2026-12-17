/**
 * Shared contracts for the AnUIme 2.5 character universe.
 *
 * Character definitions, animation clips, voice tracks, cinematic scenes and audio assets are
 * versioned independently: a cinematic re-render, a new model export and a new commercial
 * download never force each other to change.
 */
import type { WorldId } from "../worlds";

export type CharacterId = WorldId;
export type Language = "en" | "ja";

/** Production review state for any authored asset or script. */
export type ReviewStatus = "draft" | "needs-native-review" | "approved" | "placeholder";

export interface CharacterCanon {
  version: 1;
  id: CharacterId;
  name: string;
  title: string;
  quote: string;
  archetype: string;
  personality: readonly string[];
  world: string;
  weapon: { name: string; kind: string; description: string };
  ability: { name: string; summary: string; beats: readonly string[] };
  colors: readonly { name: string; value: string }[];
  voice: string;
  music: string;
  designSystem: string;
  backstory: readonly string[];
  belief: string;
  mannerisms: readonly string[];
  /** Interaction language: how the character's components behave, per element. */
  interaction: Record<
    | "buttons"
    | "cards"
    | "inputs"
    | "navigation"
    | "loading"
    | "success"
    | "error"
    | "dialogs"
    | "typography"
    | "motion",
    string
  >;
  cinematic: { setting: string; beats: readonly string[] };
}

/** Runtime states the character performer can be in. */
export const performerStates = [
  "idle",
  "greeting",
  "attention",
  "speaking",
  "interaction",
  "signature",
  "success",
  "recovery",
  "departure",
] as const;
export type PerformerState = (typeof performerStates)[number];

export const clipCategories = [
  "idle",
  "greeting",
  "reaction",
  "ui",
  "weapon",
  "signature",
  "celebration",
  "transition",
] as const;
export type ClipCategory = (typeof clipCategories)[number];

export interface AnimationClipSpec {
  id: string;
  character: CharacterId;
  category: ClipCategory;
  label: string;
  /** Performer state this clip expresses. */
  state: PerformerState;
  loop: boolean;
  durationSeconds: number;
  /** Anticipation, movement, impact, follow-through and recovery, as fractions of duration. */
  phases: { anticipation: number; movement: number; impact: number; followThrough: number };
  /** Clip name in the shipped GLB used until the authored clip is delivered. */
  runtimeClip: string;
  status: ReviewStatus;
}

export type DialogueEvent =
  | "greeting"
  | "return"
  | "idle"
  | "attention"
  | "hover"
  | "focus"
  | "typing"
  | "submit"
  | "loading"
  | "success"
  | "error"
  | "recovery"
  | "empty"
  | "signature"
  | "weapon"
  | "lighting"
  | "switch"
  | "celebrate"
  | "departure"
  | "encourage";

/** A viseme cue for lip sync, in milliseconds from the start of the line. */
export interface VisemeCue {
  at: number;
  viseme: "rest" | "A" | "I" | "U" | "E" | "O" | "M" | "F";
}

export interface VoiceLine {
  id: string;
  character: CharacterId;
  event: DialogueEvent;
  text: Record<Language, string>;
  /** Per-language review state; every Japanese line needs native review before production. */
  review: Record<Language, ReviewStatus>;
  /** Recorded audio, once licensed and delivered. Absent until then. */
  audio?: Partial<Record<Language, { src: string; assetId: string; durationMs: number }>>;
  visemes?: Partial<Record<Language, readonly VisemeCue[]>>;
}

export type AudioKind = "voice" | "music" | "cinematic-music" | "sfx";

/** License ledger entry. Website playback and customer redistribution are tracked separately. */
export interface AudioAssetRecord {
  id: string;
  kind: AudioKind;
  character: CharacterId | "shared";
  src: string | null;
  provider: string;
  license: string;
  source: string;
  permittedUsage: string;
  rights: { websitePlayback: boolean; customerRedistribution: boolean };
  caption?: string;
  status: ReviewStatus;
  version: string;
}

export interface CinematicShot {
  at: number;
  duration: number;
  description: string;
  camera: string;
  audio?: string;
}

export interface CinematicScene {
  id: string;
  character: CharacterId;
  version: string;
  durationSeconds: number;
  setting: string;
  shots: readonly CinematicShot[];
  /** Prerendered footage per orientation; null until rendered. */
  renders: Record<"landscape" | "portrait", { src: string; poster: string } | null>;
  status: ReviewStatus;
}
