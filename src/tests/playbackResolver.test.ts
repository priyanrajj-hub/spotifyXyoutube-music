import { describe, expect, it } from 'vitest';
import { computePlaybackBadge } from '../playback/resolver';

describe('AIZEN 100% Full-Length Playback Check', () => {
  it('returns FULL (official player) for catalog songs without any 30s cutoffs', () => {
    const badge = computePlaybackBadge({
      id: 'custom-1',
      sourceType: 'url',
      duration: 215,
      playableDuration: 215,
      isPodcast: false,
    });
    expect(badge).toBe('FULL (official player)');
  });

  it('returns FULL (open) for Audius, podcast, and local tracks', () => {
    expect(
      computePlaybackBadge({
        id: 'audius-123',
        sourceType: 'url',
        duration: 240,
        playableDuration: 240,
      })
    ).toBe('FULL (open)');

    expect(
      computePlaybackBadge({
        id: 'local-1',
        sourceType: 'local',
        duration: 180,
      })
    ).toBe('FULL (open)');

    expect(
      computePlaybackBadge({
        id: 'pod-123',
        sourceType: 'url',
        duration: 3600,
        isPodcast: true,
      })
    ).toBe('FULL (open)');
  });

  it('returns FULL (official player) when YouTube player is active', () => {
    expect(
      computePlaybackBadge(
        {
          id: 'itunes-999',
          sourceType: 'url',
          duration: 210,
          playableDuration: 210,
        },
        'youtube'
      )
    ).toBe('FULL (official player)');
  });
});
