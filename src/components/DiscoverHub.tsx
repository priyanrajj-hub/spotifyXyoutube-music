import React, { useState } from 'react';
import {
  Globe,
  RefreshCw,
  Search,
  Play,
  Pause,
  Plus,
  Mic,
  Sparkles,
  Compass,
  LayoutGrid,
  List as ListIcon,
  ListPlus,
  Flame,
  Music2,
  Check,
} from 'lucide-react';
import { LANGUAGE_REGIONS, MOOD_SCENES } from '../services/globalCatalog';
import { resolvePlaybackSources } from '../playback/resolver';
import { Track, VibeTheme } from '../types';
import { formatTime } from '../utils/lrcParser';
import { TrackArtwork } from './TrackArtwork';

interface DiscoverHubProps {
  theme: VibeTheme;
  selectedRegion: string;
  onSelectRegion: (regionId: string) => void;
  marketTracks: Track[];
  searchResults: Track[];
  isSearching: boolean;
  isSyncingMarket: boolean;
  lastSyncedAt: number | null;
  currentTrackId: string;
  isPlaying?: boolean;
  onSearch: (query: string) => Promise<void>;
  onSyncMarket: () => Promise<void>;
  onPlayTrack: (track: Track) => void;
  onSaveToLibrary: (track: Track) => Promise<void>;
  onAddToQueue?: (trackId: string) => void;
}

export const DiscoverHub: React.FC<DiscoverHubProps> = ({
  theme,
  selectedRegion,
  onSelectRegion,
  marketTracks,
  searchResults,
  isSearching,
  isSyncingMarket,
  lastSyncedAt,
  currentTrackId,
  isPlaying = false,
  onSearch,
  onSyncMarket,
  onPlayTrack,
  onSaveToLibrary,
  onAddToQueue,
}) => {
  const [query, setQuery] = useState('');
  const [exploration, setExploration] = useState(40);
  const [listeningVoice, setListeningVoice] = useState(false);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [savedTrackIds, setSavedTrackIds] = useState<Set<string>>(new Set());

  const handleVoiceSearch = () => {
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => unknown; webkitSpeechRecognition?: new () => unknown }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => unknown }).webkitSpeechRecognition;
    if (!SpeechRec) return;
    setListeningVoice(true);
    const rec = new SpeechRec() as {
      lang: string;
      onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
      onerror: () => void;
      onend: () => void;
      start: () => void;
    };
    rec.lang = 'en-US';
    rec.onresult = (e) => {
      const text = e.results?.[0]?.[0]?.transcript || '';
      if (text) {
        setQuery(text);
        void onSearch(text);
      }
    };
    rec.onerror = () => setListeningVoice(false);
    rec.onend = () => setListeningVoice(false);
    rec.start();
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void onSearch(query);
  };

  const handleSave = async (track: Track) => {
    await onSaveToLibrary(track);
    setSavedTrackIds((prev) => new Set([...prev, track.id]));
  };

  const displayTracks = query.trim() && searchResults.length > 0 ? searchResults : marketTracks;
  const heroTrack = displayTracks.length > 0 ? displayTracks[0] : null;

  return (
    <div className="space-y-6">
      {/* Spotify & SoundCloud Style Hero Spotlight Banner */}
      {heroTrack && (
        <div className="relative rounded-3xl overflow-hidden p-6 md:p-8 border border-white/10 shadow-2xl transition-all duration-300">
          {/* Blurred Background Art */}
          <div
            className="absolute inset-0 bg-cover bg-center filter blur-3xl opacity-25 scale-125 pointer-events-none"
            style={{
              backgroundImage: heroTrack.artworkUrl ? `url(${heroTrack.artworkUrl})` : undefined,
              backgroundColor: '#0a0d18',
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-r from-[#070812] via-[#070812]/90 to-transparent pointer-events-none" />

          <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="flex items-center gap-5 min-w-0">
              <div className="relative group w-24 h-24 sm:w-32 sm:h-32 shrink-0 rounded-2xl overflow-hidden shadow-2xl border border-white/15">
                <TrackArtwork
                  artworkUrl={heroTrack.artworkUrl}
                  title={heroTrack.title}
                  coverGradient={heroTrack.coverGradient}
                  coverEmoji={heroTrack.coverEmoji}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <button
                  onClick={() => onPlayTrack(heroTrack)}
                  className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity cursor-pointer"
                >
                  <div
                    className="w-12 h-12 rounded-full flex items-center justify-center shadow-lg transition transform hover:scale-110"
                    style={{ backgroundColor: theme.primary }}
                  >
                    {heroTrack.id === currentTrackId && isPlaying ? (
                      <Pause className="w-6 h-6 fill-black text-black" />
                    ) : (
                      <Play className="w-6 h-6 fill-black text-black ml-0.5" />
                    )}
                  </div>
                </button>
              </div>

              <div className="space-y-2 min-w-0">
                <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-extrabold uppercase tracking-widest bg-cyan-500/15 text-cyan-300 border border-cyan-500/30">
                  <Flame className="w-3.5 h-3.5 fill-cyan-300" />
                  #1 Trending Release
                </div>
                <h1 className="text-2xl sm:text-3xl lg:text-4xl font-black text-white tracking-tight truncate">
                  {heroTrack.title}
                </h1>
                <p className="text-sm sm:text-base text-white/70 font-medium truncate">
                  {heroTrack.artist} • <span className="text-white/45">{heroTrack.genre}</span>
                </p>
                <div className="flex items-center gap-2 pt-1 flex-wrap">
                  <button
                    onClick={() => onPlayTrack(heroTrack)}
                    className="flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-black text-black shadow-xl transition hover:scale-105 cursor-pointer"
                    style={{ backgroundColor: theme.primary }}
                  >
                    {heroTrack.id === currentTrackId && isPlaying ? (
                      <>
                        <Pause className="w-4 h-4 fill-black" /> Pause
                      </>
                    ) : (
                      <>
                        <Play className="w-4 h-4 fill-black" /> Play Full Song
                      </>
                    )}
                  </button>
                  <button
                    onClick={() => void handleSave(heroTrack)}
                    className="flex items-center gap-1.5 px-4 py-2.5 rounded-full text-xs font-bold bg-white/10 hover:bg-white/20 border border-white/15 text-white transition cursor-pointer"
                  >
                    {savedTrackIds.has(heroTrack.id) ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" /> Saved
                      </>
                    ) : (
                      <>
                        <Plus className="w-3.5 h-3.5" /> Save to Library
                      </>
                    )}
                  </button>
                  {onAddToQueue && (
                    <button
                      onClick={() => onAddToQueue(heroTrack.id)}
                      className="p-2.5 rounded-full bg-white/5 hover:bg-white/15 border border-white/10 text-white/80 hover:text-white transition cursor-pointer"
                      title="Add to Up Next Queue"
                    >
                      <ListPlus className="w-4 h-4" />
                    </button>
                  )}
                  <span className="text-xs font-mono text-white/40 ml-2">
                    {formatTime(heroTrack.duration)}
                  </span>
                </div>
              </div>
            </div>

            {/* Live Market Sync Badge */}
            <div className="flex items-center gap-3 shrink-0 self-end md:self-auto">
              <button
                onClick={() => void onSyncMarket()}
                disabled={isSyncingMarket}
                className="flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold text-black transition cursor-pointer disabled:opacity-50"
                style={{ backgroundColor: theme.secondary }}
                title="Sync latest songs from global store charts"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isSyncingMarket ? 'animate-spin' : ''}`} />
                {isSyncingMarket ? 'Syncing...' : 'Sync Market'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Universal Search Bar (Spotify & YouTube Music style) */}
      <form onSubmit={handleSubmit} className="flex gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-white/40 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search any song, artist, film, or mood (e.g. Kaavaalaa, Chuttamalle, Despacito, Lemon Yonezu...)"
            className="w-full bg-[#0d0f1c]/90 border border-white/15 rounded-2xl pl-11 pr-4 py-3 text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-cyan-400 focus:ring-1 focus:ring-cyan-400 transition shadow-inner"
          />
        </div>
        <button
          type="button"
          onClick={handleVoiceSearch}
          className={`px-4 py-3 rounded-2xl text-xs font-bold border transition cursor-pointer flex items-center gap-2 ${
            listeningVoice
              ? 'bg-rose-500/25 border-rose-400 text-rose-200 animate-pulse'
              : 'bg-white/5 border-white/15 text-white/80 hover:bg-white/15'
          }`}
          title="Voice Search (Web Speech API)"
        >
          <Mic className="w-4 h-4" />
          <span className="hidden sm:inline">{listeningVoice ? 'Listening...' : 'Voice'}</span>
        </button>
        <button
          type="submit"
          disabled={isSearching}
          className="px-6 py-3 rounded-2xl text-xs font-bold text-black cursor-pointer transition hover:scale-102 disabled:opacity-50"
          style={{ backgroundColor: theme.primary }}
        >
          {isSearching ? 'Searching...' : 'Search'}
        </button>
      </form>

      {/* Exploration Slider & Live Radar Status */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-2xl bg-white/5 border border-white/10 text-xs">
        <div className="flex items-center gap-2.5 text-white/75">
          <Compass className="w-4 h-4" style={{ color: theme.primary }} />
          <span className="font-semibold">Discovery Radar:</span>
          <span className="text-white/45">Familiar</span>
          <input
            type="range"
            min={0}
            max={100}
            value={exploration}
            onChange={(e) => setExploration(Number(e.target.value))}
            className="w-24 sm:w-32 accent-cyan-400 cursor-pointer"
          />
          <span className="text-cyan-300 font-bold">
            {exploration > 65 ? 'Adventurous' : exploration > 35 ? 'Balanced' : 'Familiar'} ({exploration}%)
          </span>
        </div>
        <div className="flex items-center gap-2.5 text-[11px] text-white/50">
          <span className="flex items-center gap-1">
            <Sparkles className="w-3.5 h-3.5" style={{ color: theme.secondary }} />
            Full Official Streams • Auto-Resolving
          </span>
          {lastSyncedAt && (
            <span>• Synced {new Date(lastSyncedAt).toLocaleTimeString()}</span>
          )}
        </div>
      </div>

      {/* Navigation Toolbar: Storefronts, Moods & Layout Switcher */}
      <div className="space-y-3">
        {/* Region & Storefront Tabs (Spotify / YouTube Music Category Row) */}
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="flex items-center gap-2 overflow-x-auto pb-1 max-w-full no-scrollbar">
            <Globe className="w-4 h-4 text-white/40 shrink-0" />
            {LANGUAGE_REGIONS.map((reg) => {
              const active = selectedRegion === reg.id;
              return (
                <button
                  key={reg.id}
                  onClick={() => {
                    setQuery('');
                    onSelectRegion(reg.id);
                  }}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold whitespace-nowrap transition cursor-pointer ${
                    active
                      ? 'text-black shadow-lg scale-102'
                      : 'bg-white/5 text-white/70 hover:bg-white/15 hover:text-white border border-white/5'
                  }`}
                  style={active ? { backgroundColor: theme.primary } : undefined}
                >
                  {reg.label}
                </button>
              );
            })}
          </div>

          {/* View Mode Toggle: Grid vs List */}
          <div className="flex items-center gap-1 bg-white/5 p-1 rounded-xl border border-white/10 shrink-0">
            <button
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-lg transition cursor-pointer ${
                viewMode === 'grid' ? 'bg-white/20 text-white' : 'text-white/40 hover:text-white'
              }`}
              title="Grid View (Spotify Cards)"
            >
              <LayoutGrid className="w-4 h-4" />
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-lg transition cursor-pointer ${
                viewMode === 'list' ? 'bg-white/20 text-white' : 'text-white/40 hover:text-white'
              }`}
              title="List View (Spotify Playlist)"
            >
              <ListIcon className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* 12 Mood & Scene Discovery Chips (NetEase / QQ Music / Spotify) */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
          {MOOD_SCENES.map((m) => (
            <button
              key={m.id}
              onClick={() => {
                setQuery(m.query);
                void onSearch(m.query);
              }}
              className="px-3 py-1.5 rounded-xl text-xs font-medium bg-[#111322]/80 hover:bg-white/15 border border-white/10 text-white/80 hover:text-white whitespace-nowrap transition cursor-pointer"
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Track Display: Spotify Grid or List View */}
      {viewMode === 'grid' ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4">
          {displayTracks.map((track) => {
            const active = track.id === currentTrackId;
            const badge =
              track.playbackBadge ||
              (track.id.startsWith('audius-') ? 'FULL (open)' : 'FULL (official player)');
            const isSaved = savedTrackIds.has(track.id);

            return (
              <div
                key={track.id}
                onClick={() => onPlayTrack(track)}
                onMouseEnter={() => {
                  if (track.playbackBadge === 'PREVIEW 30s') {
                    void resolvePlaybackSources(track);
                  }
                }}
                className={`group relative glass-panel rounded-2xl p-3 flex flex-col gap-3 cursor-pointer transition-all duration-300 hover:bg-white/10 hover:-translate-y-1 hover:shadow-2xl ${
                  active ? 'ring-2 ring-cyan-400 bg-white/10 shadow-[0_0_24px_rgba(0,245,212,0.2)]' : ''
                }`}
              >
                {/* Square Album Cover with Spotify-Style Hover Play Button */}
                <div className="relative aspect-square w-full rounded-xl overflow-hidden bg-black/40 shadow-lg">
                  <TrackArtwork
                    artworkUrl={track.artworkUrl}
                    title={track.title}
                    coverGradient={track.coverGradient}
                    coverEmoji={track.coverEmoji}
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />

                  {/* Truthful Badge Tag */}
                  <div className="absolute top-2 left-2 flex flex-col gap-1">
                    <span className="px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider bg-black/70 backdrop-blur-md text-cyan-300 border border-white/15">
                      {track.language || 'Global'}
                    </span>
                  </div>

                  {/* Spotify Floating Circular Play Button */}
                  <div
                    className={`absolute right-2.5 bottom-2.5 w-10 h-10 rounded-full flex items-center justify-center text-black shadow-2xl transition-all duration-300 transform ${
                      active
                        ? 'opacity-100 scale-100'
                        : 'opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 scale-95 group-hover:scale-100'
                    }`}
                    style={{ backgroundColor: theme.primary }}
                  >
                    {active && isPlaying ? (
                      <Pause className="w-5 h-5 fill-black" />
                    ) : (
                      <Play className="w-5 h-5 fill-black ml-0.5" />
                    )}
                  </div>
                </div>

                {/* Track Info */}
                <div className="space-y-1 min-w-0">
                  <p
                    className="text-xs sm:text-sm font-bold text-white truncate group-hover:text-cyan-300 transition-colors"
                    title={track.title}
                  >
                    {track.title}
                  </p>
                  <p className="text-[11px] text-white/55 truncate" title={track.artist}>
                    {track.artist}
                  </p>
                  <div className="flex items-center justify-between text-[10px] text-white/40 pt-1">
                    <span className="truncate">{track.genre}</span>
                    <span className="font-mono">{formatTime(track.duration)}</span>
                  </div>
                </div>

                {/* Action footer */}
                <div
                  className="flex items-center justify-between border-t border-white/5 pt-2 mt-auto"
                  onClick={(e) => e.stopPropagation()}
                >
                  <span className="text-[9px] font-bold text-emerald-400 uppercase tracking-wider">
                    {badge.includes('FULL') ? 'Full Song' : 'Preview'}
                  </span>
                  <div className="flex items-center gap-1">
                    {onAddToQueue && (
                      <button
                        onClick={() => onAddToQueue(track.id)}
                        className="p-1.5 rounded-lg hover:bg-white/10 text-white/50 hover:text-cyan-300 transition"
                        title="Add to Queue"
                      >
                        <ListPlus className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      onClick={() => void handleSave(track)}
                      className="p-1.5 rounded-lg hover:bg-white/10 text-white/50 hover:text-white transition"
                      title="Save to Library"
                    >
                      {isSaved ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Plus className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Spotify Playlist Table Row View */
        <div className="glass-panel rounded-2xl overflow-hidden border border-white/10">
          <div className="px-4 py-2.5 border-b border-white/10 flex items-center justify-between text-xs font-bold uppercase tracking-wider text-white/40">
            <div className="flex items-center gap-4 flex-1">
              <span className="w-6 text-center">#</span>
              <span>Title & Artist</span>
            </div>
            <span className="hidden md:block w-36 text-left">Genre</span>
            <span className="hidden sm:block w-28 text-left">Quality</span>
            <span className="w-16 text-right">Time</span>
          </div>

          <div className="divide-y divide-white/5">
            {displayTracks.map((track, idx) => {
              const active = track.id === currentTrackId;
              const isSaved = savedTrackIds.has(track.id);

              return (
                <div
                  key={track.id}
                  onClick={() => onPlayTrack(track)}
                  className={`px-4 py-3 flex items-center justify-between gap-4 cursor-pointer hover:bg-white/10 transition group ${
                    active ? 'bg-white/10 text-cyan-300' : ''
                  }`}
                >
                  <div className="flex items-center gap-4 min-w-0 flex-1">
                    <span className="w-6 text-center text-xs font-mono text-white/40 group-hover:hidden">
                      {idx + 1}
                    </span>
                    <button className="w-6 text-center hidden group-hover:flex items-center justify-center text-white">
                      {active && isPlaying ? (
                        <Pause className="w-3.5 h-3.5 fill-white" />
                      ) : (
                        <Play className="w-3.5 h-3.5 fill-white" />
                      )}
                    </button>

                    <TrackArtwork
                      artworkUrl={track.artworkUrl}
                      title={track.title}
                      coverGradient={track.coverGradient}
                      coverEmoji={track.coverEmoji}
                      className="w-10 h-10 rounded-lg shrink-0"
                    />

                    <div className="min-w-0">
                      <p className="text-sm font-bold text-white truncate group-hover:text-cyan-300">
                        {track.title}
                      </p>
                      <p className="text-xs text-white/55 truncate">{track.artist}</p>
                    </div>
                  </div>

                  <span className="hidden md:block w-36 text-xs text-white/50 truncate">
                    {track.genre}
                  </span>

                  <span className="hidden sm:flex items-center gap-1 w-28 text-[11px] font-bold text-emerald-300">
                    <Music2 className="w-3 h-3" /> Full Official
                  </span>

                  <div
                    className="flex items-center justify-end gap-2 w-16"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      onClick={() => void handleSave(track)}
                      className="p-1 rounded hover:bg-white/10 text-white/40 hover:text-white"
                      title="Save"
                    >
                      {isSaved ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Plus className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <span className="text-xs font-mono text-white/50 text-right">
                      {formatTime(track.duration)}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
