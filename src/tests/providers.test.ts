import { describe, expect, it } from 'vitest';
import { providerRegistry, MusicProvider } from '../providers/musicProvider';
import { Track } from '../types';

describe('Provider Registry', () => {
  it('registers and queries a MusicProvider', async () => {
    const mockTrack: Track = {
      id: 'mock-1',
      title: 'Mock Song',
      artist: 'Mock Artist',
      album: 'Test',
      genre: 'Electronic',
      duration: 120,
      bpm: 120,
      coverGradient: 'from-cyan-500 to-purple-500',
      coverEmoji: '🎵',
      sourceType: 'url',
      audioUrl: 'https://example.com/test.mp3',
      lyrics: [],
      downloaded: false,
      sizeBytes: 0,
      addedAt: 0,
    };

    const mockProvider: MusicProvider = {
      id: 'mock-provider',
      name: 'Mock',
      license: 'CC-BY',
      async search() {
        return [mockTrack];
      },
      getStreamUrl(t) {
        return t.audioUrl || '';
      },
    };

    providerRegistry.register(mockProvider);
    const results = await providerRegistry.searchAll('Mock');
    expect(results.some((t) => t.id === 'mock-1')).toBe(true);
  });
});
