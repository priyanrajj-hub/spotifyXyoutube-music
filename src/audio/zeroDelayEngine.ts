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

export const EQ_FREQUENCIES = [32, 64, 125, 250, 500, 1000, 2000, 4000, 8000, 16000] as const;

export const EQ_PRESETS: Record<string, { label: string; gains: number[] }> = {
  flat: { label: 'Flat (Studio)', gains: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0] },
  bass: { label: 'Sub-Bass Boost', gains: [8, 7, 5, 2, 0, 0, 1, 2, 2, 1] },
  electronic: { label: 'Electronic / Club', gains: [6, 5, 3, -1, 0, 1, 3, 4, 6, 5] },
  vocal: { label: 'Podcast / Vocal', gains: [-3, -2, -1, 1, 3, 5, 5, 3, 1, 0] },
  night: { label: 'Late Night Warm', gains: [3, 3, 2, 1, 0, 0, -1, -2, -3, -4] },
  spatial: { label: 'Spatial Surround', gains: [5, 4, 1, -2, 0, 2, 4, 5, 5, 4] },
};

class ZeroDelayAudioEngine {
  private audio: HTMLAudioElement;
  private directAudio: HTMLAudioElement;
  private useDirect = false;
  private ctx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private gainNode: GainNode | null = null;
  private eqFilters: BiquadFilterNode[] = [];
  private eqGains: number[] = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  private sourceNode: MediaElementAudioSourceNode | null = null;
  private spectrumData: Uint8Array = new Uint8Array(128);
  private urlCache = new Map<string, string>();
  private lastBeatTime = 0;
  private prevBass = 0;
  private playbackRate = 1;

  constructor() {
    this.audio = new Audio();
    this.audio.crossOrigin = 'anonymous';
    this.audio.preload = 'auto';

    // Direct HTMLAudioElement without crossOrigin for podcast CDNs (anchor.fm, megaphone, etc.)
    this.directAudio = new Audio();
    this.directAudio.preload = 'auto';
  }

  private ensureContext() {
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      this.ctx = new AudioCtx();
      this.analyser = this.ctx.createAnalyser();
      this.analyser.fftSize = 256;
      this.analyser.smoothingTimeConstant = 0.78;
      this.gainNode = this.ctx.createGain();
      this.sourceNode = this.ctx.createMediaElementSource(this.audio);

      // Build 6-band parametric/graphic EQ chain
      this.eqFilters = EQ_FREQUENCIES.map((freq, idx) => {
        const filter = this.ctx!.createBiquadFilter();
        filter.type = idx === 0 ? 'lowshelf' : idx === EQ_FREQUENCIES.length - 1 ? 'highshelf' : 'peaking';
        filter.frequency.value = freq;
        filter.Q.value = 1.1;
        filter.gain.value = this.eqGains[idx] || 0;
        return filter;
      });

      let prevNode: AudioNode = this.sourceNode;
      for (const filter of this.eqFilters) {
        prevNode.connect(filter);
        prevNode = filter;
      }
      prevNode.connect(this.analyser);
      this.analyser.connect(this.gainNode);
      this.gainNode.connect(this.ctx.destination);
      this.spectrumData = new Uint8Array(this.analyser.frequencyBinCount);
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume();
    }
  }

  public setEqBand(index: number, gainDb: number): void {
    const clamped = Math.max(-12, Math.min(12, gainDb));
    this.eqGains[index] = clamped;
    if (this.eqFilters[index]) {
      this.eqFilters[index].gain.value = clamped;
    }
  }

  public setEqGains(gains: number[]): void {
    gains.forEach((g, idx) => this.setEqBand(idx, g));
  }

  public getEqGains(): number[] {
    return [...this.eqGains];
  }

  public setPlaybackRate(rate: number): void {
    const clamped = Math.max(0.5, Math.min(3.0, rate));
    this.playbackRate = clamped;
    this.audio.playbackRate = clamped;
    this.directAudio.playbackRate = clamped;
  }

  public async resolveTrackUrl(track: Track): Promise<string> {
    const cached = this.urlCache.get(track.id);
    if (cached) return cached;

    try {
      const blob = await getAudioBlob(track.id);
      if (blob) {
        const objUrl = URL.createObjectURL(blob);
        this.urlCache.set(track.id, objUrl);
        return objUrl;
      }
    } catch {
      // Fallback
    }

    if (track.sourceType === 'synth' && track.synthPreset) {
      const blob = generateSynthWavBlob(track.synthPreset, track.duration);
      const objUrl = URL.createObjectURL(blob);
      this.urlCache.set(track.id, objUrl);
      return objUrl;
    }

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
      // Ignore
    }
  }

  public async playTrack(track: Track): Promise<void> {
    const url = await this.resolveTrackUrl(track);

    // Podcast CDNs (anchor.fm, megaphone, podbean, etc.) often lack CORS headers:
    // play directly on directAudio so the browser never blocks playback.
    if (track.isPodcast) {
      this.audio.pause();
      this.useDirect = true;
      if (this.directAudio.src !== url) {
        this.directAudio.src = url;
        this.directAudio.load();
      }
      this.directAudio.currentTime = 0;
      this.directAudio.playbackRate = this.playbackRate;
      await this.directAudio.play();
      return;
    }

    this.directAudio.pause();
    this.useDirect = false;
    this.ensureContext();
    if (this.audio.src !== url) {
      this.audio.src = url;
      this.audio.load();
    }
    this.audio.currentTime = 0;
    this.audio.playbackRate = this.playbackRate;
    try {
      await this.audio.play();
    } catch {
      // Automatic fallback to directAudio if remote host lacks CORS headers
      this.audio.pause();
      this.useDirect = true;
      this.directAudio.src = url;
      this.directAudio.load();
      this.directAudio.currentTime = 0;
      this.directAudio.playbackRate = this.playbackRate;
      await this.directAudio.play();
    }
  }

  public async resume(): Promise<void> {
    if (this.useDirect) {
      this.directAudio.playbackRate = this.playbackRate;
      await this.directAudio.play();
      return;
    }
    this.ensureContext();
    this.audio.playbackRate = this.playbackRate;
    await this.audio.play();
  }

  public pause(): void {
    this.audio.pause();
    this.directAudio.pause();
  }

  public seek(seconds: number): void {
    const active = this.useDirect ? this.directAudio : this.audio;
    if (Number.isFinite(seconds)) {
      active.currentTime = Math.max(0, Math.min(seconds, active.duration || seconds));
    }
  }

  public setVolume(vol: number): void {
    const clamped = Math.max(0, Math.min(1, vol));
    this.audio.volume = clamped;
    this.directAudio.volume = clamped;
    if (this.gainNode) {
      this.gainNode.gain.value = clamped;
    }
  }

  public getCurrentTime(): number {
    const active = this.useDirect ? this.directAudio : this.audio;
    return active.currentTime || 0;
  }

  public getDuration(): number {
    const active = this.useDirect ? this.directAudio : this.audio;
    return Number.isFinite(active.duration) ? active.duration : 0;
  }

  public getElement(): HTMLAudioElement {
    return this.audio;
  }

  public getDirectElement(): HTMLAudioElement {
    return this.directAudio;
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
