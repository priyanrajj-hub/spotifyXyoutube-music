import React, { useState } from 'react';
import { Globe, RefreshCw, Search, Play, Plus, Radio, Mic, Sparkles, Compass } from 'lucide-react';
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
  onSearch: (query: string) => Promise<void>;
  onSyncMarket: () => Promise<void>;
  onPlayTrack: (track: Track) => void;
  onSaveToLibrary: (track: Track) => Promise<void>;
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
  onSearch,
  onSyncMarket,
  onPlayTrack,
  onSaveToLibrary,
}) => {
  const [query, setQuery] = useState('');
  const [exploration, setExploration] = useState(40);
  const [listeningVoice, setListeningVoice] = useState(false);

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

  const displayTracks = query.trim() && searchResults.length > 0 ? searchResults : marketTracks;

  return (
    <div className="space-y-5">
      {/* Header & Market Radar Status */}
      <div className="glass-panel rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Radio className="w-4 h-4 animate-pulse" style={{ color: theme.primary }} />
            <span className="text-xs font-bold uppercase tracking-wider text-emerald-300">
              Auto-Updated Market Radar • All Languages • 100% Free
            </span>
          </div>
          <h2 className="text-2xl font-black text-white">Global Music & New Releases</h2>
          <p className="text-xs text-white/55">
            Automatically refreshes when new songs enter the market
            {lastSyncedAt ? ` • Last synced ${new Date(lastSyncedAt).toLocaleTimeString()}` : ''}
          </p>
        </div>

        <button
          onClick={() => void onSyncMarket()}
          disabled={isSyncingMarket}
          className="flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-bold text-black transition cursor-pointer disabled:opacity-50 shrink-0"
          style={{ backgroundColor: theme.primary }}
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isSyncingMarket ? 'animate-spin' : ''}`} />
          {isSyncingMarket ? 'Syncing Market...' : 'Sync New Releases'}
        </button>
      </div>

      {/* Universal Search Bar */}
      <form onSubmit={handleSubmit} className="flex gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-white/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search ANY song, artist, or language from the internet (Tamil, Hindi, English, K-Pop, Spanish...)"
            className="w-full bg-white/5 border border-white/15 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-400"
          />
        </div>
        <button
          type="button"
          onClick={handleVoiceSearch}
          className={`px-3.5 py-2.5 rounded-xl text-xs font-bold border transition cursor-pointer flex items-center gap-1.5 ${
            listeningVoice
              ? 'bg-rose-500/25 border-rose-400 text-rose-200 animate-pulse'
              : 'bg-white/5 border-white/15 text-white/80 hover:bg-white/15'
          }`}
          title="Voice Search (Web Speech API)"
        >
          <Mic className="w-4 h-4" />
          <span className="hidden sm:inline">{listeningVoice ? 'Listening...' : 'Voice / Hum'}</span>
        </button>
        <button
          type="submit"
          disabled={isSearching}
          className="px-5 py-2.5 rounded-xl text-xs font-bold text-black cursor-pointer transition hover:opacity-90"
          style={{ backgroundColor: theme.secondary }}
        >
          {isSearching ? 'Searching...' : 'Find'}
        </button>
      </form>

      {/* Exploration Slider (Familiar <-> Adventurous) */}
      <div className="flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-xl bg-white/5 border border-white/10 text-xs">
        <div className="flex items-center gap-2 text-white/75">
          <Compass className="w-4 h-4" style={{ color: theme.primary }} />
          <span className="font-semibold">Discovery Exploration:</span>
          <span className="text-white/50">Familiar</span>
          <input
            type="range"
            min={0}
            max={100}
            value={exploration}
            onChange={(e) => setExploration(Number(e.target.value))}
            className="w-28 accent-cyan-400 cursor-pointer"
          />
          <span className="text-cyan-300 font-semibold">
            {exploration > 65 ? 'Adventurous' : exploration > 35 ? 'Balanced' : 'Familiar'} ({exploration}%)
          </span>
        </div>
        <span className="text-[11px] text-white/50 flex items-center gap-1">
          <Sparkles className="w-3 h-3" style={{ color: theme.secondary }} />
          Coverage: Full Stream &gt; Official Embed &gt; Preview
        </span>
      </div>

      {/* Language / Region Selector */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <Globe className="w-4 h-4 text-white/50 shrink-0" />
        {LANGUAGE_REGIONS.map((reg) => {
          const active = selectedRegion === reg.id;
          return (
            <button
              key={reg.id}
              onClick={() => {
                setQuery('');
                onSelectRegion(reg.id);
              }}
              className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition cursor-pointer ${
                active ? 'text-black' : 'bg-white/5 text-white/75 hover:bg-white/15'
              }`}
              style={active ? { backgroundColor: theme.primary } : undefined}
            >
              {reg.label}
            </button>
          );
        })}
      </div>

      {/* 12 Mood & Scene Discovery Tiles (NetEase / QQ Music inspired) */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1">
        {MOOD_SCENES.map((m) => (
          <button
            key={m.id}
            onClick={() => {
              setQuery(m.query);
              void onSearch(m.query);
            }}
            className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-white/5 hover:bg-white/15 border border-white/10 text-white/80 whitespace-nowrap transition cursor-pointer"
          >
            {m.label}
          </button>
        ))}
      </div>

      {/* Results Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
        {displayTracks.map((track) => {
          const active = track.id === currentTrackId;
          const badge = track.playbackBadge || (track.id.startsWith('audius-') ? 'FULL (open)' : 'PREVIEW 30s');
          const isPreview = badge === 'PREVIEW 30s';
          return (
            <div
              key={track.id}
              onClick={() => onPlayTrack(track)}
              onMouseEnter={() => {
                if (track.playbackBadge === 'PREVIEW 30s') {
                  void resolvePlaybackSources(track);
                }
              }}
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
                  className="w-12 h-12 rounded-xl"
                />
                <div className="min-w-0">
                  <p className="text-sm font-bold text-white truncate" title={track.title}>
                    {track.title}
                  </p>
                  <p className="text-xs text-white/60 truncate" title={track.artist}>
                    {track.artist}
                  </p>
                  <div className="flex items-center gap-1.5 flex-wrap mt-0.5">
                    <span
                      className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${
                        isPreview
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                          : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      }`}
                    >
                      {badge}
                    </span>
                    {track.language && (
                      <span className="px-1.5 py-0.5 rounded text-[9px] bg-white/10 text-white/75">
                        {track.language}
                      </span>
                    )}
                    <span className="text-[10px] font-mono text-white/55">
                      {formatTime(track.duration)}
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-1 shrink-0" onClick={(e) => e.stopPropagation()}>
                {track.versions && track.versions.length > 1 && (
                  <select
                    onChange={(e) => {
                      const v = track.versions?.find((ver) => ver.track.id === e.target.value);
                      if (v) onPlayTrack(v.track);
                    }}
                    className="bg-white/10 text-[10px] text-white rounded-lg px-1.5 py-1 cursor-pointer max-w-[68px]"
                    title="Switch version"
                  >
                    {track.versions.map((v) => (
                      <option key={v.track.id} value={v.track.id} className="bg-[#0b0c16]">
                        {v.label}
                      </option>
                    ))}
                  </select>
                )}
                <button
                  onClick={() => void onSaveToLibrary(track)}
                  className="p-2 rounded-lg bg-white/5 hover:bg-white/15 text-white/75 hover:text-white transition cursor-pointer"
                  title="Save to Library"
                >
                  <Plus className="w-4 h-4" />
                </button>
                <button
                  onClick={() => onPlayTrack(track)}
                  className="px-2.5 py-2 rounded-lg text-black transition cursor-pointer flex items-center gap-1 text-[10px] font-bold"
                  style={{ backgroundColor: theme.primary }}
                  title={isPreview ? 'Play full song via official resolver' : 'Play'}
                >
                  <Play className="w-3.5 h-3.5 fill-black" />
                  {isPreview && <span className="hidden xl:inline">Play full</span>}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
