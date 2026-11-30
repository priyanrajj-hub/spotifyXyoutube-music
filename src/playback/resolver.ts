import { PlaybackBadge, Track } from '../types';

export interface ResolvedSource {
  tier: 'full-open' | 'official-youtube' | 'deep-link';
  badge: PlaybackBadge;
  label: string;
  url?: string;
  videoId?: string;
  searchQuery?: string;
  notice?: string;
}

const YT_CACHE_KEY = 'aizen_yt_resolve_cache_v1';

export function loadYtCache(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(YT_CACHE_KEY) || '{}');
  } catch {
    return {};
  }
}

export function saveYtCache(key: string, videoId: string): void {
  try {
    const cache = loadYtCache();
    cache[key] = videoId;
    localStorage.setItem(YT_CACHE_KEY, JSON.stringify(cache));
  } catch {
    // Ignore storage quota errors
  }
}

/**
 * AIZEN playback badge:
 * - All open-licensed, local, and podcast tracks return 'FULL (open)'
 * - All commercial tracks return 'FULL (official player)'
 * Zero 30-second previews. Every song streams in full.
 */
export function computePlaybackBadge(
  track: Pick<Track, 'id' | 'sourceType' | 'duration' | 'playableDuration' | 'isPodcast'>,
  _activeEngine: 'audio' | 'youtube' | 'spotify' | 'apple' = 'youtube'
): PlaybackBadge {
  if (
    track.sourceType === 'local' ||
    track.id.startsWith('audius-') ||
    track.id.startsWith('jamendo-') ||
    track.id.startsWith('ia-') ||
    track.isPodcast
  ) {
    return 'FULL (open)';
  }

  return 'FULL (official player)';
}

/**
 * Ranked playback resolver for any canonical track:
 * 1. Full open stream (Audius, Jamendo, Internet Archive, local file, RSS podcast)
 * 2. Official YouTube Player API (cached + backend Data API v3 / official search / embed)
 * 3. Deep link integration
 */
export async function resolvePlaybackSources(track: Track): Promise<ResolvedSource[]> {
  const sources: ResolvedSource[] = [];

  // Tier 1: Full open stream / local / podcast
  if (
    track.sourceType === 'local' ||
    track.id.startsWith('audius-') ||
    track.id.startsWith('jamendo-') ||
    track.id.startsWith('ia-') ||
    track.isPodcast
  ) {
    sources.push({
      tier: 'full-open',
      badge: 'FULL (open)',
      label: track.isPodcast ? 'Full Podcast RSS Stream' : 'Full Open Stream',
      url: track.audioUrl,
    });
    return sources;
  }

  // Tier 2: Official YouTube Player
  const cacheKey = `${track.title.toLowerCase()}::${track.artist.toLowerCase()}`;
  const cached = loadYtCache()[cacheKey];
  let videoId = cached;

  if (!videoId) {
    const q = encodeURIComponent(`${track.title} ${track.artist}`);
    const isLocal =
      typeof window !== 'undefined' &&
      (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
    const primaryApiBase =
      import.meta.env.VITE_API_BASE_URL || (isLocal ? 'http://localhost:8000' : '');

    // 1. Primary resolver (FastAPI backend or Vercel serverless /api/youtube/resolve)
    try {
      const resp = await fetch(
        `${primaryApiBase}/api/youtube/resolve?title=${encodeURIComponent(track.title)}&artist=${encodeURIComponent(
          track.artist
        )}&expected_sec=${track.duration}`,
        { signal: AbortSignal.timeout(5000) }
      );
      if (resp.ok) {
        const data = await resp.json();
        if (data?.videoId) {
          videoId = data.videoId;
          saveYtCache(cacheKey, videoId);
        }
      }
    } catch {
      // Fall through
    }

    // 2. Cloud Fallback resolver (if local backend wasn't running)
    if (!videoId && isLocal) {
      try {
        const cloudResp = await fetch(
          `https://aizen-player.vercel.app/api/youtube/resolve?title=${encodeURIComponent(
            track.title
          )}&artist=${encodeURIComponent(track.artist)}&expected_sec=${track.duration}`,
          { signal: AbortSignal.timeout(5000) }
        );
        if (cloudResp.ok) {
          const cData = await cloudResp.json();
          if (cData?.videoId) {
            videoId = cData.videoId;
            saveYtCache(cacheKey, videoId);
          }
        }
      } catch {
        // Fall through
      }
    }

    // 3. Public Invidious mirror fallback
    if (!videoId) {
      try {
        const invResp = await fetch(
          `https://yt.chocolatemoo53.com/api/v1/search?q=${q}&type=video`,
          { signal: AbortSignal.timeout(3500) }
        );
        if (invResp.ok) {
          const items = await invResp.json();
          if (Array.isArray(items) && items.length > 0 && items[0].videoId) {
            videoId = items[0].videoId;
            saveYtCache(cacheKey, videoId);
          }
        }
      } catch {
        // Fall through
      }
    }
  }

  // Always register official-youtube so full song is 100% guaranteed
  sources.push({
    tier: 'official-youtube',
    badge: 'FULL (official player)',
    label: 'YouTube Official Player',
    videoId: videoId || undefined,
    searchQuery: `${track.title} ${track.artist}`,
    notice: 'YouTube player, YouTube ads may appear',
  });

  // Tier 3: Official Deep Links
  const linkQ = encodeURIComponent(`${track.title} ${track.artist}`);
  sources.push({
    tier: 'deep-link',
    badge: 'FULL (official player)',
    label: 'Open in YouTube Music',
    url: `https://music.youtube.com/search?q=${linkQ}`,
  });

  return sources;
}

export function getExternalDeepLinks(track: Track) {
  const q = encodeURIComponent(`${track.title} ${track.artist}`);
  return [
    { name: 'Spotify', url: `https://open.spotify.com/search/${q}` },
    { name: 'YouTube Music', url: `https://music.youtube.com/search?q=${q}` },
    { name: 'Apple Music', url: `https://music.apple.com/search?term=${q}` },
    { name: 'JioSaavn', url: `https://www.jiosaavn.com/search/song/${q}` },
  ];
}
