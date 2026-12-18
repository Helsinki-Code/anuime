import { characterCanon } from "@/lib/anuime/universe";
import type { Language } from "@/lib/anuime/universe";

import { useUniverse } from "./universe-provider";

const languageNames: Record<Language, string> = { en: "English", ja: "日本語" };

/** Subtitles for the current line, in every language the visitor turned on. */
export function CharacterSubtitles({ className = "" }: { className?: string }) {
  const { performer, audio, speaking, caption, character } = useUniverse();
  const line = speaking ? performer.voice?.line : null;
  const shown = (["en", "ja"] as const).filter((language) => audio.subtitles[language]);
  return (
    <div className={`universe-subtitles ${className}`} aria-live="polite" data-speaking={speaking}>
      {line && shown.length > 0 ? (
        <p>
          <span className="universe-subtitles-speaker">{characterCanon[character].name}</span>
          {shown.map((language) => (
            <span key={language} lang={language} className="universe-subtitles-line">
              {line.text[language]}
            </span>
          ))}
        </p>
      ) : null}
      {caption ? (
        <p className="universe-subtitles-caption">
          <span aria-hidden="true">♪ </span>[{caption.text}]
        </p>
      ) : null}
    </div>
  );
}

/** Explicit sound activation plus separate music, dialogue and effects volumes. */
export function AudioControls({ className = "" }: { className?: string }) {
  const { audio, updateAudio, enableSound, disableSound } = useUniverse();
  return (
    <details className={`universe-audio ${className}`}>
      <summary>
        <span aria-hidden="true">{audio.enabled ? "🔊" : "🔇"}</span>{" "}
        {audio.enabled ? "Sound on" : "Sound off"}
      </summary>
      <div className="universe-audio-panel">
        <button
          type="button"
          aria-pressed={audio.enabled}
          onClick={() => (audio.enabled ? disableSound() : void enableSound())}
        >
          {audio.enabled ? "Turn sound off" : "Enable sound"}
        </button>
        {(["music", "dialogue", "effects"] as const).map((bus) => (
          <label key={bus}>
            <span>{bus[0].toUpperCase() + bus.slice(1)}</span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.05}
              value={audio.volume[bus]}
              onChange={(event) =>
                updateAudio({ volume: { ...audio.volume, [bus]: Number(event.target.value) } })
              }
            />
          </label>
        ))}
        <fieldset>
          <legend>Voice language</legend>
          {(["en", "ja"] as const).map((language) => (
            <label key={language}>
              <input
                type="radio"
                name="universe-voice-language"
                checked={audio.voiceLanguage === language}
                onChange={() => updateAudio({ voiceLanguage: language })}
              />
              {languageNames[language]}
            </label>
          ))}
        </fieldset>
        <fieldset>
          <legend>Subtitles</legend>
          {(["en", "ja"] as const).map((language) => (
            <label key={language}>
              <input
                type="checkbox"
                checked={audio.subtitles[language]}
                onChange={(event) =>
                  updateAudio({
                    subtitles: { ...audio.subtitles, [language]: event.target.checked },
                  })
                }
              />
              {languageNames[language]}
            </label>
          ))}
          <label>
            <input
              type="checkbox"
              checked={audio.effectCaptions}
              onChange={(event) => updateAudio({ effectCaptions: event.target.checked })}
            />
            Sound effect captions
          </label>
        </fieldset>
        <p className="universe-audio-note">
          Voice recordings are in production. Until they arrive, lines appear as subtitles.
        </p>
      </div>
    </details>
  );
}
