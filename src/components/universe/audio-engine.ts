import type { CharacterId, SfxRecipe, ToneStep } from "@/lib/anuime/universe";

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
  private noise: AudioBuffer | null = null;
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
      this.buses = { music: make(), dialogue: make(), effects: make() };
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

  private noiseBuffer(context: AudioContext) {
    if (this.noise) return this.noise;
    const buffer = context.createBuffer(1, context.sampleRate, context.sampleRate);
    const data = buffer.getChannelData(0);
    let seed = 1;
    for (let i = 0; i < data.length; i++) {
      seed = (seed * 16807) % 2147483647;
      data[i] = (seed / 2147483647) * 2 - 1;
    }
    this.noise = buffer;
    return buffer;
  }

  private step(context: AudioContext, output: AudioNode, step: ToneStep, start: number) {
    const at = start + step.at;
    const end = at + step.duration;
    const gain = context.createGain();
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, step.gain), at + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, end);
    gain.connect(output);
    if (step.wave === "noise") {
      const source = context.createBufferSource();
      source.buffer = this.noiseBuffer(context);
      const filter = context.createBiquadFilter();
      filter.type = step.filter?.type ?? "bandpass";
      filter.frequency.setValueAtTime(step.filter?.frequency ?? step.from, at);
      if (step.to) filter.frequency.exponentialRampToValueAtTime(step.to, end);
      filter.Q.value = step.filter?.q ?? 1;
      source.connect(filter).connect(gain);
      source.start(at);
      source.stop(end + 0.02);
      return;
    }
    const oscillator = context.createOscillator();
    oscillator.type = step.wave;
    oscillator.frequency.setValueAtTime(step.from, at);
    if (step.to) oscillator.frequency.exponentialRampToValueAtTime(step.to, end);
    oscillator.connect(gain);
    oscillator.start(at);
    oscillator.stop(end + 0.02);
  }

  playSfx(recipe: SfxRecipe) {
    if (!this.context || !this.buses || this.context.state !== "running") return;
    const start = this.context.currentTime + 0.005;
    for (const step of recipe.steps) this.step(this.context, this.buses.effects, step, start);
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
