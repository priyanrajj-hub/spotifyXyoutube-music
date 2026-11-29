export type DanceState = 'idle' | 'groove' | 'hype' | 'chorus' | 'outro';

export class BpmAndBeatDetector {
  private prevSpectrum = new Float32Array(128);
  private beatTimestamps: number[] = [];
  private lastBeatMs = 0;
  private estimatedBpm = 120;

  public update(spectrum: Uint8Array, isPlaying: boolean, nowMs = performance.now()): {
    bpm: number;
    beat: boolean;
    flux: number;
    danceState: DanceState;
  } {
    if (!isPlaying) {
      return { bpm: this.estimatedBpm, beat: false, flux: 0, danceState: 'idle' };
    }

    let flux = 0;
    let energy = 0;
    const len = Math.min(spectrum.length, this.prevSpectrum.length);

    for (let i = 0; i < len; i++) {
      const curr = spectrum[i] / 255;
      energy += curr;
      const diff = curr - this.prevSpectrum[i];
      if (diff > 0) flux += diff;
      this.prevSpectrum[i] = curr;
    }

    const avgEnergy = len > 0 ? energy / len : 0;
    const normFlux = len > 0 ? flux / len : 0;

    let beat = false;
    if (normFlux > 0.045 && nowMs - this.lastBeatMs > 240) {
      beat = true;
      this.lastBeatMs = nowMs;
      this.beatTimestamps.push(nowMs);
      if (this.beatTimestamps.length > 16) {
        this.beatTimestamps.shift();
      }
      if (this.beatTimestamps.length >= 4) {
        const intervals: number[] = [];
        for (let i = 1; i < this.beatTimestamps.length; i++) {
          const dt = this.beatTimestamps[i] - this.beatTimestamps[i - 1];
          if (dt > 250 && dt < 1500) intervals.push(dt);
        }
        if (intervals.length >= 2) {
          const avgMs = intervals.reduce((a, b) => a + b, 0) / intervals.length;
          const rawBpm = Math.round(60000 / avgMs);
          if (rawBpm >= 70 && rawBpm <= 185) {
            this.estimatedBpm = rawBpm;
          }
        }
      }
    }

    let danceState: DanceState = 'groove';
    if (avgEnergy > 0.42 || normFlux > 0.08) danceState = 'chorus';
    else if (avgEnergy > 0.28) danceState = 'hype';
    else if (avgEnergy < 0.06) danceState = 'outro';

    return {
      bpm: this.estimatedBpm,
      beat,
      flux: normFlux,
      danceState,
    };
  }
}
