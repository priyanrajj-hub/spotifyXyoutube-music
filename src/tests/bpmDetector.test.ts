import { describe, expect, it } from 'vitest';
import { BpmAndBeatDetector } from '../audio/bpmDetector';

describe('BPM and Beat Detector', () => {
  it('returns idle state when not playing', () => {
    const detector = new BpmAndBeatDetector();
    const spec = new Uint8Array(64);
    const res = detector.update(spec, false, 1000);
    expect(res.danceState).toBe('idle');
    expect(res.beat).toBe(false);
  });

  it('estimates BPM from periodic energy spikes', () => {
    const detector = new BpmAndBeatDetector();
    const silent = new Uint8Array(64);
    const loud = new Uint8Array(64).fill(220);

    // Simulate 120 BPM (500ms interval)
    for (let i = 0; i < 6; i++) {
      detector.update(silent, true, i * 500);
      detector.update(loud, true, i * 500 + 50);
    }
    const final = detector.update(loud, true, 3050);
    expect(final.bpm).toBeGreaterThanOrEqual(100);
    expect(final.bpm).toBeLessThanOrEqual(140);
  });
});
