import { Track } from '../types';

type SynthPreset = NonNullable<Track['synthPreset']>;

interface PresetConfig {
  bpm: number;
  chords: number[][];
  bassNotes: number[];
  arpNotes: number[];
  waveMix: 'saw' | 'sine' | 'triangle';
}

const PRESETS: Record<SynthPreset, PresetConfig> = {
  'neon-drift': {
    bpm: 118,
    chords: [
      [220.0, 261.63, 329.63, 392.0], // Am7
      [174.61, 220.0, 261.63, 349.23], // Fmaj7
      [196.0, 246.94, 293.66, 392.0], // G6
      [164.81, 196.0, 246.94, 329.63], // Em7
    ],
    bassNotes: [55.0, 43.65, 49.0, 41.2],
    arpNotes: [440, 523.25, 659.25, 783.99, 659.25, 523.25],
    waveMix: 'saw',
  },
  'midnight-pulse': {
    bpm: 124,
    chords: [
      [146.83, 174.61, 220.0, 261.63], // Dm7
      [116.54, 146.83, 174.61, 220.0], // Bbmaj7
      [130.81, 164.81, 196.0, 246.94], // Cmaj7
      [110.0, 130.81, 164.81, 196.0], // Am7
    ],
    bassNotes: [36.71, 29.14, 32.7, 27.5],
    arpNotes: [293.66, 349.23, 440, 523.25, 440, 349.23],
    waveMix: 'triangle',
  },
  'cyber-lotus': {
    bpm: 108,
    chords: [
      [164.81, 196.0, 246.94, 293.66], // Em7
      [130.81, 164.81, 196.0, 246.94], // Cmaj7
      [146.83, 185.0, 220.0, 277.18], // Dmaj7
      [123.47, 146.83, 185.0, 220.0], // Bm7
    ],
    bassNotes: [41.2, 32.7, 36.71, 30.87],
    arpNotes: [329.63, 392.0, 493.88, 587.33, 493.88, 392.0],
    waveMix: 'sine',
  },
  'solar-flare': {
    bpm: 128,
    chords: [
      [174.61, 220.0, 261.63, 329.63], // Fmaj7
      [196.0, 246.94, 293.66, 349.23], // G7
      [220.0, 261.63, 329.63, 392.0], // Am7
      [130.81, 164.81, 196.0, 261.63], // C
    ],
    bassNotes: [43.65, 49.0, 55.0, 32.7],
    arpNotes: [349.23, 440, 523.25, 659.25, 523.25, 440],
    waveMix: 'saw',
  },
  'velvet-bass': {
    bpm: 96,
    chords: [
      [130.81, 155.56, 196.0, 233.08], // Cm7
      [103.83, 130.81, 155.56, 196.0], // Abmaj7
      [116.54, 146.83, 174.61, 207.65], // Bb7
      [98.0, 116.54, 146.83, 174.61], // Gm7
    ],
    bassNotes: [32.7, 25.96, 29.14, 24.5],
    arpNotes: [261.63, 311.13, 392.0, 466.16, 392.0, 311.13],
    waveMix: 'sine',
  },
  'starlight-echo': {
    bpm: 122,
    chords: [
      [196.0, 246.94, 293.66, 369.99], // Gmaj7
      [164.81, 196.0, 246.94, 293.66], // Em7
      [130.81, 164.81, 196.0, 246.94], // Cmaj7
      [146.83, 185.0, 220.0, 293.66], // D
    ],
    bassNotes: [49.0, 41.2, 32.7, 36.71],
    arpNotes: [392.0, 493.88, 587.33, 739.99, 587.33, 493.88],
    waveMix: 'triangle',
  },
};

function encodeWav(samplesL: Float32Array, samplesR: Float32Array, sampleRate: number): Blob {
  const numFrames = samplesL.length;
  const buffer = new ArrayBuffer(44 + numFrames * 4);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + numFrames * 4, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true); // PCM
  view.setUint16(20, 1, true); // Linear PCM
  view.setUint16(22, 2, true); // Stereo
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 4, true);
  view.setUint16(32, 4, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, numFrames * 4, true);

  let offset = 44;
  for (let i = 0; i < numFrames; i++) {
    const l = Math.max(-1, Math.min(1, samplesL[i]));
    const r = Math.max(-1, Math.min(1, samplesR[i]));
    view.setInt16(offset, l < 0 ? l * 0x8000 : l * 0x7fff, true);
    view.setInt16(offset + 2, r < 0 ? r * 0x8000 : r * 0x7fff, true);
    offset += 4;
  }

  return new Blob([buffer], { type: 'audio/wav' });
}

/**
 * Generates a musical stereo WAV track with beat-synced kick, hi-hat, sub-bass,
 * warm pad chords, and stereo arpeggio in ~15ms for zero-delay offline playback.
 */
export function generateSynthWavBlob(preset: SynthPreset, durationSec = 32): Blob {
  const cfg = PRESETS[preset];
  const sampleRate = 22050; // Crisp & super fast to synthesize
  const totalSamples = Math.floor(sampleRate * durationSec);
  const L = new Float32Array(totalSamples);
  const R = new Float32Array(totalSamples);

  const beatDur = 60 / cfg.bpm;
  const barDur = beatDur * 4;

  // Deterministic pseudo-noise for hi-hat
  let seed = 1337;
  const nextNoise = () => {
    seed = (seed * 16807) % 2147483647;
    return (seed / 2147483647) * 2 - 1;
  };

  for (let i = 0; i < totalSamples; i++) {
    const t = i / sampleRate;
    const barIndex = Math.floor(t / barDur) % cfg.chords.length;
    const beatPos = (t % beatDur) / beatDur;
    const eighthPos = (t % (beatDur * 0.5)) / (beatDur * 0.5);

    // 1. Punchy 4-on-the-floor kick drum
    let kick = 0;
    if (beatPos < 0.35) {
      const env = Math.exp(-beatPos * 14);
      const pitch = 44 + 130 * Math.exp(-beatPos * 26);
      kick = Math.sin(2 * Math.PI * pitch * (beatPos * beatDur)) * env * 0.65;
    }

    // 2. Crisp off-beat hi-hat
    let hat = 0;
    if (eighthPos > 0.5 && eighthPos < 0.65) {
      const hEnv = Math.exp(-(eighthPos - 0.5) * 35);
      hat = nextNoise() * hEnv * 0.12;
    }

    // 3. Sub-bass groove
    const bassFreq = cfg.bassNotes[barIndex];
    const sidechain = 0.35 + 0.65 * Math.min(1, beatPos * 2.2);
    const bass = Math.sin(2 * Math.PI * bassFreq * t) * sidechain * 0.36;

    // 4. Warm stereo pad chord
    const chord = cfg.chords[barIndex];
    let padL = 0;
    let padR = 0;
    for (let c = 0; c < chord.length; c++) {
      const f = chord[c];
      const detune = c % 2 === 0 ? 1.003 : 0.997;
      let osc = 0;
      if (cfg.waveMix === 'saw') {
        const p = (f * t) % 1;
        osc = (p * 2 - 1) * 0.25 + Math.sin(2 * Math.PI * f * detune * t) * 0.75;
      } else if (cfg.waveMix === 'triangle') {
        const p = (f * t) % 1;
        osc = 4 * Math.abs(p - 0.5) - 1;
      } else {
        osc = Math.sin(2 * Math.PI * f * t);
      }
      if (c % 2 === 0) padL += osc;
      else padR += osc;
    }
    padL = (padL / 2) * sidechain * 0.18;
    padR = (padR / 2) * sidechain * 0.18;

    // 5. Sparkling stereo arpeggio
    const arpStep = Math.floor(t / (beatDur * 0.5)) % cfg.arpNotes.length;
    const arpFreq = cfg.arpNotes[arpStep];
    const arpEnv = Math.exp(-eighthPos * 6);
    const arp = Math.sin(2 * Math.PI * arpFreq * t) * arpEnv * 0.16;
    const pan = 0.5 + 0.4 * Math.sin(t * 1.8);

    // Smooth fade-in and fade-out
    const fadeIn = Math.min(1, t / 0.4);
    const fadeOut = Math.min(1, (durationSec - t) / 0.8);
    const masterEnv = fadeIn * fadeOut;

    L[i] = (kick + hat + bass + padL + arp * (1 - pan * 0.6)) * masterEnv;
    R[i] = (kick - hat * 0.7 + bass + padR + arp * (0.4 + pan * 0.6)) * masterEnv;
  }

  return encodeWav(L, R, sampleRate);
}
