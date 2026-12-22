import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import type { ReactNode } from "react";

import { AnuimeSoundContext, type AnuimeSoundDesk } from "@/lib/anuime-power-sound";
import {
  audioPreferencesKey,
  createPerformer,
  defaultAudioPreferences,
  duckedMusicGain,
  isSpeaking,
  parseAudioPreferences,
  performerReducer,
  sfxRecipe,
  statePriority,
} from "@/lib/anuime/universe";
import type {
  AudioPreferences,
  CharacterId,
  DialogueEvent,
  PerformerSnapshot,
  PerformerState,
  SfxId,
} from "@/lib/anuime/universe";
import { isWorldId } from "@/lib/anuime/worlds";

import { AudioEngine } from "./audio-engine";

/**
 * Site-wide character universe: the selected character (Kira by default), its performer state,
 * and the audio system. Selecting Mochi or Atlas re-themes the whole site.
 */

export const characterStorageKey = "anuime.character.v1";

/**
 * Runs in the head, before anything is drawn. The server always renders Kira, so without this a
 * returning Mochi or Atlas visitor would download Kira's font first. styles.css reads the
 * attribute; UniverseProvider removes it once the stored character is on the page.
 */
export const bootCharacterScript = `try{var c=localStorage.getItem(${JSON.stringify(characterStorageKey)});if(c==="mochi"||c==="atlas")document.documentElement.dataset.bootCharacter=c}catch(e){}`;

interface Caption {
  id: number;
  text: string;
}

interface UniverseContextValue {
  character: CharacterId;
  /** True once a stored choice exists, so returning visitors can skip the opening. */
  returning: boolean;
  /** True after stored preferences have been read on the client. */
  ready: boolean;
  selectCharacter: (character: CharacterId) => void;
  performer: PerformerSnapshot;
  request: (state: PerformerState) => void;
  say: (event: DialogueEvent, priority?: number) => void;
  sfx: (id: SfxId) => void;
  audio: AudioPreferences;
  updateAudio: (patch: Partial<Omit<AudioPreferences, "version">>) => void;
  enableSound: () => Promise<void>;
  disableSound: () => void;
  caption: Caption | null;
  speaking: boolean;
}

const UniverseContext = createContext<UniverseContextValue | null>(null);

const now = () => (typeof performance === "undefined" ? Date.now() : performance.now());

export function UniverseProvider({ children }: { children: ReactNode }) {
  const [character, setCharacter] = useState<CharacterId>("kira");
  const [returning, setReturning] = useState(false);
  const [audio, setAudio] = useState(defaultAudioPreferences);
  const [ready, setReady] = useState(false);
  const [caption, setCaption] = useState<Caption | null>(null);
  const [performer, dispatch] = useReducer(performerReducer, "kira" as CharacterId, (id) =>
    createPerformer(id, 0),
  );
  const engine = useRef<AudioEngine | null>(null);
  const [clock, setClock] = useState(0);

  useEffect(() => {
    try {
      const stored = localStorage.getItem(characterStorageKey);
      if (isWorldId(stored)) {
        setCharacter(stored);
        setReturning(true);
        dispatch({ type: "switch", character: stored, at: now() });
      }
      const raw = localStorage.getItem(audioPreferencesKey);
      // Sound never resumes on its own: browsers require a gesture, and the plan requires it.
      if (raw) setAudio({ ...parseAudioPreferences(JSON.parse(raw)), enabled: false });
    } catch {
      // Storage unavailable: defaults apply for this visit.
    }
    setReady(true);
  }, []);

  // The page now wears the stored character, so the head script's stand-in can go.
  useEffect(() => {
    if (ready) delete document.documentElement.dataset.bootCharacter;
  }, [ready]);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem(audioPreferencesKey, JSON.stringify(audio));
    } catch {
      // Ignore.
    }
  }, [audio, ready]);

  // Drive the performer clock only while something is in progress.
  const busy = performer.endsAt !== null || performer.voice !== null;
  useEffect(() => {
    if (!busy) return;
    const timer = window.setInterval(() => {
      const at = now();
      dispatch({ type: "tick", at });
      setClock(at);
    }, 100);
    return () => window.clearInterval(timer);
  }, [busy]);

  const speaking = isSpeaking(performer, clock || now());

  // Music follows the selected world and ducks under dialogue.
  useEffect(() => {
    const current = engine.current;
    if (!current?.started) return;
    if (audio.enabled) current.startMusic(character);
    else current.stopMusic();
    current.setVolumes(audio.volume, duckedMusicGain(audio, speaking));
  }, [audio, character, speaking]);

  // Recorded lines play through the dialogue bus; lines without audio stay subtitle-only.
  const voiceId = performer.voice?.line.id;
  useEffect(() => {
    const line = performer.voice?.line;
    const current = engine.current;
    if (!line || !current?.started || !audio.enabled) return;
    const recording = line.audio?.[audio.voiceLanguage];
    if (recording) void current.playVoice(recording.src);
    return () => current.stopVoice();
    // eslint-disable-next-line react-hooks/exhaustive-deps -- keyed on the line id only.
  }, [voiceId]);

  const selectCharacter = useCallback(
    (next: CharacterId) => {
      setCharacter(next);
      setReturning(true);
      dispatch({ type: "switch", character: next, at: now() });
      try {
        localStorage.setItem(characterStorageKey, next);
      } catch {
        // Ignore.
      }
      if (audio.enabled) engine.current?.playScore(sfxRecipe(next, "switch").score);
    },
    [audio.enabled],
  );

  const request = useCallback((state: PerformerState) => {
    const at = now();
    dispatch({ type: "request", state, at });
    setClock(at);
  }, []);

  const say = useCallback((event: DialogueEvent, priority = 0) => {
    const at = now();
    dispatch({ type: "speak", event, at, priority });
    setClock(at);
  }, []);

  const captionId = useRef(0);
  const sfx = useCallback(
    (id: SfxId) => {
      if (!audio.enabled || !engine.current?.started) return;
      const recipe = sfxRecipe(character, id);
      engine.current.playScore(recipe.score);
      if (audio.effectCaptions && ["success", "error", "signature", "notify"].includes(id)) {
        captionId.current += 1;
        const entry = { id: captionId.current, text: recipe.caption };
        setCaption(entry);
        window.setTimeout(
          () =>
            setCaption((currentCaption) =>
              currentCaption?.id === entry.id ? null : currentCaption,
            ),
          1800,
        );
      }
    },
    [audio.enabled, audio.effectCaptions, character],
  );

  const updateAudio = useCallback((patch: Partial<Omit<AudioPreferences, "version">>) => {
    setAudio((previous) => parseAudioPreferences({ ...previous, ...patch, version: 1 }));
  }, []);

  const enableSound = useCallback(async () => {
    engine.current ??= new AudioEngine();
    const started = await engine.current.start();
    if (started) setAudio((previous) => ({ ...previous, enabled: true }));
  }, []);

  const disableSound = useCallback(() => {
    void engine.current?.stop();
    setAudio((previous) => ({ ...previous, enabled: false }));
  }, []);

  // The powers play through the same switch and the same effects volume as everything else.
  const desk = useMemo<AnuimeSoundDesk>(
    () => ({
      on: audio.enabled,
      play: (score, rate) => engine.current?.playScore(score, rate) ?? (() => undefined),
      setOn: (on) => (on ? void enableSound() : disableSound()),
      volume: audio.volume.effects,
      setVolume: (effects) => updateAudio({ volume: { ...audio.volume, effects } }),
      levels: () => engine.current?.levels() ?? null,
    }),
    [audio.enabled, audio.volume, disableSound, enableSound, updateAudio],
  );

  const value = useMemo(
    () => ({
      character,
      returning,
      ready,
      selectCharacter,
      performer,
      request,
      say,
      sfx,
      audio,
      updateAudio,
      enableSound,
      disableSound,
      caption,
      speaking,
    }),
    [
      character,
      returning,
      ready,
      selectCharacter,
      performer,
      request,
      say,
      sfx,
      audio,
      updateAudio,
      enableSound,
      disableSound,
      caption,
      speaking,
    ],
  );
  return (
    <UniverseContext.Provider value={value}>
      <AnuimeSoundContext value={desk}>{children}</AnuimeSoundContext>
    </UniverseContext.Provider>
  );
}

export function useUniverse() {
  const value = useContext(UniverseContext);
  if (!value) throw new Error("useUniverse requires UniverseProvider.");
  return value;
}

export { statePriority };
