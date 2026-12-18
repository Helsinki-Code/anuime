import type { Language } from "./types";

/** Persistent audio preferences. Sound is always off until the visitor turns it on. */
export interface AudioPreferences {
  version: 1;
  enabled: boolean;
  voiceLanguage: Language;
  subtitles: Record<Language, boolean>;
  /** Show captions for meaningful sound effects. */
  effectCaptions: boolean;
  volume: { music: number; dialogue: number; effects: number };
}

export const audioPreferencesKey = "anuime.audio.v1";

export function defaultAudioPreferences(): AudioPreferences {
  return {
    version: 1,
    enabled: false,
    voiceLanguage: "en",
    subtitles: { en: true, ja: false },
    effectCaptions: true,
    volume: { music: 0.5, dialogue: 0.9, effects: 0.7 },
  };
}

const clamp01 = (value: unknown, fallback: number) =>
  typeof value === "number" && Number.isFinite(value) ? Math.min(1, Math.max(0, value)) : fallback;

/** Accept only known, correctly typed fields from storage. */
export function parseAudioPreferences(value: unknown): AudioPreferences {
  const result = defaultAudioPreferences();
  if (!value || typeof value !== "object" || Array.isArray(value)) return result;
  const input = value as Record<string, unknown>;
  if (input.version !== 1) return result;
  if (typeof input.enabled === "boolean") result.enabled = input.enabled;
  if (input.voiceLanguage === "en" || input.voiceLanguage === "ja")
    result.voiceLanguage = input.voiceLanguage;
  if (typeof input.effectCaptions === "boolean") result.effectCaptions = input.effectCaptions;
  const subtitles = input.subtitles as Record<string, unknown> | undefined;
  if (subtitles && typeof subtitles === "object") {
    if (typeof subtitles.en === "boolean") result.subtitles.en = subtitles.en;
    if (typeof subtitles.ja === "boolean") result.subtitles.ja = subtitles.ja;
  }
  const volume = input.volume as Record<string, unknown> | undefined;
  if (volume && typeof volume === "object") {
    result.volume = {
      music: clamp01(volume.music, result.volume.music),
      dialogue: clamp01(volume.dialogue, result.volume.dialogue),
      effects: clamp01(volume.effects, result.volume.effects),
    };
  }
  return result;
}

/** Music gain while a line is spoken: ducked to a quarter, never below silence. */
export function duckedMusicGain(preferences: AudioPreferences, speaking: boolean) {
  const base = preferences.enabled ? preferences.volume.music : 0;
  return speaking ? base * 0.25 : base;
}
