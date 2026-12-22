import {
  createAnuimeSoundKit,
  createAnuimeVoice,
  type AnuimeScore,
  type AnuimeSoundKit,
} from "@/lib/anuime-power-sound";
import type { CharacterId } from "@/lib/anuime/universe";

/**
 * Web Audio engine with separate music, dialogue and effects buses.
 *
 * The AudioContext is only created inside `start()`, which the UI calls from an explicit
 * "Enable sound" gesture. Nothing plays before that.
 */

/** Original ambient chords per world, synthesised so no music license is required yet. */
const ambience: Record<CharacterId, { notes: number[]; wave: OscillatorType; cutoff: number }> = {
  kira: { notes: [110, 164.81, 220, 329.63], wave: "sawtooth", cutoff: 900 },
  mochi: { notes: [261.63, 329.63, 392, 493.88], wave: "sine", cutoff: 2400 },
  atlas: { notes: [73.42, 110, 146.83, 220], wave: "triangle", cutoff: 700 },
};

export class AudioEngine {
  private context: AudioContext | null = null;
  private buses: { music: GainNode; dialogue: GainNode; effects: GainNode } | null = null;
  private music: { stop: (at: number) => void; character: CharacterId } | null = null;
  private kit: AnuimeSoundKit | null = null;
  private analyser: AnalyserNode | null = null;
  private voice: AudioBufferSourceNode | null = null;

  get started() {
    return this.context !== null && this.context.state !== "closed";
  }

  async start() {
    if (typeof window === "undefined") return false;
    const Context =
      window.AudioContext ??
      (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Context) return false;
    if (!this.context) {
      const context = new Context();
      const make = () => {
        const gain = context.createGain();
        gain.connect(context.destination);
        return gain;
      };
      this.context = context;
      this.buses = { music: make(), dialogue: make(), effects: context.createGain() };
      // The effects can stack up, so a limiter keeps them from ever getting loud.
      const limiter = context.createDynamicsCompressor();
      limiter.threshold.value = -9;
      limiter.ratio.value = 12;
      this.analyser = context.createAnalyser();
      this.analyser.fftSize = 512;
      this.buses.effects.connect(limiter);
      limiter.connect(this.analyser);
      this.analyser.connect(context.destination);
      this.kit = createAnuimeSoundKit(context, this.buses.effects);
    }
    if (this.context.state === "suspended") await this.context.resume();
    return true;
  }

  async stop() {
    this.stopMusic();
    this.stopVoice();
    await this.context?.suspend();
  }

  setVolumes(volume: { music: number; dialogue: number; effects: number }, musicOverride?: number) {
    if (!this.context || !this.buses) return;
    const now = this.context.currentTime;
    this.buses.music.gain.setTargetAtTime(musicOverride ?? volume.music, now, 0.12);
    this.buses.dialogue.gain.setTargetAtTime(volume.dialogue, now, 0.05);
    this.buses.effects.gain.setTargetAtTime(volume.effects, now, 0.05);
  }

  /** Plays a score on the effects bus. `rate` 2 plays it twice as fast. Returns a way to stop it. */
  playScore(score: AnuimeScore, rate = 1): () => void {
    if (!this.context || !this.kit || this.context.state !== "running") return () => undefined;
    const voice = createAnuimeVoice(this.kit, rate);
    score(voice);
    return voice.stop;
  }

  /** How loud the effects are right now, from low notes to high. */
  levels() {
    if (!this.analyser) return null;
    const bins = new Uint8Array(this.analyser.frequencyBinCount);
    this.analyser.getByteFrequencyData(bins);
    return bins;
  }

  startMusic(character: CharacterId) {
    if (!this.context || !this.buses) return;
    if (this.music?.character === character) return;
    this.stopMusic();
    const context = this.context;
    const settings = ambience[character];
    const now = context.currentTime;
    const filter = context.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = settings.cutoff;
    const fade = context.createGain();
    fade.gain.setValueAtTime(0.0001, now);
    fade.gain.exponentialRampToValueAtTime(0.06, now + 2.5);
    filter.connect(fade).connect(this.buses.music);
    const lfo = context.createOscillator();
    const lfoGain = context.createGain();
    lfo.frequency.value = 0.07;
    lfoGain.gain.value = settings.cutoff * 0.35;
    lfo.connect(lfoGain).connect(filter.frequency);
    lfo.start(now);
    const voices = settings.notes.map((frequency, index) => {
      const oscillator = context.createOscillator();
      oscillator.type = settings.wave;
      oscillator.frequency.value = frequency;
      oscillator.detune.value = (index % 2 ? 1 : -1) * 6;
      oscillator.connect(filter);
      oscillator.start(now);
      return oscillator;
    });
    this.music = {
      character,
      stop: (at) => {
        fade.gain.cancelScheduledValues(at);
        fade.gain.setTargetAtTime(0.0001, at, 0.4);
        for (const oscillator of [...voices, lfo]) oscillator.stop(at + 2);
      },
    };
  }

  stopMusic() {
    if (this.music && this.context) this.music.stop(this.context.currentTime);
    this.music = null;
  }

  /** Play a recorded voice line; resolves with its duration in ms, or null when unavailable. */
  async playVoice(src: string): Promise<number | null> {
    if (!this.context || !this.buses) return null;
    try {
      const response = await fetch(src);
      if (!response.ok) return null;
      const buffer = await this.context.decodeAudioData(await response.arrayBuffer());
      this.stopVoice();
      const source = this.context.createBufferSource();
      source.buffer = buffer;
      source.connect(this.buses.dialogue);
      source.start();
      this.voice = source;
      return buffer.duration * 1000;
    } catch {
      return null;
    }
  }

  stopVoice() {
    try {
      this.voice?.stop();
    } catch {
      // Already stopped.
    }
    this.voice = null;
  }
}
