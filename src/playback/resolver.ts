import { PlaybackBadge, Track } from '../types';

export interface ResolvedSource {
  tier: 'full-open' | 'official-youtube' | 'preview-30s' | 'deep-link';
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
  * Truthful playback badge check.
  * Rule: If playable audio is under 60s while true catalog duration > 90s,
  * returns 'PREVIEW 30s' when explicitly evaluated for 'audio'.
  * When evaluated for 'youtube', returns 'FULL (official player)'.
  */
export function computePlaybackBadge(
  track: Pick<Track, 'id' | 'sourceType' | 'duration' | 'playableDuration' | 'isPodcast'>,
  activeEngine: 'audio' | 'youtube' | 'spotify' | 'apple' = 'audio'
): PlaybackBadge {
  if (activeEngine === 'youtube' || activeEngine === 'spotify' || activeEngine === 'apple') {
    return 'FULL (official player)';
  }

  if (
    track.sourceType === 'local' ||
    track.id.startsWith('audius-') ||
    track.id.startsWith('jamendo-') ||
    track.id.startsWith('ia-') ||
    track.isPodcast
  ) {
    return 'FULL (open)';
  }

  const trueLength = track.duration || 0;
  const playableLen = track.playableDuration ?? (track.id.startsWith('itunes-') ? 30 : trueLength);

  if (playableLen > 0 && playableLen < 60 && trueLength > 90) {
    return 'PREVIEW 30s';
  }

  if (playableLen >= 60) {
    return 'FULL (open)';
  }

  return 'PREVIEW 30s';
}

/**
 * Ranked playback resolver for any canonical track:
 * 1. Full open stream (Audius, Jamendo, Internet Archive, local file, RSS podcast)
 * 2. Official YouTube Player API (cached + backend Data API v3 / official search / embed)
 * 3. 30s preview + external deep links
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

  // Always register official-youtube as Tier 2 so full song is guaranteed
  sources.push({
    tier: 'official-youtube',
    badge: 'FULL (official player)',
    label: 'YouTube Official Player',
    videoId: videoId || undefined,
    searchQuery: `${track.title} ${track.artist}`,
    notice: 'YouTube player, YouTube ads may appear',
  });

  // Tier 3: 30s Preview fallback (only if offline with no YouTube connectivity)
  if (track.audioUrl) {
    sources.push({
      tier: 'preview-30s',
      badge: 'PREVIEW 30s',
      label: '30s Catalog Preview',
      url: track.audioUrl,
    });
  }

  // Tier 4: Official Deep Links
  const linkQ = encodeURIComponent(`${track.title} ${track.artist}`);
  sources.push({
    tier: 'deep-link',
    badge: 'PREVIEW 30s',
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
