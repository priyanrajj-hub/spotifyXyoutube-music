import { Track } from '../types';

export interface MusicProvider {
  id: string;
  name: string;
  license: string;
  search(query: string): Promise<Track[]>;
  getTrack?(id: string): Promise<Track | null>;
  getStreamUrl(track: Track): string;
}

class ProviderRegistry {
  private providers = new Map<string, MusicProvider>();

  public register(provider: MusicProvider): void {
    this.providers.set(provider.id, provider);
  }

  public getAll(): MusicProvider[] {
    return Array.from(this.providers.values());
  }

  public get(id: string): MusicProvider | undefined {
    return this.providers.get(id);
  }

  public async searchAll(query: string): Promise<Track[]> {
    const results = await Promise.allSettled(
      this.getAll().map((p) => p.search(query))
    );
    const merged: Track[] = [];
    for (const r of results) {
      if (r.status === 'fulfilled') {
        merged.push(...r.value);
      }
    }
    return merged;
  }
}

export const providerRegistry = new ProviderRegistry();
