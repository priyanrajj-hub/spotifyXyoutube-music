import React from 'react';
import { VibeTheme } from '../types';
import { TrackArtwork } from './TrackArtwork';

interface VinylTurntableStageProps {
  isPlaying: boolean;
  trackTitle: string;
  artist: string;
  album: string;
  artworkUrl?: string;
  coverGradient: string;
  coverEmoji: string;
  activeLyric: string;
  theme: VibeTheme;
  onTogglePlay: () => void;
}

export const VinylTurntableStage: React.FC<VinylTurntableStageProps> = ({
  isPlaying,
  trackTitle,
  artist,
  album,
  artworkUrl,
  coverGradient,
  coverEmoji,
  activeLyric,
  theme,
  onTogglePlay,
}) => {
  return (
    <div className="relative w-full h-full min-h-[380px] rounded-2xl overflow-hidden border border-white/10 bg-[#05050b] shadow-2xl flex flex-col items-center justify-center p-6 select-none">
      {/* Blurred Album Art Atmospheric Backdrop (NetEase / QQ Music signature) */}
      {artworkUrl && (
        <img
          src={artworkUrl}
          alt=""
          className="absolute inset-0 w-full h-full object-cover scale-125 blur-3xl opacity-30 pointer-events-none transition-all duration-700"
        />
      )}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: `radial-gradient(circle at 50% 45%, ${theme.primary}22, rgba(5,5,11,0.88) 70%)`,
        }}
      />

      {/* Top Badge */}
      <div className="absolute top-4 left-4 right-4 flex items-center justify-between z-10">
        <span className="px-3 py-1 rounded-full bg-black/55 backdrop-blur-md border border-white/10 text-[11px] font-bold uppercase tracking-wider text-cyan-300">
          Vinyl Turntable • Tap Disc to {isPlaying ? 'Pause' : 'Play'}
        </span>
        <span className="px-2.5 py-1 rounded-full bg-black/55 backdrop-blur-md border border-white/10 text-[11px] font-mono text-white/70">
          {album}
        </span>
      </div>

      {/* Animated Tonearm / Needle */}
      <div
        className="relative z-20 mb-[-36px] ml-28 pointer-events-none transition-transform duration-700 ease-out origin-top-right"
        style={{
          transform: isPlaying ? 'rotate(18deg)' : 'rotate(-14deg)',
        }}
      >
        <div className="w-6 h-6 rounded-full bg-zinc-700 border-2 border-white/30 shadow-lg ml-auto" />
        <div className="w-1.5 h-28 bg-gradient-to-b from-zinc-300 to-zinc-500 rounded-full mx-auto -mt-2 shadow-xl" />
        <div
          className="w-4 h-6 rounded bg-zinc-800 border border-cyan-400/60 mx-auto -mt-1"
          style={{ boxShadow: isPlaying ? `0 0 12px ${theme.primary}` : 'none' }}
        />
      </div>

      {/* Spinning Vinyl Disc */}
      <button
        onClick={onTogglePlay}
        className={`relative z-10 w-52 h-52 sm:w-60 sm:h-60 rounded-full p-3 shadow-2xl cursor-pointer transition-transform hover:scale-[1.02] border-2 border-white/20 ${
          isPlaying ? 'animate-[spin_8s_linear_infinite]' : ''
        }`}
        style={{
          background:
            'repeating-radial-gradient(circle, #1f2029 0px, #0b0c12 4px, #1f2029 8px)',
          boxShadow: isPlaying
            ? `0 0 45px ${theme.glow}, inset 0 0 24px rgba(255,255,255,0.14)`
            : '0 20px 50px rgba(0,0,0,0.8), inset 0 0 18px rgba(255,255,255,0.08)',
        }}
        title={isPlaying ? 'Pause' : 'Play'}
      >
        {/* Center Album Art Sticker */}
        <div className="w-full h-full flex items-center justify-center">
          <TrackArtwork
            artworkUrl={artworkUrl}
            title={trackTitle}
            coverGradient={coverGradient}
            coverEmoji={coverEmoji}
            className="w-28 h-28 sm:w-32 sm:h-32 rounded-full border-4 border-black/80"
          />
        </div>
      </button>

      {/* Track Info + Active Lyric */}
      <div className="relative z-10 mt-6 text-center max-w-md space-y-1">
        <h3 className="text-lg font-black text-white truncate">{trackTitle}</h3>
        <p className="text-xs text-white/65 truncate">{artist}</p>
        {activeLyric && (
          <p className="text-sm font-semibold pt-2 transition-all" style={{ color: theme.primary }}>
            “{activeLyric}”
          </p>
        )}
      </div>
    </div>
  );
};
