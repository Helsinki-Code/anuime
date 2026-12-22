"use client";

import { createContext, useContext } from "react";

/**
 * Every sound the powers make, built from oscillators and noise. There are no audio files. Nothing
 * plays until a person asks for it, because the audio context is only made at that moment.
 */

export type AnuimeSoundKit = {
  context: AudioContext;
  output: AudioNode;
  echo: ConvolverNode;
  hiss: AudioBuffer;
};

/** Builds the shared room, an echo and two seconds of noise, in front of an output of your choice. */
export function createAnuimeSoundKit(context: AudioContext, output: AudioNode): AnuimeSoundKit {
  const length = context.sampleRate * 2;
  const room = context.createBuffer(2, length, context.sampleRate);
  for (let channel = 0; channel < 2; channel++) {
    const samples = room.getChannelData(channel);
    for (let i = 0; i < length; i++) {
      samples[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / length, 3.4);
    }
  }
  const hiss = context.createBuffer(1, length, context.sampleRate);
  const grains = hiss.getChannelData(0);
  for (let i = 0; i < length; i++) grains[i] = Math.random() * 2 - 1;

  const echo = context.createConvolver();
  const wet = context.createGain();
  echo.buffer = room;
  wet.gain.value = 0.55;
  echo.connect(wet);
  wet.connect(output);
  return { context, output, echo, hiss };
}

type Tone = {
  type?: OscillatorType;
  /** How long it rings, in seconds. */
  d?: number;
  /** How loud, from 0 to 1. */
  v?: number;
  /** How long it takes to reach full. */
  a?: number;
  /** The pitch it slides to. */
  to?: number;
  /** How much goes to the echo. */
  wet?: number;
};
type Noise = Omit<Tone, "type"> & { type?: BiquadFilterType; f?: number; q?: number };

export type AnuimeVoice = ReturnType<typeof createAnuimeVoice>;
/** What a move sounds like: notes placed at seconds from its start. */
export type AnuimeScore = (voice: AnuimeVoice) => void;

/** Mochi's four notes, and her scale of eight. */
export const anuimeTune = [659.25, 783.99, 987.77, 880];
export const anuimeScale = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.66, 1318.5];

/** One voice per play, so playing again can silence the last one. `rate` 2 plays twice as fast. */
export function createAnuimeVoice({ context, output, echo, hiss }: AnuimeSoundKit, rate = 1) {
  const bus = context.createGain();
  const send = context.createGain();
  const start = context.currentTime + 0.03;
  bus.connect(output);
  send.connect(echo);

  const at = (seconds: number) => start + seconds / rate;
  const shape = (gain: GainNode, from: number, attack: number, volume: number, length: number) => {
    gain.gain.setValueAtTime(0.0001, from);
    gain.gain.exponentialRampToValueAtTime(Math.max(0.0002, volume), from + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, from + attack + length);
  };
  const route = (gain: GainNode, amount: number) => {
    const wet = context.createGain();
    wet.gain.value = amount;
    gain.connect(bus);
    gain.connect(wet);
    wet.connect(send);
  };
  const tone = (
    t: number,
    pitch: number,
    { type = "sine", d = 0.5, v = 0.3, a = 0.004, to, wet = 0.3 }: Tone = {},
  ) => {
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    const from = at(t);
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(pitch, from);
    if (to) oscillator.frequency.exponentialRampToValueAtTime(to, from + d * 0.8);
    shape(gain, from, a, v, d);
    oscillator.connect(gain);
    route(gain, wet);
    oscillator.start(from);
    oscillator.stop(from + a + d + 0.05);
    return oscillator;
  };
  const noise = (
    t: number,
    { d = 0.3, v = 0.3, type = "bandpass", f = 1200, to, q = 1, a = 0.005, wet = 0.15 }: Noise = {},
  ) => {
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    const from = at(t);
    source.buffer = hiss;
    source.loop = true;
    filter.type = type;
    filter.Q.value = q;
    filter.frequency.setValueAtTime(f, from);
    if (to) filter.frequency.exponentialRampToValueAtTime(to, from + a + d);
    shape(gain, from, a, v, d);
    source.connect(filter);
    filter.connect(gain);
    route(gain, wet);
    source.start(from, (t * 0.37) % 1.5);
    source.stop(from + a + d + 0.05);
  };

  /* Hikari: one high, clean tone. */
  const hikari = (t: number, v = 0.34) => {
    tone(t, 2093, { d: 1.5, v, a: 0.002, wet: 0.5 });
    tone(t, 4186, { d: 0.7, v: v * 0.16, a: 0.002, wet: 0.5 });
    tone(t, 2099, { d: 1.2, v: v * 0.22, a: 0.002 });
  };
  const steel = (t: number, v = 0.2, pitch = 1420) => {
    [1, 2.71, 4.13, 5.93].forEach((partial, i) =>
      tone(t, pitch * partial, {
        d: 1 / (1 + i * 0.7),
        v: v / (1 + i * 1.3),
        a: 0.001,
        wet: 0.45,
      }),
    );
    noise(t, { d: 0.05, v: v * 0.6, type: "highpass", f: 5000 });
  };
  const air = (t: number, d = 0.3, v = 0.3) =>
    noise(t, { d, v: v * 2.6, a: d * 0.4, f: 500, to: 3600, q: 0.8 });
  const hush = (t: number, d = 0.6, v = 0.14) => {
    noise(t, { d, v: v * 2, a: 0.05, type: "highpass", f: 2400, wet: 0 });
    noise(t, { d, v: v * 1.4, a: 0.05, f: 900, q: 3, wet: 0 });
  };
  const tick = (t: number, v = 0.2, f = 5200) =>
    noise(t, { d: 0.035, v: v * 2.2, f, q: 2, a: 0.001, wet: 0.08 });

  /* Luminelle: a music box, and a glass bell when a pearl blooms. */
  const chime = (t: number, pitch: number, v = 0.24) => {
    tone(t, pitch, { d: 1.3, v, a: 0.002, wet: 0.5 });
    tone(t, pitch * 2.76, { d: 0.45, v: v * 0.26, a: 0.001, wet: 0.4 });
    tone(t, pitch * 5.4, { d: 0.16, v: v * 0.12, a: 0.001 });
  };
  const bell = (t: number, v = 0.12) =>
    [1568, 1976, 2349, 3136, 3951].forEach((pitch, i) =>
      tone(t + i * 0.045, pitch, {
        d: 1.5 - i * 0.16,
        v: v / (1 + i * 0.2),
        a: 0.003,
        wet: 0.7,
      }),
    );
  const boing = (t: number, v = 0.3) => {
    const { frequency } = tone(t, 210, { d: 0.42, v, type: "triangle", wet: 0.1 });
    const from = at(t);
    frequency.cancelScheduledValues(from);
    for (let i = 0; i < 9; i++) {
      frequency.linearRampToValueAtTime(
        330 + (i % 2 ? 150 : -90) / (1 + i * 0.32),
        from + i * 0.045,
      );
    }
  };
  const giggle = (t: number, v = 0.12) =>
    [0, 0.08, 0.15, 0.24, 0.31].forEach((later, i) =>
      tone(t + later, 900 + (i % 2) * 260, { d: 0.08, v, to: 1300, wet: 0.2 }),
    );

  /* Gridforge: plates cascade, one heavy strike, a ratchet-click. */
  const plate = (t: number, v = 0.16, pitch = 520) => {
    [1, 1.61, 2.83].forEach((partial, i) =>
      tone(t, pitch * partial, {
        type: "triangle",
        d: 0.16 / (1 + i * 0.4),
        v: v / (1 + i),
        a: 0.001,
        wet: 0.15,
      }),
    );
    noise(t, { d: 0.05, v: v * 0.9, f: 2100, q: 1.4 });
  };
  const cascade = (t: number, count = 8, gap = 0.05, v = 0.13) => {
    for (let i = 0; i < count; i++) plate(t + i * gap, v, 760 - i * 48);
  };
  const strike = (t: number, v = 0.75) => {
    tone(t, 150, { d: 0.75, v, to: 36, a: 0.002, wet: 0.25 });
    noise(t, { d: 0.2, v: v * 0.6, type: "lowpass", f: 1100, to: 160 });
    [310, 497, 811].forEach((pitch, i) =>
      tone(t, pitch, { type: "triangle", d: 0.5 - i * 0.1, v: v * 0.2, a: 0.001, wet: 0.5 }),
    );
  };
  const thud = (t: number, pitch = 110, v = 0.5) => {
    tone(t, pitch, { d: 0.3, v, to: pitch * 0.45, a: 0.002, wet: 0.12 });
    noise(t, { d: 0.07, v: v * 0.45, type: "lowpass", f: 700 });
  };
  const ratchet = (t: number, v = 0.24) => {
    [0, 0.045, 0.085].forEach((later, i) =>
      noise(t + later, {
        d: 0.022,
        v: v * (i === 2 ? 1.3 : 0.7),
        f: 3100 - i * 500,
        q: 3,
        a: 0.001,
        wet: 0.1,
      }),
    );
    tone(t + 0.085, 880, { type: "square", d: 0.04, v: v * 0.22, a: 0.001 });
  };
  const hum = (t: number, d = 1, v = 0.12) => {
    tone(t, 98, { type: "sawtooth", d, v: v * 0.4, a: d * 0.25, wet: 0.2 });
    tone(t, 196, { d, v, a: d * 0.25, wet: 0.2 });
  };
  const ping = (t: number, v = 0.24) => tone(t, 1318, { d: 1, v, a: 0.002, wet: 0.7 });
  const chirp = (t: number, v = 0.15) => {
    tone(t, 1500, { d: 0.09, v, to: 2700, wet: 0.15 });
    tone(t + 0.11, 1900, { d: 0.14, v, to: 3300, wet: 0.15 });
  };
  const sparks = (t: number, d = 0.6, v = 0.2) => {
    for (let i = 0; i < d * 26; i++) {
      noise(t + i / 26 + Math.random() * 0.02, {
        d: 0.02 + Math.random() * 0.03,
        v: v * (0.35 + Math.random()),
        type: "highpass",
        f: 3200 + Math.random() * 2600,
        a: 0.001,
        wet: 0.06,
      });
    }
  };
  const steam = (t: number, d = 1.1, v = 0.24) =>
    noise(t, { d, v, a: 0.03, type: "highpass", f: 5200, to: 1700, wet: 0.2 });
  const buzz = (t: number, d = 0.5, v = 0.07) => {
    tone(t, 118, { type: "square", d, v, a: 0.01, wet: 0 });
    tone(t, 125, { type: "square", d, v: v * 0.8, a: 0.01, wet: 0 });
  };

  const stop = () => {
    bus.gain.setTargetAtTime(0, context.currentTime, 0.02);
    send.gain.setTargetAtTime(0, context.currentTime, 0.02);
    setTimeout(() => {
      bus.disconnect();
      send.disconnect();
    }, 200);
  };

  return {
    tone,
    noise,
    hikari,
    steel,
    air,
    hush,
    tick,
    chime,
    bell,
    boing,
    giggle,
    plate,
    cascade,
    strike,
    thud,
    ratchet,
    hum,
    ping,
    chirp,
    sparks,
    steam,
    buzz,
    stop,
  };
}

/**
 * Where the powers send their sound. Wrap your app in `AnuimeSoundContext` to put them behind your
 * own switch and volume. Without one, a power plays only when its `sound` prop is on.
 */
export type AnuimeSoundDesk = {
  /** False while the visitor has the sound off. */
  on: boolean;
  /** Plays a score and returns a way to stop it. */
  play: (score: AnuimeScore, rate?: number) => () => void;
  setOn?: (on: boolean) => void;
  /** From 0 to 1. */
  volume?: number;
  setVolume?: (volume: number) => void;
  /** Loudness now, from low notes to high, for a picture of the sound. */
  levels?: () => Uint8Array | null;
};

export const AnuimeSoundContext = createContext<AnuimeSoundDesk | null>(null);

export function useAnuimeSoundDesk() {
  return useContext(AnuimeSoundContext);
}

type Player = {
  kit: AnuimeSoundKit;
  out: GainNode;
  analyser: AnalyserNode;
};
let player: Player | null = null;
let loudness = 0.7;

function wake() {
  if (typeof window === "undefined" || typeof AudioContext === "undefined") return null;
  if (!player) {
    const context = new AudioContext();
    const out = context.createGain();
    const limiter = context.createDynamicsCompressor();
    const analyser = context.createAnalyser();
    out.gain.value = loudness;
    limiter.threshold.value = -9;
    limiter.ratio.value = 12;
    analyser.fftSize = 512;
    out.connect(limiter);
    limiter.connect(analyser);
    analyser.connect(context.destination);
    player = { kit: createAnuimeSoundKit(context, out), out, analyser };
  }
  if (player.kit.context.state === "suspended") void player.kit.context.resume();
  return player;
}

const silence = () => undefined;

/** The powers' own player, used when no `AnuimeSoundContext` is given. Call it from a click. */
export const anuimeSoundPlayer = {
  play(score: AnuimeScore, rate = 1): () => void {
    const awake = wake();
    if (!awake) return silence;
    const voice = createAnuimeVoice(awake.kit, rate);
    score(voice);
    return voice.stop;
  },
  setVolume(volume: number) {
    loudness = volume;
    if (player) player.out.gain.setTargetAtTime(volume, player.kit.context.currentTime, 0.03);
  },
  levels() {
    if (!player) return null;
    const bins = new Uint8Array(player.analyser.frequencyBinCount);
    player.analyser.getByteFrequencyData(bins);
    return bins;
  },
};
