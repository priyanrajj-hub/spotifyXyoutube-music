import React, { useEffect, useState } from 'react';
import { Mic2, Search, Play, ArrowLeft, Headphones } from 'lucide-react';
import { fetchPodcastEpisodes, searchPodcasts } from '../services/globalCatalog';
import { PodcastShow, Track, VibeTheme } from '../types';
import { formatTime } from '../utils/lrcParser';

interface PodcastsHubProps {
  theme: VibeTheme;
  currentTrackId: string;
  onPlayTrack: (track: Track) => void;
}

const TOP_PODCASTERS = [
  'Lex Fridman',
  'Joe Rogan',
  'Huberman Lab',
  'Raj Shamani',
  'Nikhil Kamath WTF',
  'The Ranveer Show',
  'Diary Of A CEO',
  'Mel Robbins',
  'TED Talks Daily',
  'Waveform MKBHD',
  'Tamil Podcasts',
  'Hindi Podcasts',
  'Telugu Podcasts',
];

export const PodcastsHub: React.FC<PodcastsHubProps> = ({
  theme,
  currentTrackId,
  onPlayTrack,
}) => {
  const [query, setQuery] = useState('Lex Fridman');
  const [shows, setShows] = useState<PodcastShow[]>([]);
  const [selectedShow, setSelectedShow] = useState<PodcastShow | null>(null);
  const [episodes, setEpisodes] = useState<Track[]>([]);
  const [loading, setLoading] = useState(false);

  const runSearch = async (q: string) => {
    setLoading(true);
    setSelectedShow(null);
    try {
      const res = await searchPodcasts(q);
      setShows(res);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void runSearch('top podcasts');
  }, []);

  const openShow = async (show: PodcastShow) => {
    setSelectedShow(show);
    setLoading(true);
    try {
      const eps = await fetchPodcastEpisodes(show);
      setEpisodes(eps);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="glass-panel rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Mic2 className="w-4 h-4" style={{ color: theme.secondary }} />
            <span className="text-xs font-bold uppercase tracking-wider text-amber-300">
              All Top Podcasters • Full Episodes • 100% Free
            </span>
          </div>
          <h2 className="text-2xl font-black text-white">Global Podcasts Hub</h2>
          <p className="text-xs text-white/55">
            Stream full-length episodes from any podcaster worldwide, ad-free in AIZEN
          </p>
        </div>
      </div>

      {/* Search */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void runSearch(query);
        }}
        className="flex gap-2"
      >
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-white/40 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search any podcaster or topic (e.g. Joe Rogan, Huberman, Tamil Podcast, Tech...)"
            className="w-full bg-white/5 border border-white/15 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white focus:outline-none focus:border-cyan-400"
          />
        </div>
        <button
          type="submit"
          className="px-5 py-2.5 rounded-xl text-xs font-bold text-black cursor-pointer"
          style={{ backgroundColor: theme.primary }}
        >
          Find Podcasts
        </button>
      </form>

      {/* Top Podcaster Quick Chips */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        <Headphones className="w-4 h-4 text-white/50 shrink-0" />
        {TOP_PODCASTERS.map((name) => (
          <button
            key={name}
            onClick={() => {
              setQuery(name);
              void runSearch(name);
            }}
            className="px-3 py-1.5 rounded-full text-xs font-semibold bg-white/5 hover:bg-white/15 text-white/80 whitespace-nowrap transition cursor-pointer"
          >
            {name}
          </button>
        ))}
      </div>

      {loading && (
        <div className="text-center py-10 text-sm text-white/60">Loading free podcast feeds...</div>
      )}

      {/* Episode View */}
      {!loading && selectedShow && (
        <div className="space-y-4">
          <button
            onClick={() => setSelectedShow(null)}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-cyan-300 hover:text-cyan-200 cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" /> Back to Podcasts
          </button>

          <div className="glass-panel rounded-2xl p-4 flex items-center gap-4">
            {selectedShow.artworkUrl && (
              <img
                src={selectedShow.artworkUrl}
                alt={selectedShow.title}
                className="w-16 h-16 rounded-xl object-cover"
              />
            )}
            <div>
              <h3 className="text-lg font-bold text-white">{selectedShow.title}</h3>
              <p className="text-xs text-white/60">
                {selectedShow.author} • {selectedShow.genre} • {episodes.length} latest episodes
              </p>
            </div>
          </div>

          <div className="space-y-2">
            {episodes.map((ep) => {
              const active = ep.id === currentTrackId;
              return (
                <div
                  key={ep.id}
                  onClick={() => onPlayTrack(ep)}
                  className={`glass-panel rounded-xl p-3.5 flex items-center justify-between gap-3 cursor-pointer hover:bg-white/10 transition ${
                    active ? 'ring-1 ring-cyan-400/70 bg-white/10' : ''
                  }`}
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white truncate">{ep.title}</p>
                    <p className="text-xs text-white/55">
                      {ep.artist} • {formatTime(ep.duration)}
                    </p>
                  </div>
                  <button
                    className="p-2 rounded-lg text-black shrink-0 cursor-pointer"
                    style={{ backgroundColor: theme.secondary }}
                  >
                    <Play className="w-4 h-4 fill-black" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Shows Grid */}
      {!loading && !selectedShow && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {shows.map((show) => (
            <button
              key={show.id}
              onClick={() => void openShow(show)}
              className="glass-panel rounded-2xl p-3.5 text-left hover:bg-white/10 transition cursor-pointer flex flex-col gap-3"
            >
              {show.artworkUrl && (
                <img
                  src={show.artworkUrl}
                  alt={show.title}
                  className="w-full aspect-square rounded-xl object-cover"
                />
              )}
              <div className="min-w-0">
                <p className="text-sm font-bold text-white truncate">{show.title}</p>
                <p className="text-xs text-white/60 truncate">{show.author}</p>
                <span className="inline-block mt-1 text-[10px] px-2 py-0.5 rounded-full bg-white/10 text-white/70">
                  {show.genre}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
};
