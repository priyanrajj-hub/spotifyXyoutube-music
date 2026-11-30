export interface LyricLine {
  time: number; // seconds
  text: string;
}

export type VibeThemeId =
  | 'cyberpunk'
  | 'clean-dark'
  | 'light'
  | 'high-contrast'
  | 'emerald'
  | 'solar'
  | 'crimson'
  | 'aurora'
  | 'prism';

export type PlaybackBadge = 'FULL (open)' | 'FULL (official player)' | 'HQ Stream';

export interface TrackVersion {
  label: string;
  track: Track;
}

export interface VibeTheme {
  id: VibeThemeId;
  name: string;
  primary: string;
  secondary: string;
  accent: string;
  glow: string;
  gradient: string;
}

export type HologramMode = 'dancer' | 'wireframe' | 'astral' | 'laser';

export interface Track {
  id: string;
  title: string;
  artist: string;
  album: string;
  genre: string;
  duration: number; // seconds
  bpm: number;
  coverGradient: string;
  coverEmoji: string;
  artworkUrl?: string;
  language?: string;
  isPodcast?: boolean;
  providerName?: string;
  playbackBadge?: PlaybackBadge;
  playableDuration?: number;
  versions?: TrackVersion[];
  movieTitle?: string;
  sourceType: 'synth' | 'local' | 'url';
  audioUrl?: string;
  synthPreset?: 'neon-drift' | 'midnight-pulse' | 'cyber-lotus' | 'solar-flare' | 'velvet-bass' | 'starlight-echo';
  lyricsRaw?: string;
  lyrics: LyricLine[];
  downloaded: boolean;
  sizeBytes: number;
  addedAt: number;
  liked?: boolean;
}

export interface ListeningEvent {
  id?: number;
  trackId: string;
  title: string;
  artist: string;
  genre: string;
  seconds: number;
  timestamp: number; // ms epoch
  hour: number; // 0-23
  monthKey: string; // YYYY-MM
  yearKey: string; // YYYY
}

export interface WrapSummary {
  periodLabel: string;
  periodType: 'month' | 'year';
  totalMinutes: number;
  totalPlays: number;
  topTrack: { title: string; artist: string; minutes: number } | null;
  topArtist: { artist: string; minutes: number } | null;
  topGenre: { genre: string; minutes: number } | null;
  peakHour: number;
  vibeAura: string;
  streakDays: number;
  topTracks: Array<{ id: string; title: string; artist: string; minutes: number }>;
}

export type NavTab = 'discover' | 'now-playing' | 'podcasts' | 'growth' | 'library' | 'downloads' | 'wrap' | 'privacy';

export interface PodcastShow {
  id: string;
  title: string;
  author: string;
  artworkUrl: string;
  feedUrl: string;
  genre: string;
}
