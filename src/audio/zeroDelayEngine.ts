import { Track } from '../types';
import { generateSynthWavBlob } from './synthGenerator';
import { getAudioBlob } from '../utils/indexedDb';

export interface AudioMetrics {
  bass: number;      // 0..1
  mid: number;       // 0..1
  treble: number;    // 0..1
  energy: number;    // 0..1
  beat: boolean;
  spectrum: Uint8Array;
}

class ZeroDelayAudioEngine {
  private audio: HTMLAudioElement;
  private ctx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private gainNode: GainNode | null = null;
  private sourceNode: MediaElementAudioSourceNode | null = null;
  private spectrumData: Uint8Array = new Uint8Array(128);
  private urlCache = new Map<string, string>();
  private lastBeatTime = 0;
  private prevBass = 0;

  constructor() {
    this.audio = new Audio();
    this.audio.crossOrigin = 'anonymous';
    this.audio.preload = 'auto';
  }

  private ensureContext() {
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.smoothingTimeConstant = 0.78;
      this.gainNode = this.ctx.createGain();
      this.sourceNode = this.ctx.createMediaElementSource(this.audio);
      this.sourceNode.connect(this.analyser);
      this.analyser.connect(this.gainNode);
      this.gainNode.connect(this.ctx.destination);
      this.spectrumData = new Uint8Array(this.analyser.frequencyBinCount);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  public async resolveTrackUrl(track: Track): Promise<string> {
    const cached = this.urlCache.get(track.id);
    if (cached) return cached;

    // 1. Check IndexedDB offline blob cache first (instant local playback)
    try {
      const blob = await getAudioBlob(track.id);
      if (blob) {
        const objUrl = URL.createObjectURL(blob);
        this.urlCache.set(track.id, objUrl);
        return objUrl;
      }
    } catch {
      // Fallback to source
    }

    // 2. Built-in zero-delay procedural synth track
    if (track.sourceType === 'synth' && track.synthPreset) {
      const blob = generateSynthWavBlob(track.synthPreset, track.duration);
      const objUrl = URL.createObjectURL(blob);
      this.urlCache.set(track.id, objUrl);
      return objUrl;
    }

    // 3. Direct URL or existing object URL
    if (track.audioUrl) {
      this.urlCache.set(track.id, track.audioUrl);
      return track.audioUrl;
    }

    throw new Error(`No playable audio source for track ${track.title}`);
  }

  public async prewarmTrack(track: Track): Promise<void> {
    try {
      await this.resolveTrackUrl(track);
    } catch {
      // Ignore prewarm errors
    }
  }

  public async playTrack(track: Track): Promise<void> {
    this.ensureContext();
    const url = await this.resolveTrackUrl(track);
    if (this.audio.src !== url) {
      this.audio.src = url;
      this.audio.load();
    }
    this.audio.currentTime = 0;
    await this.audio.play();
  }

  public async resume(): Promise<void> {
    this.ensureContext();
    await this.audio.play();
  }

  public pause(): void {
    this.audio.pause();
  }

  public seek(seconds: number): void {
    if (Number.isFinite(seconds)) {
      this.audio.currentTime = Math.max(0, Math.min(seconds, this.audio.duration || seconds));
    }
  }

  public setVolume(vol: number): void {
    const clamped = Math.max(0, Math.min(1, vol));
    this.audio.volume = clamped;
    if (this.gainNode) {
      this.gainNode.gain.value = clamped;
    }
  }

  public getCurrentTime(): number {
    return this.audio.currentTime || 0;
  }

  public getDuration(): number {
    return Number.isFinite(this.audio.duration) ? this.audio.duration : 0;
  }

  public getElement(): HTMLAudioElement {
    return this.audio;
  }

  public getMetrics(): AudioMetrics {
    if (!this.analyser) {
      return {
        bass: 0,
        mid: 0,
        treble: 0,
        energy: 0,
        beat: false,
        spectrum: this.spectrumData,
      };
    }

    this.analyser.getByteFrequencyData(this.spectrumData);
    const len = this.spectrumData.length;

    let bassSum = 0;
    let midSum = 0;
    let trebleSum = 0;

    const bassEnd = Math.floor(len * 0.14);
    const midEnd = Math.floor(len * 0.5);

    for (let i = 0; i < len; i++) {
      const v = this.spectrumData[i] / 255;
      if (i < bassEnd) bassSum += v;
      else if (i < midEnd) midSum += v;
      else trebleSum += v;
    }

    const bass = bassEnd > 0 ? bassSum / bassEnd : 0;
    const mid = midEnd - bassEnd > 0 ? midSum / (midEnd - bassEnd) : 0;
    const treble = len - midEnd > 0 ? trebleSum / (len - midEnd) : 0;
    const energy = bass * 0.45 + mid * 0.35 + treble * 0.2;

    const now = performance.now();
    const beat = bass > 0.52 && bass - this.prevBass > 0.08 && now - this.lastBeatTime > 220;
    if (beat) {
      this.lastBeatTime = now;
    }
    this.prevBass = bass;

    return {
      bass,
      mid,
      treble,
      energy,
      beat,
      spectrum: this.spectrumData,
    };
  }
}

export const audioEngine = new ZeroDelayAudioEngine();
