import React, { useEffect, useState } from 'react';
import {
  Play,
  Pause,
  SkipBack,
  SkipForward,
  Shuffle,
  Repeat,
  Heart,
  Plus,
  Check,
  Tv,
  Mic2,
  ListMusic,
  MessageSquare,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { Track, VibeTheme } from '../types';
import { SoundCloudWaveform } from './SoundCloudWaveform';
import { LyricsPanel } from './LyricsPanel';
import { SongCommentsPanel } from './SongCommentsPanel';
import { TrackArtwork } from './TrackArtwork';
import { formatTime } from '../utils/lrcParser';
import { youtubeBridge } from '../audio/youtubePlayer';

interface NowPlayingViewProps {
  currentTrack: Track;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  muted: boolean;
  shuffle: boolean;
  repeat: boolean;
  theme: VibeTheme;
  playbackSource: 'audio' | 'youtube';
  showStageVideo: boolean;
  upNextTracks: Track[];
  isSavedInLibrary: boolean;
  onTogglePlay: () => void;
  onNext: () => void;
  onPrev: () => void;
  onSeek: (seconds: number) => void;
  onToggleShuffle: () => void;
  onToggleRepeat: () => void;
  onToggleLike: (track: Track) => Promise<void>;
  onSaveToLibrary: (track: Track) => Promise<void>;
  onToggleVideo: () => void;
  onUpdateLyrics: (rawLrc: string) => void;
  onPlayTrack: (track: Track) => void;
  onSetVolume: (vol: number) => void;
  onToggleMute: () => void;
}

export const NowPlayingView: React.FC<NowPlayingViewProps> = ({
  currentTrack,
  isPlaying,
  currentTime,
  duration,
  volume,
  muted,
  shuffle,
  repeat,
  theme,
  playbackSource,
  showStageVideo,
  upNextTracks,
  isSavedInLibrary,
  onTogglePlay,
  onNext,
  onPrev,
  onSeek,
  onToggleShuffle,
  onToggleRepeat,
  onToggleLike,
  onSaveToLibrary,
  onToggleVideo,
  onUpdateLyrics,
  onPlayTrack,
  onSetVolume,
  onToggleMute,
}) => {
  const [activeSideTab, setActiveSideTab] = useState<'lyrics' | 'queue' | 'comments'>('lyrics');

  // Synchronize official YouTube player directly into the media showcase frame
  useEffect(() => {
    if (!showStageVideo || playbackSource !== 'youtube') {
      youtubeBridge.setVideoVisible(false);
      return;
    }

    const updatePosition = () => {
      const slot = document.getElementById('aizen-video-slot');
      if (!slot) return;
      const rect = slot.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        youtubeBridge.setVideoVisible(true, {
          top: rect.top,
          left: rect.left,
          width: rect.width,
          height: rect.height,
        });
      }
    };

    updatePosition();
    window.addEventListener('resize', updatePosition);
    window.addEventListener('scroll', updatePosition);
    const interval = setInterval(updatePosition, 100);

    return () => {
      window.removeEventListener('resize', updatePosition);
      window.removeEventListener('scroll', updatePosition);
      clearInterval(interval);
      youtubeBridge.setVideoVisible(false);
    };
  }, [showStageVideo, playbackSource]);

  return (
    <div className="relative rounded-3xl overflow-hidden p-6 md:p-8 border border-white/10 shadow-2xl space-y-6">
      {/* Ambient Blurred Artwork Glow Backdrop */}
      <div
        className="absolute inset-0 bg-cover bg-center filter blur-3xl opacity-20 scale-125 pointer-events-none transition-all duration-700"
        style={{
          backgroundImage: currentTrack.artworkUrl ? `url(${currentTrack.artworkUrl})` : undefined,
          backgroundColor: '#070812',
        }}
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#070812]/95 via-[#070812]/90 to-[#070812] pointer-events-none" />

      {/* Main Grid: Left Now Playing Showcase + Right Lyrics/Queue Panel */}
      <div className="relative z-10 grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
        {/* Left Column: Big Album Art + Song Details + Player Controls */}
        <div className="md:col-span-5 flex flex-col items-center text-center space-y-5">
          {/* Big Album Art / In-Place Music Video Slot */}
          <div
            id="aizen-video-slot"
            className={`relative group rounded-3xl overflow-hidden shadow-2xl border border-white/15 bg-black/50 transition-all duration-300 ${
              showStageVideo ? 'w-72 sm:w-80 h-44 sm:h-48' : 'w-64 h-64 sm:w-72 sm:h-72'
            }`}
          >
            <TrackArtwork
              artworkUrl={currentTrack.artworkUrl}
              title={currentTrack.title}
              coverGradient={currentTrack.coverGradient}
              coverEmoji={currentTrack.coverEmoji}
              className={`w-full h-full object-cover transition-opacity duration-300 ${
                showStageVideo ? 'opacity-0 pointer-events-none' : 'opacity-100 group-hover:scale-105'
              }`}
            />
            {/* Overlay Badge */}
            {!showStageVideo && (
              <div className="absolute top-3 left-3 flex gap-2">
                <span className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider bg-black/80 backdrop-blur-md text-emerald-300 border border-emerald-400/30 shadow-lg">
                  Full Song
                </span>
                {currentTrack.language && (
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-black uppercase tracking-wider bg-black/80 backdrop-blur-md text-cyan-300 border border-white/15">
                    {currentTrack.language}
                  </span>
                )}
              </div>
            )}
          </div>

          {/* Track Info */}
          <div className="space-y-1.5 max-w-sm w-full px-2">
            <h2 className="text-xl sm:text-2xl font-black text-white line-clamp-2 leading-tight" title={currentTrack.title}>
              {currentTrack.title}
            </h2>
            <p className="text-sm font-semibold text-white/70 line-clamp-1" title={currentTrack.artist}>
              {currentTrack.artist}
            </p>
            <p className="text-xs text-white/40 line-clamp-1">
              {currentTrack.album} {currentTrack.genre ? `• ${currentTrack.genre}` : ''}
            </p>
          </div>

          {/* Action Row: Heart, Save, Video PiP */}
          <div className="flex items-center gap-3">
            <button
              onClick={() => void onToggleLike(currentTrack)}
              className="p-2.5 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 transition cursor-pointer text-white/60 hover:text-rose-400"
              title={currentTrack.liked ? 'Liked' : 'Like Track'}
            >
              <Heart
                className={`w-4 h-4 ${currentTrack.liked ? 'fill-rose-500 text-rose-500' : ''}`}
              />
            </button>

            <button
              onClick={() => void onSaveToLibrary(currentTrack)}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/5 hover:bg-white/15 border border-white/10 text-xs font-bold text-white transition cursor-pointer"
              title="Save to Library"
            >
              {isSavedInLibrary ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span>Saved</span>
                </>
              ) : (
                <>
                  <Plus className="w-3.5 h-3.5" />
                  <span>Save</span>
                </>
              )}
            </button>

            {playbackSource === 'youtube' && (
              <button
                onClick={onToggleVideo}
                className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-bold transition cursor-pointer ${
                  showStageVideo
                    ? 'bg-cyan-500/25 border-cyan-400 text-cyan-200'
                    : 'bg-white/5 border-white/10 text-white/70 hover:text-white'
                }`}
                title="Pop-up Official Music Video"
              >
                <Tv className="w-3.5 h-3.5 text-cyan-300" />
                <span>{showStageVideo ? 'Hide Video' : 'Music Video'}</span>
              </button>
            )}
          </div>

          {/* SoundCloud Interactive Waveform Scrubber */}
          <div className="w-full max-w-md space-y-1 pt-2">
            <SoundCloudWaveform
              currentTime={currentTime}
              duration={duration}
              onSeek={onSeek}
              theme={theme}
              isPlaying={isPlaying}
              trackId={currentTrack.id}
            />
            <div className="flex items-center justify-between text-[11px] font-mono text-white/50 px-1">
              <span>{formatTime(currentTime)}</span>
              <span>{formatTime(duration)}</span>
            </div>
          </div>

          {/* Big Transport Playback Controls */}
          <div className="flex items-center gap-4 pt-1">
            <button
              onClick={onToggleShuffle}
              className={`p-2 rounded-xl transition cursor-pointer ${
                shuffle ? 'text-cyan-400' : 'text-white/40 hover:text-white'
              }`}
              title="Shuffle"
            >
              <Shuffle className="w-4 h-4" />
            </button>

            <button
              onClick={onPrev}
              className="p-2.5 rounded-2xl bg-white/5 hover:bg-white/15 text-white transition cursor-pointer"
              title="Previous Track"
            >
              <SkipBack className="w-5 h-5 fill-current" />
            </button>

            <button
              onClick={onTogglePlay}
              className="w-14 h-14 rounded-full flex items-center justify-center text-black shadow-2xl transition hover:scale-105 cursor-pointer"
              style={{
                background: `linear-gradient(135deg, ${theme.primary}, ${theme.secondary})`,
                boxShadow: `0 0 28px ${theme.glow}`,
              }}
              title={isPlaying ? 'Pause' : 'Play'}
            >
              {isPlaying ? (
                <Pause className="w-6 h-6 fill-black" />
              ) : (
                <Play className="w-6 h-6 fill-black ml-1" />
              )}
            </button>

            <button
              onClick={onNext}
              className="p-2.5 rounded-2xl bg-white/5 hover:bg-white/15 text-white transition cursor-pointer"
              title="Next Track"
            >
              <SkipForward className="w-5 h-5 fill-current" />
            </button>

            <button
              onClick={onToggleRepeat}
              className={`p-2 rounded-xl transition cursor-pointer ${
                repeat ? 'text-cyan-400' : 'text-white/40 hover:text-white'
              }`}
              title="Repeat Track"
            >
              <Repeat className="w-4 h-4" />
            </button>
          </div>

          {/* Volume Control */}
          <div className="flex items-center gap-2.5 w-full max-w-xs pt-1">
            <button
              onClick={onToggleMute}
              className="text-white/50 hover:text-white transition cursor-pointer"
            >
              {muted || volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
            <input
              type="range"
              min="0"
              max="1"
              step="0.02"
              value={muted ? 0 : volume}
              onChange={(e) => onSetVolume(parseFloat(e.target.value))}
              className="flex-1 accent-cyan-400 h-1 rounded-full cursor-pointer bg-white/20"
            />
          </div>
        </div>

        {/* Right Column: Tabbed Content (Synced Lyrics, Up Next Queue, Comments) */}
        <div className="md:col-span-7 glass-panel rounded-3xl p-5 border border-white/10 flex flex-col min-h-[500px]">
          {/* Tab Switcher */}
          <div className="flex items-center justify-between border-b border-white/10 pb-3 mb-4">
            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setActiveSideTab('lyrics')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  activeSideTab === 'lyrics'
                    ? 'text-black shadow-lg'
                    : 'text-white/60 hover:text-white hover:bg-white/5'
                }`}
                style={activeSideTab === 'lyrics' ? { backgroundColor: theme.primary } : undefined}
              >
                <Mic2 className="w-3.5 h-3.5" />
                <span>Live Synced Lyrics</span>
              </button>

              <button
                onClick={() => setActiveSideTab('queue')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  activeSideTab === 'queue'
                    ? 'text-black shadow-lg'
                    : 'text-white/60 hover:text-white hover:bg-white/5'
                }`}
                style={activeSideTab === 'queue' ? { backgroundColor: theme.primary } : undefined}
              >
                <ListMusic className="w-3.5 h-3.5" />
                <span>Up Next Queue ({upNextTracks.length})</span>
              </button>

              <button
                onClick={() => setActiveSideTab('comments')}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                  activeSideTab === 'comments'
                    ? 'text-black shadow-lg'
                    : 'text-white/60 hover:text-white hover:bg-white/5'
                }`}
                style={activeSideTab === 'comments' ? { backgroundColor: theme.primary } : undefined}
              >
                <MessageSquare className="w-3.5 h-3.5" />
                <span>Comments</span>
              </button>
            </div>
          </div>

          {/* Tab Body */}
          <div className="flex-1 min-h-0 flex flex-col">
            {activeSideTab === 'lyrics' ? (
              <LyricsPanel
                lyrics={currentTrack.lyrics}
                lyricsRaw={currentTrack.lyricsRaw}
                currentTime={currentTime}
                theme={theme}
                trackTitle={currentTrack.title}
                artist={currentTrack.artist}
                onSeek={onSeek}
                onUpdateLyrics={onUpdateLyrics}
              />
            ) : activeSideTab === 'queue' ? (
              <div className="space-y-3 overflow-y-auto max-h-[460px] pr-1">
                <div className="p-3 rounded-2xl bg-white/10 border border-cyan-400/30 flex items-center justify-between">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-xs font-bold text-cyan-300 uppercase tracking-wider">Now Playing</span>
                    <p className="text-sm font-bold text-white truncate">{currentTrack.title}</p>
                  </div>
                  <span className="text-xs font-mono text-cyan-300">{formatTime(duration)}</span>
                </div>

                {upNextTracks.length === 0 ? (
                  <div className="p-8 text-center text-white/40 text-xs">
                    No songs queued up next. Click "+" on any song card to add it to your queue.
                  </div>
                ) : (
                  upNextTracks.map((track, idx) => (
                    <div
                      key={track.id}
                      onClick={() => onPlayTrack(track)}
                      className="group p-2.5 rounded-2xl hover:bg-white/10 border border-white/5 flex items-center justify-between gap-3 cursor-pointer transition"
                    >
                      <div className="flex items-center gap-3 min-w-0 flex-1">
                        <span className="text-xs font-mono text-white/40 w-4 text-center">{idx + 1}</span>
                        <TrackArtwork
                          artworkUrl={track.artworkUrl}
                          title={track.title}
                          coverGradient={track.coverGradient}
                          coverEmoji={track.coverEmoji}
                          className="w-10 h-10 rounded-xl shrink-0"
                        />
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-white truncate group-hover:text-cyan-300">
                            {track.title}
                          </p>
                          <p className="text-[11px] text-white/50 truncate">{track.artist}</p>
                        </div>
                      </div>
                      <span className="text-xs font-mono text-white/40">{formatTime(track.duration)}</span>
                    </div>
                  ))
                )}
              </div>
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
  );
};
