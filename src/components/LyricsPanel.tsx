import React, { useEffect, useRef, useState } from 'react';
import { Edit3, Check, X, Sparkles } from 'lucide-react';
import { LyricLine, VibeTheme } from '../types';
import { formatTime } from '../utils/lrcParser';

interface LyricsPanelProps {
  lyrics: LyricLine[];
  lyricsRaw?: string;
  currentTime: number;
  theme: VibeTheme;
  onSeek: (time: number) => void;
  onUpdateLyrics: (rawLrc: string) => void;
}

export const LyricsPanel: React.FC<LyricsPanelProps> = ({
  lyrics,
  lyricsRaw,
  currentTime,
  theme,
  onSeek,
  onUpdateLyrics,
}) => {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(lyricsRaw || '');
  const activeRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    setDraft(lyricsRaw || '');
  }, [lyricsRaw]);

  let activeIndex = -1;
  for (let i = 0; i < lyrics.length; i++) {
    if (currentTime >= lyrics[i].time) {
      activeIndex = i;
    } else {
      break;
    }
  }

  useEffect(() => {
    if (activeRef.current && !editing) {
      activeRef.current.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  }, [activeIndex, editing]);

  const handleSave = () => {
    onUpdateLyrics(draft);
    setEditing(false);
  };

  return (
    <div className="glass-panel rounded-2xl p-4 flex flex-col h-full min-h-[340px]">
      <div className="flex items-center justify-between mb-3 pb-2 border-b border-white/10">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4" style={{ color: theme.primary }} />
          <h3 className="text-sm font-bold tracking-wide uppercase text-white/90">
            Live Synced Lyrics
          </h3>
        </div>
        {!editing ? (
          <button
            onClick={() => setEditing(true)}
            className="flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-lg bg-white/5 hover:bg-white/15 text-white/80 transition cursor-pointer"
          >
            <Edit3 className="w-3.5 h-3.5" />
            Edit .LRC
          </button>
        ) : (
          <div className="flex items-center gap-1.5">
            <button
              onClick={handleSave}
              className="flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/35 text-emerald-300 transition cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" /> Save
            </button>
            <button
              onClick={() => setEditing(false)}
              className="flex items-center gap-1 text-xs px-2 py-1 rounded-lg bg-white/5 hover:bg-white/15 text-white/70 transition cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>

      {editing ? (
        <div className="flex-1 flex flex-col gap-2">
          <p className="text-xs text-white/50">
            Paste LRC timestamps like <code className="text-cyan-300">[00:12.50] Your lyric line</code>
          </p>
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="[00:01.00] Paste synced LRC lyrics here..."
            className="flex-1 w-full rounded-xl bg-black/50 border border-white/15 p-3 text-xs font-mono text-white/90 focus:outline-none focus:border-cyan-400 resize-none"
          />
        </div>
      ) : lyrics.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center text-center p-6 text-white/50">
          <p className="text-sm font-medium text-white/70 mb-1">No synced lyrics yet</p>
          <p className="text-xs mb-3">Click "Edit .LRC" above to paste time-synced lyrics for this track.</p>
        </div>
      ) : (
        <div className="flex-1 overflow-y-auto pr-1 py-4 space-y-2">
          {lyrics.map((line, idx) => {
            const isActive = idx === activeIndex;
            const isPast = idx < activeIndex;
            return (
              <button
                key={`${line.time}-${idx}`}
                ref={isActive ? activeRef : null}
                onClick={() => onSeek(line.time)}
                className={`w-full text-left px-3 py-2 rounded-xl transition-all duration-200 cursor-pointer flex items-baseline gap-3 ${
                  isActive
                    ? 'bg-white/10 scale-[1.01] shadow-lg'
                    : 'hover:bg-white/5'
                }`}
                style={
                  isActive
                    ? {
                        borderLeft: `3px solid ${theme.primary}`,
                        boxShadow: `0 0 20px ${theme.glow}`,
                      }
                    : undefined
                }
              >
                <span className="text-[11px] font-mono text-white/35 shrink-0">
                  {formatTime(line.time)}
                </span>
                <span
                  className={`text-sm leading-relaxed transition-colors ${
                    isActive
                      ? 'font-bold text-white'
                      : isPast
                      ? 'text-white/40'
                      : 'text-white/70'
                  }`}
                  style={isActive ? { color: theme.primary } : undefined}
                >
                  {line.text}
                </span>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
