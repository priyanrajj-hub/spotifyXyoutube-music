import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Disc3,
  Download,
  Globe,
  Heart,
  Library,
  ListPlus,
  Mic2,
  Moon,
  Palette,
  Pause,
  Play,
  Radio,
  Repeat,
  Rocket,
  RotateCcw,
  RotateCw,
  Search,
  Scissors,
  Shield,
  ShieldCheck,
  Shuffle,
  SkipBack,
  SkipForward,
  Sliders,
  Sparkles,
  Trophy,
  Tv,
  Volume2,
  VolumeX,
  Zap,
} from 'lucide-react';
import { audioEngine } from './audio/zeroDelayEngine';
import { generateSynthWavBlob } from './audio/synthGenerator';
import { youtubeBridge } from './audio/youtubePlayer';
import { TrackArtwork } from './components/TrackArtwork';
import { SoundCloudWaveform } from './components/SoundCloudWaveform';
import { AudioLabModal } from './components/AudioLabModal';
import { DiscoverHub } from './components/DiscoverHub';
import { DownloadsDashboard } from './components/DownloadsDashboard';
import { GrowthHub } from './components/GrowthHub';
import { HologramStage } from './components/HologramStage';
import { LyricsPanel } from './components/LyricsPanel';
import { NetworkPrivacyPage } from './components/NetworkPrivacyPage';
import { PodcastIntelligencePanel } from './components/PodcastIntelligencePanel';
import { PodcastsHub } from './components/PodcastsHub';
import { SongCommentsPanel } from './components/SongCommentsPanel';
import { VinylTurntableStage } from './components/VinylTurntableStage';
import { WrapDashboard } from './components/WrapDashboard';
import {
  CameraPreset,
  HologramStage3D,
  QualityLevel,
  StageEnvironment,
  Visualizer3DMode,
} from './stage/HologramStage3D';
import { VIBE_THEMES } from './data/builtInTracks';
import { computePlaybackBadge, resolvePlaybackSources } from './playback/resolver';
import {
  fetchMarketNewReleases,
  fetchSyncedLyrics,
  LANGUAGE_REGIONS,
  searchGlobalMusic,
} from './services/globalCatalog';
import { HologramMode, ListeningEvent, NavTab, Track, VibeThemeId } from './types';
import {
  deleteAudioBlob,
  getAllListeningEvents,
  getAllStoredTracks,
  recordListeningEvent,
  saveAudioBlob,
  saveTrackMeta,
} from './utils/indexedDb';
import { formatTime, parseLrc } from './utils/lrcParser';
import { getMonthKey, getYearKey, isFirstOfMonth, isNewYearsDay } from './utils/wrapAnalytics';

const EMPTY_PLACEHOLDER_TRACK: Track = {
  id: 'idle-placeholder',
  title: 'Pick any song from Discover',
  artist: 'AIZEN Global Music',
  album: 'Ready to Stream',
  genre: 'All Languages',
  duration: 0,
  bpm: 120,
  coverGradient: 'from-cyan-500 via-purple-600 to-pink-600',
  coverEmoji: '🎧',
  sourceType: 'url',
  lyrics: [],
  downloaded: false,
  sizeBytes: 0,
  addedAt: 0,
};

export function App() {
  const [tracks, setTracks] = useState<Track[]>([]);
  const [externalTrack, setExternalTrack] = useState<Track | null>(null);
  const [currentTrackId, setCurrentTrackId] = useState<string>('idle-placeholder');
  const [upNextIds, setUpNextIds] = useState<string[]>([]);
  const [isPlaying, setIsPlaying] = useState(false);
  const [playbackSource, setPlaybackSource] = useState<'audio' | 'youtube'>('audio');
  const [playerNotice, setPlayerNotice] = useState<string | null>(null);
  const [showStageVideo, setShowStageVideo] = useState(false);
  const [djVibes, setDjVibes] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.85);
  const [muted, setMuted] = useState(false);
  const [shuffle, setShuffle] = useState(false);
  const [repeat, setRepeat] = useState(false);

  const [activeTab, setActiveTab] = useState<NavTab>('discover');
  const [rightPanel, setRightPanel] = useState<'lyrics' | 'intel' | 'comments'>('lyrics');
  const [stageEngine, setStageEngine] = useState<'3d' | '2d' | 'vinyl'>('3d');
  const [stageEnv, setStageEnv] = useState<StageEnvironment>('concert');
  const [visualizer3D, setVisualizer3D] = useState<Visualizer3DMode>('ring');
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>('front');
  const [quality, setQuality] = useState<QualityLevel>('med');
  const [danceIntensity, setDanceIntensity] = useState(1.0);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [libraryFilter, setLibraryFilter] = useState<'all' | 'liked' | 'offline'>('all');
  const [hologramMode, setHologramMode] = useState<HologramMode>('dancer');
  const [vibeId, setVibeId] = useState<VibeThemeId>('cyberpunk');
  const [searchQuery, setSearchQuery] = useState('');
  const [libraryInternetResults, setLibraryInternetResults] = useState<Track[]>([]);
  const [searchingLibInternet, setSearchingLibInternet] = useState(false);
  const [events, setEvents] = useState<ListeningEvent[]>([]);

  // Global Discover & Market Radar state
  const [selectedRegion, setSelectedRegion] = useState('global');
  const [marketTracks, setMarketTracks] = useState<Track[]>([]);
  const [searchResults, setSearchResults] = useState<Track[]>([]);
  const [isSearchingGlobal, setIsSearchingGlobal] = useState(false);
  const [isSyncingMarket, setIsSyncingMarket] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<number | null>(null);

  // Audio Lab state
  const [audioLabOpen, setAudioLabOpen] = useState(false);
  const [eqGains, setEqGains] = useState<number[]>(new Array(10).fill(0));
  const [snipToast, setSnipToast] = useState<string | null>(null);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [sleepMinutesLeft, setSleepMinutesLeft] = useState<number | null>(null);
  const [sleepEndOfTrack, setSleepEndOfTrack] = useState(false);

  const listenedAccRef = useRef(0);
  const lastTickRef = useRef<number>(Date.now());

  const theme = VIBE_THEMES[vibeId];
  const isPrismCycle = vibeId === 'prism';

  const currentTrack = useMemo(() => {
    if (externalTrack && externalTrack.id === currentTrackId) return externalTrack;
    return tracks.find((t) => t.id === currentTrackId) || marketTracks[0] || EMPTY_PLACEHOLDER_TRACK;
  }, [tracks, externalTrack, currentTrackId, marketTracks]);

  const galleryArtworks = useMemo(() => {
    const list = [...marketTracks, ...tracks]
      .map((t) => t.artworkUrl)
      .filter((url): url is string => Boolean(url));
    return Array.from(new Set(list)).slice(0, 8);
  }, [marketTracks, tracks]);

  useEffect(() => {
    const root = document.documentElement;
    root.style.setProperty('--rgb-primary', theme.primary);
    root.style.setProperty('--rgb-secondary', theme.secondary);
    root.style.setProperty('--rgb-accent', theme.accent);
  }, [theme]);

  // Load stored tracks & listening history from IndexedDB (no fake demo tracks!)
  useEffect(() => {
    (async () => {
      try {
        const storedTracks = await getAllStoredTracks();
        if (storedTracks.length > 0) {
          // Permanently purge any leftover demo tracks from DB
          const loraTracks = storedTracks.filter((t) => t.id.startsWith('lora-'));
          for (const lt of loraTracks) {
            void deleteAudioBlob(lt.id);
          }
          const validTracks = storedTracks.filter((t) => !t.id.startsWith('lora-'));
          setTracks(validTracks);
        }
        const evs = await getAllListeningEvents();
        // Filter out any demo events
        const realEvents = evs.filter((e) => !e.trackId.startsWith('lora-'));
        setEvents(realEvents);
      } catch {
        // Ignore
      }
    })();
  }, []);

  // Auto-Update Market Radar on startup, region change, and every 30 minutes
  const syncMarketReleases = useCallback(async (regionId: string) => {
    setIsSyncingMarket(true);
    try {
      const fresh = await fetchMarketNewReleases(regionId);
      if (fresh.length > 0) {
        setMarketTracks(fresh);
        setLastSyncedAt(Date.now());
      }
    } finally {
      setIsSyncingMarket(false);
    }
  }, []);

  useEffect(() => {
    void syncMarketReleases(selectedRegion);
    const interval = setInterval(() => {
      void syncMarketReleases(selectedRegion);
    }, 30 * 60 * 1000);
    return () => clearInterval(interval);
  }, [selectedRegion, syncMarketReleases]);

  // Prewarm current & next track
  useEffect(() => {
    const idx = tracks.findIndex((t) => t.id === currentTrack.id);
    const next = tracks[(idx + 1) % tracks.length];
    void audioEngine.prewarmTrack(currentTrack);
    if (next) void audioEngine.prewarmTrack(next);
  }, [currentTrack, tracks]);

  // Sleep Timer countdown
  useEffect(() => {
    if (sleepMinutesLeft === null) return;
    if (sleepMinutesLeft <= 0) {
      audioEngine.pause();
      setIsPlaying(false);
      setSleepMinutesLeft(null);
      return;
    }
    const timer = setInterval(() => {
      setSleepMinutesLeft((prev) => (prev !== null ? prev - 1 : null));
    }, 60_000);
    return () => clearInterval(timer);
  }, [sleepMinutesLeft]);

  const flushListeningSeconds = useCallback(async (track: Track, sec: number) => {
    if (sec < 2) return;
    const now = new Date();
    const ev: Omit<ListeningEvent, 'id'> = {
      trackId: track.id,
      title: track.title,
      artist: track.artist,
      genre: track.genre,
      seconds: Math.round(sec),
      timestamp: now.getTime(),
      hour: now.getHours(),
      monthKey: getMonthKey(now),
      yearKey: getYearKey(now),
    };
    try {
      await recordListeningEvent(ev);
      const all = await getAllListeningEvents();
      setEvents(all);
    } catch {
      setEvents((prev) => [...prev, { ...ev, id: Date.now() }]);
    }
  }, []);

  const playTrack = useCallback(
    async (track: Track) => {
      if (listenedAccRef.current >= 2 && currentTrack) {
        void flushListeningSeconds(currentTrack, listenedAccRef.current);
        listenedAccRef.current = 0;
      }

      const inLibrary = tracks.some((t) => t.id === track.id);
      if (!inLibrary) {
        setExternalTrack(track);
      } else {
        setExternalTrack(null);
      }

      setCurrentTrackId(track.id);
      setCurrentTime(0);
      setDuration(track.duration);
      setPlayerNotice(null);

      const resolved = await resolvePlaybackSources(track);
      const best = resolved[0];

      if (track.isPodcast || track.sourceType === 'local' || track.id.startsWith('audius-')) {
        // Full open audio stream (Podcast RSS, local file, or Audius)
        youtubeBridge.pause();
        setPlaybackSource('audio');
        try {
          await audioEngine.playTrack(track);
          audioEngine.setVolume(muted ? 0 : volume);
          setIsPlaying(true);
          lastTickRef.current = Date.now();
        } catch (err) {
          console.error('Audio playback error:', err);
          setIsPlaying(false);
        }
      } else {
        // Official music: ALWAYS stream 100% full song via YouTube official audio engine
        audioEngine.pause();
        setPlaybackSource('youtube');
        setPlayerNotice(best?.notice || 'YouTube Official Audio • 100% Full Song');

        if (best?.videoId) {
          await youtubeBridge.play(best.videoId, `${track.title} ${track.artist}`);
        } else {
          await youtubeBridge.playSearch(`${track.title} ${track.artist}`);
          // Background resolve specific videoId
          void resolvePlaybackSources(track).then((updated) => {
            const found = updated.find((s) => s.tier === 'official-youtube' && s.videoId);
            if (found?.videoId) {
              void youtubeBridge.play(found.videoId, `${track.title} ${track.artist}`);
            }
          });
        }
        youtubeBridge.setVolume(muted ? 0 : volume);
        setIsPlaying(true);
        lastTickRef.current = Date.now();
      }

      // Auto-fetch live synced lyrics from LRCLIB if missing
      if (!track.isPodcast && track.lyrics.length === 0) {
        void fetchSyncedLyrics(track.title, track.artist).then((res) => {
          if (!res) return;
          const updated: Track = { ...track, lyricsRaw: res.raw, lyrics: res.parsed };
          setExternalTrack((prev) => (prev?.id === track.id ? updated : prev));
          setTracks((prev) => prev.map((t) => (t.id === track.id ? updated : t)));
          if (inLibrary) {
            void saveTrackMeta(updated);
          }
        });
      }
    },
    [currentTrack, tracks, flushListeningSeconds, muted, volume]
  );

  const handleNext = useCallback(() => {
    if (tracks.length === 0) return;

    if (upNextIds.length > 0) {
      const [nextId, ...rest] = upNextIds;
      setUpNextIds(rest);
      const queued = tracks.find((t) => t.id === nextId);
      if (queued) {
        void playTrack(queued);
        return;
      }
    }

    if (shuffle && tracks.length > 1) {
      const others = tracks.filter((t) => t.id !== currentTrack.id);
      const pick = others[Math.floor(Math.random() * others.length)];
      void playTrack(pick);
      return;
    }
    const idx = tracks.findIndex((t) => t.id === currentTrack.id);
    const next = tracks[(idx + 1) % tracks.length];
    void playTrack(next);
  }, [tracks, upNextIds, shuffle, currentTrack.id, playTrack]);

  const handlePrev = useCallback(() => {
    if (audioEngine.getCurrentTime() > 3) {
      audioEngine.seek(0);
      setCurrentTime(0);
      return;
    }
    const idx = tracks.findIndex((t) => t.id === currentTrack.id);
    const prev = tracks[(idx - 1 + tracks.length) % tracks.length];
    void playTrack(prev);
  }, [tracks, currentTrack.id, playTrack]);

  const togglePlay = useCallback(async () => {
    if (isPlaying) {
      if (playbackSource === 'youtube') youtubeBridge.pause();
      else audioEngine.pause();
      setIsPlaying(false);
      if (listenedAccRef.current >= 2) {
        void flushListeningSeconds(currentTrack, listenedAccRef.current);
        listenedAccRef.current = 0;
      }
    } else {
      if (playbackSource === 'youtube') {
        youtubeBridge.resume();
        setIsPlaying(true);
        lastTickRef.current = Date.now();
      } else {
        const el = audioEngine.getElement();
        if (!el.src) {
          await playTrack(currentTrack);
        } else {
          await audioEngine.resume();
          setIsPlaying(true);
          lastTickRef.current = Date.now();
        }
      }
    }
  }, [isPlaying, playbackSource, currentTrack, playTrack, flushListeningSeconds]);

  // OS Media Session API
  useEffect(() => {
    if ('mediaSession' in navigator) {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: currentTrack.title,
        artist: currentTrack.artist,
        album: `${currentTrack.album} • AIZEN`,
      });
      navigator.mediaSession.setActionHandler('play', () => void togglePlay());
      navigator.mediaSession.setActionHandler('pause', () => void togglePlay());
      navigator.mediaSession.setActionHandler('previoustrack', handlePrev);
      navigator.mediaSession.setActionHandler('nexttrack', handleNext);
    }
  }, [currentTrack, togglePlay, handlePrev, handleNext]);

  // YouTube full-length player time sync
  useEffect(() => {
    youtubeBridge.setOnEnded(() => {
      if (repeat) {
        youtubeBridge.seek(0);
        youtubeBridge.resume();
      } else {
        handleNext();
      }
    });
    if (playbackSource !== 'youtube' || !isPlaying) return;
    const timer = setInterval(() => {
      const ct = youtubeBridge.getCurrentTime();
      const dur = youtubeBridge.getDuration();
      setCurrentTime(ct);
      if (dur > 0) setDuration(dur);
    }, 250);
    return () => clearInterval(timer);
  }, [playbackSource, isPlaying, repeat, handleNext]);

  const seekTo = useCallback(
    (sec: number) => {
      const target = Math.max(0, Math.min(sec, duration || sec));
      if (playbackSource === 'youtube') youtubeBridge.seek(target);
      else audioEngine.seek(target);
      setCurrentTime(target);
    },
    [playbackSource, duration]
  );

  // Audio element listeners
  useEffect(() => {
    const el = audioEngine.getElement();
    const directEl = audioEngine.getDirectElement();

    const makeTimeHandler = (targetEl: HTMLAudioElement) => () => {
      setCurrentTime(targetEl.currentTime || 0);
      if (Number.isFinite(targetEl.duration) && targetEl.duration > 0) {
        setDuration(targetEl.duration);
      }
      if (!targetEl.paused) {
        const now = Date.now();
        const delta = Math.min(2, (now - lastTickRef.current) / 1000);
        lastTickRef.current = now;
        listenedAccRef.current += delta;
        if (listenedAccRef.current >= 10) {
          const toFlush = listenedAccRef.current;
          listenedAccRef.current = 0;
          void flushListeningSeconds(currentTrack, toFlush);
        }
      }
    };

    const onTimeUpdateEl = makeTimeHandler(el);
    const onTimeUpdateDirect = makeTimeHandler(directEl);

    const onEnded = () => {
      if (sleepEndOfTrack) {
        setSleepEndOfTrack(false);
        setIsPlaying(false);
        return;
      }
      if (repeat) {
        audioEngine.seek(0);
        void audioEngine.resume();
      } else {
        handleNext();
      }
    };

    el.addEventListener('timeupdate', onTimeUpdateEl);
    el.addEventListener('ended', onEnded);
    directEl.addEventListener('timeupdate', onTimeUpdateDirect);
    directEl.addEventListener('ended', onEnded);
    return () => {
      el.removeEventListener('timeupdate', onTimeUpdateEl);
      el.removeEventListener('ended', onEnded);
      directEl.removeEventListener('timeupdate', onTimeUpdateDirect);
      directEl.removeEventListener('ended', onEnded);
    };
  }, [currentTrack, repeat, sleepEndOfTrack, handleNext, flushListeningSeconds]);

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.code === 'Space') {
        e.preventDefault();
        void togglePlay();
      } else if (e.code === 'ArrowRight') {
        audioEngine.seek(audioEngine.getCurrentTime() + 5);
      } else if (e.code === 'ArrowLeft') {
        audioEngine.seek(audioEngine.getCurrentTime() - 5);
      } else if (e.key.toLowerCase() === 'm') {
        setMuted((m) => {
          audioEngine.setVolume(!m ? 0 : volume);
          return !m;
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [togglePlay, volume]);

  const handleGlobalSearch = async (query: string) => {
    if (!query.trim()) {
      setSearchResults([]);
      return;
    }
    setIsSearchingGlobal(true);
    try {
      const region = LANGUAGE_REGIONS.find((r) => r.id === selectedRegion);
      const res = await searchGlobalMusic(query, region?.country || 'US');
      setSearchResults(res);
    } finally {
      setIsSearchingGlobal(false);
    }
  };

  const handleSaveToLibrary = async (track: Track) => {
    if (tracks.some((t) => t.id === track.id)) return;
    await saveTrackMeta(track);
    setTracks((prev) => [track, ...prev]);
  };

  const handleToggleDownload = async (track: Track) => {
    if (track.downloaded) {
      await deleteAudioBlob(track.id);
      const updated: Track = { ...track, downloaded: false };
      await saveTrackMeta(updated);
      setTracks((prev) => prev.map((t) => (t.id === track.id ? updated : t)));
    } else {
      let blob: Blob | null = null;
      if (track.sourceType === 'synth' && track.synthPreset) {
        blob = generateSynthWavBlob(track.synthPreset, track.duration);
      } else if (track.audioUrl) {
        try {
          const res = await fetch(track.audioUrl);
          blob = await res.blob();
        } catch {
          blob = null;
        }
      }
      if (blob) {
        await saveAudioBlob(track.id, blob);
      }
      const updated: Track = {
        ...track,
        downloaded: true,
        sizeBytes: blob ? blob.size : track.sizeBytes,
      };
      await saveTrackMeta(updated);
      setTracks((prev) => prev.map((t) => (t.id === track.id ? updated : t)));
    }
  };

  const handleDownloadAll = async () => {
    for (const t of tracks) {
      if (!t.downloaded) {
        await handleToggleDownload(t);
      }
    }
  };

  const handleImportFiles = async (files: FileList) => {
    const newTracks: Track[] = [];
    for (const file of Array.from(files)) {
      const id = `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      await saveAudioBlob(id, file);
      const objUrl = URL.createObjectURL(file);

      const audioDuration = await new Promise<number>((resolve) => {
        const tmp = new Audio(objUrl);
        tmp.onloadedmetadata = () =>
          resolve(Number.isFinite(tmp.duration) ? Math.round(tmp.duration) : 180);
        tmp.onerror = () => resolve(180);
      });

      const cleanTitle = file.name.replace(/\.[^/.]+$/, '');
      const t: Track = {
        id,
        title: cleanTitle,
        artist: 'Local Import',
        album: 'Offline Vault',
        genre: 'Imported',
        duration: audioDuration,
        bpm: 120,
        coverGradient: 'from-cyan-500 via-blue-600 to-purple-700',
        coverEmoji: '💿',
        sourceType: 'local',
        audioUrl: objUrl,
        lyricsRaw: '',
        lyrics: [],
        downloaded: true,
        sizeBytes: file.size,
        addedAt: Date.now(),
        liked: false,
      };
      await saveTrackMeta(t);
      newTracks.push(t);
    }
    if (newTracks.length > 0) {
      setTracks((prev) => [...newTracks, ...prev]);
      void playTrack(newTracks[0]);
    }
  };

  const handleAddStreamUrl = async (url: string, title: string, artist: string) => {
    const t: Track = {
      id: `url-${Date.now()}`,
      title,
      artist,
      album: 'Ad-Free Stream',
      genre: 'Stream',
      duration: 180,
      bpm: 120,
      coverGradient: 'from-fuchsia-500 via-purple-600 to-indigo-700',
      coverEmoji: '🌐',
      sourceType: 'url',
      audioUrl: url,
      lyricsRaw: '',
      lyrics: [],
      downloaded: false,
      sizeBytes: 0,
      addedAt: Date.now(),
    };
    await saveTrackMeta(t);
    setTracks((prev) => [t, ...prev]);
  };

  const handleUpdateLyrics = async (rawLrc: string) => {
    const parsed = parseLrc(rawLrc);
    const updated: Track = { ...currentTrack, lyricsRaw: rawLrc, lyrics: parsed };
    await saveTrackMeta(updated);
    setExternalTrack((prev) => (prev?.id === currentTrack.id ? updated : prev));
    setTracks((prev) => prev.map((t) => (t.id === currentTrack.id ? updated : t)));
  };

  const handleToggleLike = async (track: Track) => {
    const updated: Track = { ...track, liked: !track.liked };
    await saveTrackMeta(updated);
    setTracks((prev) => prev.map((t) => (t.id === track.id ? updated : t)));
  };

  const handleSeedDemoHistory = async () => {
    const pool = tracks.length > 0 ? tracks : marketTracks;
    if (pool.length === 0) return;
    const now = new Date();
    const samples = pool.slice(0, 4).map((t, idx) => ({
      track: t,
      secs: 300 - idx * 45,
      hour: 20 + (idx % 3),
    }));
    for (const s of samples) {
      await recordListeningEvent({
        trackId: s.track.id,
        title: s.track.title,
        artist: s.track.artist,
        genre: s.track.genre,
        seconds: s.secs,
        timestamp: now.getTime(),
        hour: s.hour,
        monthKey: getMonthKey(now),
        yearKey: getYearKey(now),
      });
    }
    const all = await getAllListeningEvents();
    setEvents(all);
  };

  const filteredTracks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return tracks.filter((t) => {
      if (libraryFilter === 'liked' && !t.liked) return false;
      if (libraryFilter === 'offline' && !t.downloaded) return false;
      if (!q) return true;
      return (
        t.title.toLowerCase().includes(q) ||
        t.artist.toLowerCase().includes(q) ||
        t.genre.toLowerCase().includes(q)
      );
    });
  }, [tracks, searchQuery, libraryFilter]);

  // Auto-search internet when typing in Library search bar
  useEffect(() => {
    const q = searchQuery.trim();
    if (!q || q.length < 2) {
      setLibraryInternetResults([]);
      return;
    }
    let cancelled = false;
    setSearchingLibInternet(true);
    const timer = setTimeout(async () => {
      try {
        const res = await searchGlobalMusic(q, 'IN');
        if (!cancelled) setLibraryInternetResults(res);
      } finally {
        if (!cancelled) setSearchingLibInternet(false);
      }
    }, 350);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchQuery]);

  const showWrapBadge = isFirstOfMonth() || isNewYearsDay();

  return (
    <div
      className={`h-screen w-screen flex flex-col overflow-hidden relative ${
        vibeId === 'light'
          ? 'theme-light bg-slate-100 text-slate-900'
          : vibeId === 'high-contrast'
          ? 'bg-black text-yellow-300'
          : 'bg-[#06060b] text-white'
      }`}
    >
      {/* Subtle Ambient RGB Glow Backdrop */}
      <div
        className="pointer-events-none fixed inset-0 opacity-25 blur-3xl transition-colors duration-700"
        style={{
          background: `radial-gradient(circle at 18% 20%, ${theme.primary}44, transparent 45%), radial-gradient(circle at 82% 75%, ${theme.secondary}44, transparent 45%)`,
        }}
      />

      {/* Top Header */}
      <header className="relative z-10 h-16 px-4 md:px-6 border-b border-white/10 flex items-center justify-between gap-3 bg-[#070811]/90 backdrop-blur-xl shrink-0">
        <div className="flex items-center gap-3 shrink-0">
          <div className="w-9 h-9 rounded-xl rgb-border-animated p-[2px]">
            <div className="w-full h-full bg-[#080912] rounded-[10px] flex items-center justify-center">
              <Disc3
                className={`w-5 h-5 ${isPlaying ? 'animate-spin' : ''}`}
                style={{ color: theme.primary }}
              />
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base md:text-lg font-black tracking-widest">AIZEN</h1>
              <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                <ShieldCheck className="w-3 h-3" /> Zero Ads
              </span>
            </div>
            <p className="text-[11px] text-white/50 hidden lg:block">
              Global Music • Podcasts • Hologram RGB
            </p>
          </div>
        </div>

        {/* Mobile Navigation Bar */}
        <nav className="flex md:hidden items-center gap-0.5 bg-white/5 p-1 rounded-xl border border-white/10 overflow-x-auto min-w-0 no-scrollbar">
          {(
            [
              { id: 'discover', label: 'Discover', icon: Globe },
              { id: 'stage', label: 'Hologram', icon: Sparkles },
              { id: 'podcasts', label: 'Podcasts', icon: Mic2 },
              { id: 'growth', label: 'Growth', icon: Rocket },
              { id: 'library', label: 'Library', icon: Library },
              { id: 'downloads', label: 'Downloads', icon: Download },
              { id: 'wrap', label: 'Wrap', icon: Trophy },
              { id: 'privacy', label: 'Privacy', icon: Shield },
            ] as const
          ).map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`relative flex items-center gap-1 px-2 py-1.5 rounded-lg text-[11px] font-bold transition cursor-pointer whitespace-nowrap shrink-0 ${
                  active ? 'text-black shadow-lg' : 'text-white/70 hover:text-white hover:bg-white/5'
                }`}
                style={active ? { backgroundColor: theme.primary } : undefined}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {/* Desktop Quick Search Focus Shortcut */}
        <div className="hidden md:flex items-center gap-2 flex-1 max-w-md mx-4">
          <div
            onClick={() => setActiveTab('discover')}
            className="w-full flex items-center gap-2.5 px-3.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-xs text-white/50 cursor-pointer transition"
          >
            <Search className="w-4 h-4 text-white/40" />
            <span>Search entire internet (Tamil, Hindi, K-Pop, Podcasts...)</span>
            <span className="ml-auto text-[10px] px-1.5 py-0.5 rounded bg-white/10 text-white/40 font-mono">/</span>
          </div>
        </div>

        {/* Right Controls */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setAudioLabOpen(true)}
            className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/15 border border-white/15 text-xs font-semibold text-white transition cursor-pointer whitespace-nowrap"
            title="Open 6-Band Equalizer, Speed & Sleep Timer"
          >
            <Sliders className="w-3.5 h-3.5 shrink-0" style={{ color: theme.primary }} />
            <span className="hidden xl:inline">EQ & Lab</span>
            {(sleepMinutesLeft !== null || sleepEndOfTrack) && (
              <Moon className="w-3 h-3 text-amber-300" />
            )}
          </button>

          <Palette className="w-4 h-4 text-white/60 hidden sm:block" />
          <select
            value={vibeId}
            onChange={(e) => setVibeId(e.target.value as VibeThemeId)}
            className="bg-white/5 border border-white/15 rounded-xl px-2.5 py-1.5 text-xs font-semibold text-white focus:outline-none cursor-pointer whitespace-nowrap"
          >
            {Object.values(VIBE_THEMES).map((v) => (
              <option key={v.id} value={v.id} className="bg-[#0b0c16] text-white">
                {v.name}
              </option>
            ))}
          </select>
        </div>
      </header>

      {/* Main Body with Spotify Desktop Left Sidebar */}
      <div className="flex-1 flex min-h-0 overflow-hidden">
        {/* Spotify-Inspired Left Sidebar */}
        <aside className="hidden md:flex flex-col w-56 lg:w-60 border-r border-white/10 bg-[#070812]/95 backdrop-blur-xl shrink-0 p-3 select-none justify-between overflow-y-auto">
          <div className="space-y-6">
            {/* Primary Navigation */}
            <div className="space-y-1">
              <p className="px-3 text-[10px] font-black uppercase tracking-widest text-white/40 mb-2">
                Discover
              </p>
              {[
                { id: 'discover', label: 'Discover Music', icon: Globe },
                { id: 'stage', label: '3D Hologram Stage', icon: Sparkles },
                { id: 'podcasts', label: 'Global Podcasts', icon: Mic2 },
                { id: 'growth', label: 'Growth & Focus', icon: Rocket },
              ].map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id as NavTab)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                      active
                        ? 'text-black shadow-lg font-black'
                        : 'text-white/70 hover:text-white hover:bg-white/5'
                    }`}
                    style={active ? { backgroundColor: theme.primary } : undefined}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Library Section */}
            <div className="space-y-1 border-t border-white/5 pt-4">
              <p className="px-3 text-[10px] font-black uppercase tracking-widest text-white/40 mb-2">
                Your Vault
              </p>
              {[
                { id: 'library', label: 'Saved Library', icon: Library, count: tracks.length },
                { id: 'downloads', label: 'Offline Tracks', icon: Download, count: tracks.filter(t => t.downloaded).length },
                { id: 'wrap', label: 'Sonic Wrap', icon: Trophy },
              ].map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id as NavTab)}
                    className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                      active
                        ? 'text-black shadow-lg font-black'
                        : 'text-white/70 hover:text-white hover:bg-white/5'
                    }`}
                    style={active ? { backgroundColor: theme.primary } : undefined}
                  >
                    <div className="flex items-center gap-3">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{item.label}</span>
                    </div>
                    {item.id === 'wrap' && showWrapBadge && (
                      <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                    )}
                    {item.count !== undefined && item.count > 0 && (
                      <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-mono ${active ? 'bg-black/30 text-black' : 'bg-white/10 text-white/60'}`}>
                        {item.count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Tools Section */}
            <div className="space-y-1 border-t border-white/5 pt-4">
              <p className="px-3 text-[10px] font-black uppercase tracking-widest text-white/40 mb-2">
                Tools
              </p>
              <button
                onClick={() => setAudioLabOpen(true)}
                className="w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold text-white/70 hover:text-white hover:bg-white/5 transition cursor-pointer"
              >
                <Sliders className="w-4 h-4 shrink-0 text-cyan-400" />
                <span>6-Band Audio Lab</span>
              </button>
              <button
                onClick={() => setActiveTab('privacy')}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                  activeTab === 'privacy'
                    ? 'text-black shadow-lg'
                    : 'text-white/70 hover:text-white hover:bg-white/5'
                }`}
                style={activeTab === 'privacy' ? { backgroundColor: theme.primary } : undefined}
              >
                <Shield className="w-4 h-4 shrink-0" />
                <span>Zero-Data Privacy</span>
              </button>
            </div>
          </div>

          {/* Mini Now Playing Preview at Bottom of Sidebar */}
          {currentTrack.id !== 'idle-placeholder' && (
            <div
              onClick={() => setActiveTab('stage')}
              className="p-3 rounded-2xl bg-white/5 border border-white/10 flex items-center gap-3 cursor-pointer hover:bg-white/10 transition group"
            >
              <TrackArtwork
                artworkUrl={currentTrack.artworkUrl}
                title={currentTrack.title}
                coverGradient={currentTrack.coverGradient}
                coverEmoji={currentTrack.coverEmoji}
                className="w-10 h-10 rounded-xl shrink-0 shadow-md"
              />
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-white truncate group-hover:text-cyan-300">
                  {currentTrack.title}
                </p>
                <p className="text-[11px] text-white/50 truncate">{currentTrack.artist}</p>
              </div>
              <Sparkles className="w-3.5 h-3.5 text-cyan-300 shrink-0 opacity-70 group-hover:opacity-100" />
            </div>
          )}
        </aside>

        {/* Main Content Area */}
        <main className="relative z-10 flex-1 overflow-y-auto p-4 md:p-6 min-w-0">
        {activeTab === 'stage' && (
          <div className="max-w-7xl mx-auto h-full flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2 flex-wrap">
                <div className="flex items-center gap-1 bg-white/5 p-0.5 rounded-full border border-white/10">
                  {(
                    [
                      { id: '3d', label: '3D Hologram' },
                      { id: 'vinyl', label: 'Vinyl Disc' },
                      { id: '2d', label: '2D Neon' },
                    ] as const
                  ).map((eng) => (
                    <button
                      key={eng.id}
                      onClick={() => setStageEngine(eng.id)}
                      className={`px-3 py-1 rounded-full text-xs font-bold cursor-pointer transition ${
                        stageEngine === eng.id ? 'text-black' : 'text-white/70 hover:text-white'
                      }`}
                      style={stageEngine === eng.id ? { backgroundColor: theme.primary } : undefined}
                    >
                      {eng.label}
                    </button>
                  ))}
                </div>

                {stageEngine === '3d' ? (
                  <>
                    {(['ring', 'tunnel', 'galaxy', 'rain'] as const).map((vm) => (
                      <button
                        key={vm}
                        onClick={() => setVisualizer3D(vm)}
                        className={`px-2.5 py-1 rounded-full text-xs font-semibold border transition cursor-pointer capitalize ${
                          visualizer3D === vm
                            ? 'text-black border-transparent'
                            : 'bg-white/5 border-white/10 text-white/70 hover:bg-white/10'
                        }`}
                        style={visualizer3D === vm ? { backgroundColor: theme.secondary } : undefined}
                      >
                        {vm}
                      </button>
                    ))}
                    <select
                      value={stageEnv}
                      onChange={(e) => setStageEnv(e.target.value as StageEnvironment)}
                      className="bg-white/5 border border-white/15 rounded-full px-2.5 py-1 text-xs text-white cursor-pointer"
                    >
                      <option value="concert" className="bg-[#0b0c16]">Stage: Concert</option>
                      <option value="club" className="bg-[#0b0c16]">Stage: Club</option>
                      <option value="lofi" className="bg-[#0b0c16]">Stage: Lo-Fi</option>
                      <option value="studio" className="bg-[#0b0c16]">Stage: Studio</option>
                      <option value="galaxy" className="bg-[#0b0c16]">Stage: Galaxy</option>
                    </select>
                    <select
                      value={cameraPreset}
                      onChange={(e) => setCameraPreset(e.target.value as CameraPreset)}
                      className="bg-white/5 border border-white/15 rounded-full px-2.5 py-1 text-xs text-white cursor-pointer"
                    >
                      <option value="front" className="bg-[#0b0c16]">Cam: Front</option>
                      <option value="cinematic" className="bg-[#0b0c16]">Cam: Cinematic</option>
                      <option value="top" className="bg-[#0b0c16]">Cam: Top</option>
                    </select>
                    <select
                      value={quality}
                      onChange={(e) => setQuality(e.target.value as QualityLevel)}
                      className="bg-white/5 border border-white/15 rounded-full px-2.5 py-1 text-xs text-white cursor-pointer"
                    >
                      <option value="low" className="bg-[#0b0c16]">Quality: Low</option>
                      <option value="med" className="bg-[#0b0c16]">Quality: Med</option>
                      <option value="high" className="bg-[#0b0c16]">Quality: High</option>
                    </select>
                    <label className="flex items-center gap-1.5 text-[11px] text-white/70">
                      Dance
                      <input
                        type="range"
                        min={0.2}
                        max={1.8}
                        step={0.1}
                        value={danceIntensity}
                        onChange={(e) => setDanceIntensity(parseFloat(e.target.value))}
                        className="w-16 accent-cyan-400 cursor-pointer"
                      />
                    </label>
                    <button
                      onClick={() => setReducedMotion((r) => !r)}
                      className={`px-2.5 py-1 rounded-full text-[11px] border cursor-pointer ${
                        reducedMotion
                          ? 'bg-emerald-500/20 border-emerald-400 text-emerald-300'
                          : 'bg-white/5 border-white/10 text-white/60'
                      }`}
                    >
                      {reducedMotion ? 'Reduced Motion: ON' : 'Reduced Motion'}
                    </button>
                    {playbackSource === 'youtube' && (
                      <button
                        onClick={() => {
                          const next = !showStageVideo;
                          setShowStageVideo(next);
                          youtubeBridge.setVideoVisible(next);
                        }}
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold border cursor-pointer ${
                          showStageVideo
                            ? 'bg-cyan-500/25 border-cyan-400 text-cyan-200'
                            : 'bg-white/5 border-white/10 text-white/75 hover:bg-white/15'
                        }`}
                      >
                        {showStageVideo ? 'Hide Music Video' : 'Show Music Video'}
                      </button>
                    )}
                  </>
                ) : (
                  (
                    [
                      { id: 'dancer', label: 'Hologram Dancer' },
                      { id: 'wireframe', label: 'Cyber Core' },
                      { id: 'astral', label: 'Astral Spirit' },
                      { id: 'laser', label: 'Laser EQ' },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      onClick={() => setHologramMode(m.id)}
                      className={`px-3 py-1 rounded-full text-xs font-semibold border transition cursor-pointer ${
                        hologramMode === m.id
                          ? 'text-black border-transparent'
                          : 'bg-white/5 border-white/10 text-white/70 hover:bg-white/10'
                      }`}
                      style={hologramMode === m.id ? { backgroundColor: theme.secondary } : undefined}
                    >
                      {m.label}
                    </button>
                  ))
                )}
              </div>

              <div className="flex items-center gap-2 text-xs text-white/60">
                <Zap className="w-3.5 h-3.5" style={{ color: theme.primary }} />
                <span>
                  {upNextIds.length > 0 ? `${upNextIds.length} in Up Next • ` : ''}
                  Space: Play/Pause • N: Pin Note
                </span>
              </div>
            </div>

            <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 min-h-[420px]">
              <div className="lg:col-span-7 h-full">
                {stageEngine === '3d' ? (
                  <HologramStage3D
                    isPlaying={isPlaying}
                    bpm={currentTrack.bpm}
                    artist={currentTrack.artist}
                    trackTitle={currentTrack.title}
                    artworkUrl={currentTrack.artworkUrl}
                    galleryArtworks={galleryArtworks}
                    stageEnv={stageEnv}
                    activeLyric={
                      [...currentTrack.lyrics].reverse().find((l) => currentTime >= l.time)?.text || ''
                    }
                    theme={theme}
                    visualizerMode={visualizer3D}
                    cameraPreset={cameraPreset}
                    quality={quality}
                    danceIntensity={danceIntensity}
                    reducedMotion={reducedMotion}
                    onAutoDownscale={setQuality}
                  />
                ) : stageEngine === 'vinyl' ? (
                  <VinylTurntableStage
                    isPlaying={isPlaying}
                    trackTitle={currentTrack.title}
                    artist={currentTrack.artist}
                    album={currentTrack.album}
                    artworkUrl={currentTrack.artworkUrl}
                    coverGradient={currentTrack.coverGradient}
                    coverEmoji={currentTrack.coverEmoji}
                    activeLyric={
                      [...currentTrack.lyrics].reverse().find((l) => currentTime >= l.time)?.text || ''
                    }
                    theme={theme}
                    onTogglePlay={() => void togglePlay()}
                  />
                ) : (
                  <HologramStage
                    isPlaying={isPlaying}
                    bpm={currentTrack.bpm}
                    mode={hologramMode}
                    theme={theme}
                    isPrismCycle={isPrismCycle}
                    trackTitle={currentTrack.title}
                    artist={currentTrack.artist}
                  />
                )}
              </div>
              <div className="lg:col-span-5 h-full flex flex-col gap-2">
                <div className="flex gap-1.5 bg-white/5 p-1 rounded-xl border border-white/10 w-fit">
                  <button
                    onClick={() => setRightPanel('lyrics')}
                    className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                      rightPanel === 'lyrics' ? 'text-black' : 'text-white/70'
                    }`}
                    style={rightPanel === 'lyrics' ? { backgroundColor: theme.primary } : undefined}
                  >
                    Live Lyrics
                  </button>
                  <button
                    onClick={() => setRightPanel('intel')}
                    className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                      rightPanel === 'intel' ? 'text-black' : 'text-white/70'
                    }`}
                    style={rightPanel === 'intel' ? { backgroundColor: theme.secondary } : undefined}
                  >
                    AI Notes & Mind Map
                  </button>
                  <button
                    onClick={() => setRightPanel('comments')}
                    className={`px-3 py-1 rounded-lg text-xs font-bold cursor-pointer ${
                      rightPanel === 'comments' ? 'text-black' : 'text-white/70'
                    }`}
                    style={rightPanel === 'comments' ? { backgroundColor: theme.primary } : undefined}
                  >
                    Comments
                  </button>
                </div>
                <div className="flex-1 min-h-0">
                  {rightPanel === 'lyrics' ? (
                    <LyricsPanel
                      lyrics={currentTrack.lyrics}
                      lyricsRaw={currentTrack.lyricsRaw}
                      currentTime={currentTime}
                      theme={theme}
                      trackTitle={currentTrack.title}
                      artist={currentTrack.artist}
                      onSeek={(t) => seekTo(t)}
                      onUpdateLyrics={handleUpdateLyrics}
                    />
                  ) : rightPanel === 'intel' ? (
                    <PodcastIntelligencePanel
                      track={currentTrack}
                      currentTime={currentTime}
                      theme={theme}
                      onSeek={(t) => seekTo(t)}
                    />
                  ) : (
                    <SongCommentsPanel
                      trackId={currentTrack.id}
                      trackTitle={currentTrack.title}
                      theme={theme}
                    />
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'discover' && (
          <div className="max-w-6xl mx-auto">
            <DiscoverHub
              theme={theme}
              selectedRegion={selectedRegion}
              onSelectRegion={setSelectedRegion}
              marketTracks={marketTracks}
              searchResults={searchResults}
              isSearching={isSearchingGlobal}
              isSyncingMarket={isSyncingMarket}
              lastSyncedAt={lastSyncedAt}
              currentTrackId={currentTrack.id}
              isPlaying={isPlaying}
              onSearch={handleGlobalSearch}
              onSyncMarket={() => syncMarketReleases(selectedRegion)}
              onPlayTrack={(t) => void playTrack(t)}
              onSaveToLibrary={handleSaveToLibrary}
              onAddToQueue={(id) => setUpNextIds((q) => [...q, id])}
            />
          </div>
        )}

        {activeTab === 'podcasts' && (
          <div className="max-w-6xl mx-auto">
            <PodcastsHub
              theme={theme}
              currentTrackId={currentTrack.id}
              onPlayTrack={(t) => void playTrack(t)}
            />
          </div>
        )}

        {activeTab === 'growth' && (
          <div className="max-w-6xl mx-auto">
            <GrowthHub
              theme={theme}
              onOpenPodcastSearch={() => {}}
            />
          </div>
        )}

        {activeTab === 'library' && (
          <div className="max-w-5xl mx-auto space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h2 className="text-2xl font-black text-white">AIZEN Instant Library</h2>
                <p className="text-xs text-white/55">
                  Zero-delay playback • Click any track to project on the Hologram Stage
                </p>
              </div>
              <div className="relative w-full sm:w-72">
                <Search className="w-4 h-4 text-white/40 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search songs, artists, genres..."
                  className="w-full bg-white/5 border border-white/15 rounded-xl pl-9 pr-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400"
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              {(
                [
                  { id: 'all', label: `All (${tracks.length})` },
                  { id: 'liked', label: `Liked (${tracks.filter((t) => t.liked).length})` },
                  { id: 'offline', label: `Offline (${tracks.filter((t) => t.downloaded).length})` },
                ] as const
              ).map((f) => (
                <button
                  key={f.id}
                  onClick={() => setLibraryFilter(f.id)}
                  className={`px-3 py-1 rounded-full text-xs font-semibold transition cursor-pointer ${
                    libraryFilter === f.id
                      ? 'text-black'
                      : 'bg-white/5 text-white/70 hover:bg-white/10'
                  }`}
                  style={libraryFilter === f.id ? { backgroundColor: theme.primary } : undefined}
                >
                  {f.label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredTracks.map((track) => {
                const active = track.id === currentTrack.id;
                return (
                  <div
                    key={track.id}
                    onClick={() => void playTrack(track)}
                    className={`glass-panel rounded-2xl p-3.5 flex items-center justify-between gap-3 cursor-pointer transition hover:bg-white/10 ${
                      active ? 'ring-1 ring-cyan-400/60 bg-white/10' : ''
                    }`}
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      {track.artworkUrl ? (
                        <img
                          src={track.artworkUrl}
                          alt={track.title}
                          className="w-12 h-12 rounded-xl object-cover shrink-0 shadow-lg"
                        />
                      ) : (
                        <div
                          className={`w-12 h-12 rounded-xl bg-gradient-to-br ${track.coverGradient} flex items-center justify-center text-xl shrink-0 shadow-lg`}
                        >
                          {active && isPlaying ? (
                            <Pause className="w-5 h-5 text-white fill-white" />
                          ) : (
                            track.coverEmoji
                          )}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-white truncate">{track.title}</p>
                        <p className="text-xs text-white/60 truncate">
                          {track.artist} • {track.genre}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                      <button
                        onClick={() => setUpNextIds((q) => [...q, track.id])}
                        className="p-2 rounded-lg hover:bg-white/10 text-white/50 hover:text-cyan-300 transition cursor-pointer"
                        title="Add to Up Next Queue"
                      >
                        <ListPlus className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => void handleToggleLike(track)}
                        className="p-2 rounded-lg hover:bg-white/10 transition cursor-pointer"
                        title="Like"
                      >
                        <Heart
                          className={`w-4 h-4 ${
                            track.liked ? 'fill-rose-500 text-rose-500' : 'text-white/40'
                          }`}
                        />
                      </button>
                      <span className="text-xs font-mono text-white/45 w-10 text-right">
                        {formatTime(track.duration)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
            {/* Internet Results right inside Library */}
            {searchQuery.trim().length >= 2 && (
              <div className="space-y-3 pt-4 border-t border-white/10">
                <div className="flex items-center justify-between">
                  <h3 className="text-sm font-bold uppercase tracking-wider text-cyan-300 flex items-center gap-2">
                    <Globe className="w-4 h-4" />
                    Internet Results for "{searchQuery.trim()}"
                  </h3>
                  {searchingLibInternet && (
                    <span className="text-xs text-white/50 animate-pulse">Searching global catalog...</span>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {libraryInternetResults.map((track) => {
                    const active = track.id === currentTrack.id;
                    return (
                      <div
                        key={track.id}
                        onClick={() => void playTrack(track)}
                        className={`glass-panel rounded-2xl p-3 flex items-center justify-between gap-3 cursor-pointer hover:bg-white/10 transition ${
                          active ? 'ring-1 ring-cyan-400/70 bg-white/10' : ''
                        }`}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <TrackArtwork
                            artworkUrl={track.artworkUrl}
                            title={track.title}
                            coverGradient={track.coverGradient}
                            coverEmoji={track.coverEmoji}
                            className="w-11 h-11 rounded-xl"
                          />
                          <div className="min-w-0">
                            <p className="text-sm font-bold text-white truncate">{track.title}</p>
                            <p className="text-xs text-white/60 truncate">
                              {track.artist} • {track.genre}
                            </p>
                          </div>
                        </div>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleSaveToLibrary(track);
                          }}
                          className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-white/10 hover:bg-white/20 text-white shrink-0 cursor-pointer"
                        >
                          + Save
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        )}

        {activeTab === 'downloads' && (
          <div className="max-w-5xl mx-auto">
            <DownloadsDashboard
              tracks={tracks}
              currentTrackId={currentTrack.id}
              theme={theme}
              onPlayTrack={(t) => void playTrack(t)}
              onToggleDownload={handleToggleDownload}
              onDownloadAll={handleDownloadAll}
              onImportFiles={handleImportFiles}
              onAddStreamUrl={handleAddStreamUrl}
            />
          </div>
        )}

        {activeTab === 'wrap' && (
          <div className="max-w-5xl mx-auto">
            <WrapDashboard
              events={events}
              theme={theme}
              onSeedDemoHistory={handleSeedDemoHistory}
            />
          </div>
        )}

        {activeTab === 'privacy' && (
          <div className="max-w-5xl mx-auto">
            <NetworkPrivacyPage
              theme={theme}
              onExportAllData={() => {
                const payload = JSON.stringify({ tracks, events }, null, 2);
                const blob = new Blob([payload], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `aizen-lora-export-${Date.now()}.json`;
                a.click();
                URL.revokeObjectURL(url);
              }}
              onDeleteAllData={async () => {
                indexedDB.deleteDatabase('lorax_music_db');
                setEvents([]);
                setTracks([]);
              }}
            />
          </div>
        )}
        </main>
      </div>

      {/* Bottom Persistent Spotify & SoundCloud Hybrid Player Bar */}
      <footer className="relative z-20 h-24 px-4 md:px-6 border-t border-white/10 bg-[#070811]/95 backdrop-blur-xl flex items-center justify-between gap-4 shrink-0">
        {/* Left: Track Info & Heart Like */}
        <div className="flex items-center gap-3 min-w-0 w-1/4">
          <div className="relative group shrink-0">
            <TrackArtwork
              artworkUrl={currentTrack.artworkUrl}
              title={currentTrack.title}
              coverGradient={currentTrack.coverGradient}
              coverEmoji={currentTrack.coverEmoji}
              className="w-12 h-12 rounded-xl shadow-lg"
            />
            <button
              onClick={() => setActiveTab('stage')}
              className="absolute inset-0 bg-black/50 rounded-xl flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
              title="Open 3D Hologram Stage"
            >
              <Sparkles className="w-4 h-4 text-cyan-300" />
            </button>
          </div>

          <div className="min-w-0 hidden sm:block">
            <div className="flex items-center gap-2">
              <p
                onClick={() => setActiveTab('stage')}
                className="text-sm font-bold text-white truncate hover:underline cursor-pointer"
                title={currentTrack.title}
              >
                {currentTrack.title}
              </p>
              <button
                onClick={() => void handleToggleLike(currentTrack)}
                className="p-1 text-white/40 hover:text-rose-400 transition cursor-pointer shrink-0"
                title={currentTrack.liked ? 'Remove from Liked' : 'Like'}
              >
                <Heart
                  className={`w-3.5 h-3.5 ${
                    currentTrack.liked ? 'fill-rose-500 text-rose-500' : ''
                  }`}
                />
              </button>
            </div>
            <p className="text-xs text-white/55 truncate" title={currentTrack.artist}>
              {currentTrack.artist} •{' '}
              <span className="text-emerald-400 font-semibold">
                {currentTrack.id === 'idle-placeholder'
                  ? 'Ready to Stream'
                  : computePlaybackBadge(
                      currentTrack,
                      playbackSource === 'youtube' ? 'youtube' : currentTrack.isPodcast ? 'audio' : 'youtube'
                    )}
              </span>
            </p>
            {playerNotice && (
              <p className="text-[10px] text-amber-300/90 truncate" title={playerNotice}>
                {playerNotice}
              </p>
            )}
          </div>
        </div>

        {/* Center: Transport Controls + SoundCloud Interactive Waveform Scrubber */}
        <div className="flex-1 max-w-2xl flex flex-col items-center gap-1">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setShuffle((s) => !s)}
              className={`p-1.5 rounded-lg transition cursor-pointer ${
                shuffle ? 'text-cyan-400' : 'text-white/45 hover:text-white'
              }`}
              title="Shuffle"
            >
              <Shuffle className="w-4 h-4" />
            </button>
            <button
              onClick={() => seekTo(currentTime - 10)}
              className="p-1.5 text-white/70 hover:text-white transition cursor-pointer flex items-center gap-0.5 text-[10px] font-mono"
              title="Backward 10s"
            >
              <RotateCcw className="w-3.5 h-3.5" />10
            </button>
            <button
              onClick={handlePrev}
              className="p-1.5 text-white/80 hover:text-white transition cursor-pointer"
              title="Previous"
            >
              <SkipBack className="w-5 h-5 fill-current" />
            </button>
            <button
              onClick={() => void togglePlay()}
              className="w-10 h-10 rounded-full flex items-center justify-center text-black shadow-lg transition hover:scale-105 cursor-pointer"
              style={{
                background: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})`,
                boxShadow: `0 0 22px ${theme.glow}`,
              }}
              title={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? (
                <Pause className="w-5 h-5 fill-black" />
              ) : (
                <Play className="w-5 h-5 fill-black ml-0.5" />
              )}
            </button>
            <button
              onClick={handleNext}
              className="p-1.5 text-white/80 hover:text-white transition cursor-pointer"
              title="Next"
            >
              <SkipForward className="w-5 h-5 fill-current" />
            </button>
            <button
              onClick={() => seekTo(currentTime + 10)}
              className="p-1.5 text-white/70 hover:text-white transition cursor-pointer flex items-center gap-0.5 text-[10px] font-mono"
              title="Forward 10s"
            >
              10<RotateCw className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => setRepeat((r) => !r)}
              className={`p-1.5 rounded-lg transition cursor-pointer ${
                repeat ? 'text-cyan-400' : 'text-white/45 hover:text-white'
              }`}
              title="Repeat"
            >
              <Repeat className="w-4 h-4" />
            </button>
            <button
              onClick={() => {
                const next = !djVibes;
                setDjVibes(next);
                if (next) {
                  setVibeId('prism');
                  setVisualizer3D('tunnel');
                  setDanceIntensity(1.5);
                } else {
                  setVibeId('cyberpunk');
                  setVisualizer3D('ring');
                  setDanceIntensity(1.0);
                }
              }}
              className={`hidden sm:flex items-center gap-1 px-2.5 py-1 rounded-lg text-[10px] font-bold border transition cursor-pointer ${
                djVibes
                  ? 'bg-fuchsia-500/25 border-fuchsia-400 text-fuchsia-200 animate-pulse'
                  : 'bg-white/5 border-white/10 text-white/60 hover:text-white'
              }`}
              title="Toggle DJ Vibes Party Mode"
            >
              <Radio className="w-3 h-3" /> DJ Vibes
            </button>
          </div>

          {/* SoundCloud Interactive Waveform Scrubber */}
          <div className="w-full flex items-center gap-3">
            <span className="text-[11px] font-mono font-medium text-white/60 w-10 text-right shrink-0">
              {formatTime(currentTime)}
            </span>
            <div className="flex-1 min-w-0">
              <SoundCloudWaveform
                currentTime={currentTime}
                duration={duration}
                onSeek={seekTo}
                theme={theme}
                isPlaying={isPlaying}
                trackId={currentTrack.id}
              />
            </div>
            <span className="text-[11px] font-mono font-medium text-white/60 w-10 shrink-0">
              {formatTime(duration)}
            </span>
          </div>
        </div>

        {/* Right Controls: Lyrics, Video, Snip, Volume */}
        <div className="hidden md:flex items-center justify-end gap-2.5 w-1/4">
          <button
            onClick={() => {
              setActiveTab('stage');
              setRightPanel('lyrics');
            }}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 text-xs text-white/70 hover:text-white transition cursor-pointer"
            title="Open Live Synced Lyrics"
          >
            <Mic2 className="w-3.5 h-3.5 text-cyan-300" />
            <span className="hidden xl:inline">Lyrics</span>
          </button>

          {playbackSource === 'youtube' && (
            <button
              onClick={() => {
                const next = !showStageVideo;
                setShowStageVideo(next);
                youtubeBridge.setVideoVisible(next);
              }}
              className={`p-2 rounded-xl border transition cursor-pointer ${
                showStageVideo
                  ? 'bg-cyan-500/25 border-cyan-400 text-cyan-200'
                  : 'bg-white/5 border-white/10 text-white/60 hover:text-white'
              }`}
              title={showStageVideo ? 'Hide Video' : 'Pop-up Music Video'}
            >
              <Tv className="w-4 h-4" />
            </button>
          )}

          <button
            onClick={() => {
              const start = Math.max(0, currentTime - 30);
              setSnipToast(`Snipped ${formatTime(start)} – ${formatTime(currentTime)} of "${currentTrack.title}"`);
              setTimeout(() => setSnipToast(null), 3500);
            }}
            className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 text-[11px] font-semibold text-cyan-300 cursor-pointer"
            title="Snip Highlight Clip"
          >
            <Scissors className="w-3 h-3" />
            <span className="hidden xl:inline">Snip</span>
          </button>

          <button
            onClick={() => {
              const nextMuted = !muted;
              setMuted(nextMuted);
              audioEngine.setVolume(nextMuted ? 0 : volume);
            }}
            className="p-1.5 text-white/70 hover:text-white cursor-pointer"
          >
            {muted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.01}
            value={muted ? 0 : volume}
            onChange={(e) => {
              const v = parseFloat(e.target.value);
              setVolume(v);
              setMuted(v === 0);
              audioEngine.setVolume(v);
            }}
            className="w-20 lg:w-24 h-1.5 rounded-full appearance-none bg-white/15 cursor-pointer accent-cyan-400"
          />
        </div>
      </footer>

      {/* Snip Toast */}
      {snipToast && (
        <div className="fixed bottom-24 right-6 z-50 px-4 py-2.5 rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-xs font-semibold text-emerald-200 backdrop-blur-md shadow-xl">
          {snipToast}
        </div>
      )}

      {/* Audio Lab Modal */}
      <AudioLabModal
        open={audioLabOpen}
        onClose={() => setAudioLabOpen(false)}
        theme={theme}
        eqGains={eqGains}
        onChangeEqBand={(idx, val) => {
          const next = [...eqGains];
          next[idx] = val;
          setEqGains(next);
          audioEngine.setEqBand(idx, val);
        }}
        onApplyEqPreset={(gains) => {
          setEqGains([...gains]);
          audioEngine.setEqGains(gains);
        }}
        playbackRate={playbackRate}
        onChangePlaybackRate={(rate) => {
          setPlaybackRate(rate);
          audioEngine.setPlaybackRate(rate);
        }}
        sleepMinutesLeft={sleepMinutesLeft}
        sleepEndOfTrack={sleepEndOfTrack}
        onSetSleepTimer={(opt) => {
          if (opt === null) {
            setSleepMinutesLeft(null);
            setSleepEndOfTrack(false);
          } else if (opt === 'eot') {
            setSleepMinutesLeft(null);
            setSleepEndOfTrack(true);
          } else {
            setSleepEndOfTrack(false);
            setSleepMinutesLeft(opt);
          }
        }}
      />
    </div>
  );
}

export default App;
