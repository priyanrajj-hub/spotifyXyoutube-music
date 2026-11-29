import { describe, expect, it } from 'vitest';
import { computePlaybackBadge } from '../playback/resolver';

describe('Truthful Playback Badge & Duration Check', () => {
  it('forces PREVIEW 30s when playable duration < 60s and catalog length > 90s', () => {
    const badge = computePlaybackBadge({
      id: 'custom-1',
      sourceType: 'url',
      duration: 215,
      playableDuration: 30,
      isPodcast: false,
    });
    expect(badge).toBe('PREVIEW 30s');
  });

  it('returns FULL (open) for Audius and local tracks', () => {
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
  });

  it('returns FULL (official player) when YouTube/Spotify/Apple player is active', () => {
    expect(
      computePlaybackBadge(
        {
          id: 'itunes-999',
          sourceType: 'url',
          duration: 210,
          playableDuration: 30,
        },
        'youtube'
      )
    ).toBe('FULL (official player)');
  });
});
