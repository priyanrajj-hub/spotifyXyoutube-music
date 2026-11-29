import { ListeningEvent, WrapSummary } from '../types';

export function getMonthKey(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export function getYearKey(date = new Date()): string {
  return String(date.getFullYear());
}

export function isFirstOfMonth(date = new Date()): boolean {
  return date.getDate() === 1;
}

export function isNewYearsDay(date = new Date()): boolean {
  return date.getMonth() === 0 && date.getDate() === 1;
}

export function formatMonthLabel(monthKey: string): string {
  const [y, m] = monthKey.split('-').map(Number);
  if (!y || !m) return monthKey;
  return new Date(y, m - 1, 1).toLocaleDateString(undefined, {
    month: 'long',
    year: 'numeric',
  });
}

function pickAura(genre: string | undefined, peakHour: number): string {
  if (peakHour >= 22 || peakHour < 4) return 'Midnight Neon Phantom';
  if (genre === 'Synthwave' || genre === 'Electronic') return 'Cybernetic Prism Rider';
  if (genre === 'Dance') return 'Solar Overdrive Dynamo';
  if (genre === 'Chillwave' || genre === 'Lo-Fi Bass') return 'Astral Velvet Dreamer';
  return 'Hyper-Spectrum Voyager';
}

export function computeWrapSummary(
  events: ListeningEvent[],
  periodType: 'month' | 'year',
  key: string
): WrapSummary {
  const filtered = events.filter((e) =>
    periodType === 'month' ? e.monthKey === key : e.yearKey === key
  );

  const periodLabel = periodType === 'month' ? formatMonthLabel(key) : `${key} Yearly Wrap`;

  if (filtered.length === 0) {
    return {
      periodLabel,
      periodType,
      totalMinutes: 0,
      totalPlays: 0,
      topTrack: null,
      topArtist: null,
      topGenre: null,
      peakHour: 20,
      vibeAura: 'Ready to Discover',
      streakDays: 0,
      topTracks: [],
    };
  }

  let totalSeconds = 0;
  const trackMap = new Map<string, { id: string; title: string; artist: string; seconds: number }>();
  const artistMap = new Map<string, number>();
  const genreMap = new Map<string, number>();
  const hourMap = new Map<number, number>();
  const daySet = new Set<string>();

  for (const ev of filtered) {
    totalSeconds += ev.seconds;
    const tEntry = trackMap.get(ev.trackId) || {
      id: ev.trackId,
      title: ev.title,
      artist: ev.artist,
      seconds: 0,
    };
    tEntry.seconds += ev.seconds;
    trackMap.set(ev.trackId, tEntry);

    artistMap.set(ev.artist, (artistMap.get(ev.artist) || 0) + ev.seconds);
    genreMap.set(ev.genre, (genreMap.get(ev.genre) || 0) + ev.seconds);
    hourMap.set(ev.hour, (hourMap.get(ev.hour) || 0) + ev.seconds);

    const d = new Date(ev.timestamp);
    daySet.add(`${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`);
  }

  const sortedTracks = Array.from(trackMap.values()).sort((a, b) => b.seconds - a.seconds);
  const sortedArtists = Array.from(artistMap.entries()).sort((a, b) => b[1] - a[1]);
  const sortedGenres = Array.from(genreMap.entries()).sort((a, b) => b[1] - a[1]);
  const sortedHours = Array.from(hourMap.entries()).sort((a, b) => b[1] - a[1]);

  const topTrackRaw = sortedTracks[0];
  const topArtistRaw = sortedArtists[0];
  const topGenreRaw = sortedGenres[0];
  const peakHour = sortedHours[0]?.[0] ?? 20;

  return {
    periodLabel,
    periodType,
    totalMinutes: Math.max(1, Math.round(totalSeconds / 60)),
    totalPlays: filtered.length,
    topTrack: topTrackRaw
      ? {
          title: topTrackRaw.title,
          artist: topTrackRaw.artist,
          minutes: Math.max(1, Math.round(topTrackRaw.seconds / 60)),
        }
      : null,
    topArtist: topArtistRaw
      ? {
          artist: topArtistRaw[0],
          minutes: Math.max(1, Math.round(topArtistRaw[1] / 60)),
        }
      : null,
    topGenre: topGenreRaw
      ? {
          genre: topGenreRaw[0],
          minutes: Math.max(1, Math.round(topGenreRaw[1] / 60)),
        }
      : null,
    peakHour,
    vibeAura: pickAura(topGenreRaw?.[0], peakHour),
    streakDays: daySet.size,
    topTracks: sortedTracks.slice(0, 5).map((t) => ({
      id: t.id,
      title: t.title,
      artist: t.artist,
      minutes: Math.max(1, Math.round(t.seconds / 60)),
    })),
  };
}
