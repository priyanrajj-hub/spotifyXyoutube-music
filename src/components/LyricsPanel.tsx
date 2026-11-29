import React, { useEffect, useRef, useState } from 'react';
import { Edit3, Check, X, Sparkles, Languages, Mic, Share2 } from 'lucide-react';
import { LyricLine, VibeTheme } from '../types';
import { formatTime } from '../utils/lrcParser';

interface LyricsPanelProps {
  lyrics: LyricLine[];
  lyricsRaw?: string;
  currentTime: number;
  theme: VibeTheme;
  trackTitle?: string;
  artist?: string;
  onSeek: (time: number) => void;
  onUpdateLyrics: (rawLrc: string) => void;
}

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

const TRANSLATE_LANGUAGES = [
  { code: 'off', label: 'Original Only' },
  { code: 'en', label: 'English' },
  { code: 'ta', label: 'Tamil (தமிழ்)' },
  { code: 'hi', label: 'Hindi (हिन्दी)' },
  { code: 'te', label: 'Telugu (తెలుగు)' },
  { code: 'ml', label: 'Malayalam (മലയാളം)' },
  { code: 'ja', label: 'Japanese (日本語)' },
  { code: 'ko', label: 'Korean (한국어)' },
  { code: 'es', label: 'Spanish' },
  { code: 'fr', label: 'French' },
  { code: 'ar', label: 'Arabic' },
];

export const LyricsPanel: React.FC<LyricsPanelProps> = ({
  lyrics,
  lyricsRaw,
  currentTime,
  theme,
  trackTitle = 'AIZEN Track',
  artist = 'Artist',
  onSeek,
  onUpdateLyrics,
}) => {
  const [editing, setEditing] = useState(false);
  const [karaokeMode, setKaraokeMode] = useState(false);
  const [draft, setDraft] = useState(lyricsRaw || '');
  const [targetLang, setTargetLang] = useState('off');
  const [translations, setTranslations] = useState<string[]>([]);
  const [translating, setTranslating] = useState(false);
  const activeRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    setDraft(lyricsRaw || '');
  }, [lyricsRaw]);

  useEffect(() => {
    if (targetLang === 'off' || lyrics.length === 0) {
      setTranslations([]);
      return;
    }
    let cancelled = false;
    setTranslating(true);
    fetch(`${API_BASE}/api/lyrics/translate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        lines: lyrics.map((l) => l.text),
        target_lang: targetLang,
      }),
    })
      .then((r) => r.json())
      .then((data) => {
        if (!cancelled && Array.isArray(data?.translations)) {
          setTranslations(data.translations);
        }
      })
      .catch(() => {
        if (!cancelled) setTranslations([]);
      })
      .finally(() => {
        if (!cancelled) setTranslating(false);
      });

    return () => {
      cancelled = true;
    };
  }, [targetLang, lyrics]);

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

  const handleShareCard = () => {
    const activeLine = lyrics[activeIndex]?.text || lyrics[0]?.text || trackTitle;
    const canvas = document.createElement('canvas');
    canvas.width = 900;
    canvas.height = 500;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const grad = ctx.createLinearGradient(0, 0, 900, 500);
    grad.addColorStop(0, '#070812');
    grad.addColorStop(0.5, '#13162b');
    grad.addColorStop(1, '#090a14');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 900, 500);
    ctx.strokeStyle = theme.primary;
    ctx.lineWidth = 4;
    ctx.strokeRect(24, 24, 852, 452);
    ctx.fillStyle = theme.primary;
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText('AIZEN LYRIC CARD', 60, 82);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 34px sans-serif';
    ctx.fillText(`“${activeLine.slice(0, 48)}”`, 60, 230);
    ctx.fillStyle = '#94a3b8';
    ctx.font = '24px sans-serif';
    ctx.fillText(`${trackTitle} — ${artist}`, 60, 410);
    const a = document.createElement('a');
    a.href = canvas.toDataURL('image/png');
    a.download = `${trackTitle.replace(/[^a-z0-9]/gi, '_')}_lyric_card.png`;
    a.click();
  };

  return (
    <div className="glass-panel rounded-2xl p-4 flex flex-col h-full min-h-[340px]">
      <div className="flex items-center justify-between gap-2 mb-3 pb-2 border-b border-white/10 flex-wrap">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4" style={{ color: theme.primary }} />
          <h3 className="text-sm font-bold tracking-wide uppercase text-white/90">
            Live Synced Lyrics
          </h3>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            onClick={() => setKaraokeMode((k) => !k)}
            className={`flex items-center gap-1 text-[11px] px-2 py-1 rounded-lg border transition cursor-pointer ${
              karaokeMode
                ? 'bg-fuchsia-500/25 border-fuchsia-400 text-fuchsia-200 font-bold'
                : 'bg-white/5 border-white/10 text-white/75 hover:bg-white/15'
            }`}
            title="Large Sing-Along Karaoke Mode"
          >
            <Mic className="w-3 h-3" /> Karaoke
          </button>
          <button
            onClick={handleShareCard}
            className="flex items-center gap-1 text-[11px] px-2 py-1 rounded-lg bg-white/5 hover:bg-white/15 border border-white/10 text-white/75 transition cursor-pointer"
            title="Download Shareable Lyric Card"
          >
            <Share2 className="w-3 h-3" /> Card
          </button>
          <div className="flex items-center gap-1 bg-white/5 border border-white/10 rounded-lg px-2 py-1">
            <Languages className="w-3.5 h-3.5 text-cyan-300" />
            <select
              value={targetLang}
              onChange={(e) => setTargetLang(e.target.value)}
              className="bg-transparent text-[11px] font-semibold text-white focus:outline-none cursor-pointer"
              title="Translate lyrics to your language"
            >
              {TRANSLATE_LANGUAGES.map((l) => (
                <option key={l.code} value={l.code} className="bg-[#0b0c16] text-white">
                  {l.label}
                </option>
              ))}
            </select>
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
      </div>

      {translating && (
        <div className="text-[11px] text-cyan-300 mb-2 animate-pulse">
          Translating synced lyrics...
        </div>
      )}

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
            const translated = translations[idx];
            return (
              <button
                key={`${line.time}-${idx}`}
                ref={isActive ? activeRef : null}
                onClick={() => onSeek(line.time)}
                className={`w-full text-left px-3 py-2 rounded-xl transition-all duration-200 cursor-pointer flex items-baseline gap-3 ${
                  isActive ? 'bg-white/10 scale-[1.01] shadow-lg' : 'hover:bg-white/5'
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
                <div className="flex flex-col">
                  <span
                    className={`${karaokeMode ? 'text-lg' : 'text-sm'} leading-relaxed transition-colors ${
                      isActive ? 'font-bold text-white' : isPast ? 'text-white/40' : 'text-white/75'
                    }`}
                    style={isActive ? { color: theme.primary } : undefined}
                  >
                    {line.text}
                  </span>
                  {translated && (
                    <span
                      className={`text-xs italic mt-0.5 ${
                        isActive ? 'text-cyan-200' : 'text-white/45'
                      }`}
                    >
                      {translated}
                    </span>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
};
