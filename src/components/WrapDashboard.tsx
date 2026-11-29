import React, { useMemo, useState } from 'react';
import { Calendar, Award, Flame, Clock, Music, Sparkles, PartyPopper } from 'lucide-react';
import { ListeningEvent, VibeTheme } from '../types';
import {
  computeWrapSummary,
  getMonthKey,
  getYearKey,
  isFirstOfMonth,
  isNewYearsDay,
} from '../utils/wrapAnalytics';

interface WrapDashboardProps {
  events: ListeningEvent[];
  theme: VibeTheme;
  onSeedDemoHistory: () => Promise<void>;
}

export const WrapDashboard: React.FC<WrapDashboardProps> = ({
  events,
  theme,
  onSeedDemoHistory,
}) => {
  const [mode, setMode] = useState<'month' | 'year'>('month');
  const [selectedMonth, setSelectedMonth] = useState<string>(getMonthKey());
  const [selectedYear, setSelectedYear] = useState<string>(getYearKey());
  const [simulateDrop, setSimulateDrop] = useState(false);

  const isMonthDrop = isFirstOfMonth() || simulateDrop;
  const isYearDrop = isNewYearsDay() || simulateDrop;

  const summary = useMemo(() => {
    return computeWrapSummary(
      events,
      mode,
      mode === 'month' ? selectedMonth : selectedYear
    );
  }, [events, mode, selectedMonth, selectedYear]);

  const formatHour = (h: number) => {
    const suffix = h >= 12 ? 'PM' : 'AM';
    const hr = h % 12 === 0 ? 12 : h % 12;
    return `${hr}:00 ${suffix}`;
  };

  return (
    <div className="space-y-6">
      {/* Scheduled Drop Banner (1st of Month & Every New Year) */}
      {(isMonthDrop || isYearDrop) && (
        <div
          className="rounded-2xl p-4 border border-white/20 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-xl"
          style={{
            background: `linear-gradient(120deg, ${theme.primary}33, ${theme.secondary}33, ${theme.accent}33)`,
          }}
        >
          <div className="flex items-center gap-3">
            <PartyPopper className="w-6 h-6 shrink-0" style={{ color: theme.primary }} />
            <div>
              <p className="text-sm font-bold text-white">
                {isYearDrop
                  ? 'Happy New Year! Your Yearly Sonic Wrap is Unlocked!'
                  : '1st of the Month! Your Monthly Sonic Wrap is Ready!'}
              </p>
              <p className="text-xs text-white/75">
                Auto-delivered every 1st of the month & every New Year's Day.
              </p>
            </div>
          </div>
          {simulateDrop && (
            <button
              onClick={() => setSimulateDrop(false)}
              className="text-xs px-3 py-1 rounded-lg bg-black/40 text-white/80 hover:bg-black/60 cursor-pointer"
            >
              Dismiss Preview
            </button>
          )}
        </div>
      )}

      {/* Controls Bar */}
      <div className="glass-panel rounded-2xl p-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 bg-black/40 p-1 rounded-xl border border-white/10">
          <button
            onClick={() => setMode('month')}
            className={`px-4 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
              mode === 'month' ? 'text-black' : 'text-white/70 hover:text-white'
            }`}
            style={mode === 'month' ? { backgroundColor: theme.primary } : undefined}
          >
            Wrap of the Month (1st)
          </button>
          <button
            onClick={() => setMode('year')}
            className={`px-4 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
              mode === 'year' ? 'text-black' : 'text-white/70 hover:text-white'
            }`}
            style={mode === 'year' ? { backgroundColor: theme.secondary } : undefined}
          >
            Wrap of the Year (New Year)
          </button>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          {mode === 'month' ? (
            <input
              type="month"
              value={selectedMonth}
              onChange={(e) => setSelectedMonth(e.target.value)}
              className="bg-black/40 border border-white/15 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-400"
            />
          ) : (
            <input
              type="number"
              min={2020}
              max={2099}
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="w-24 bg-black/40 border border-white/15 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-400"
            />
          )}

          <button
            onClick={() => setSimulateDrop((v) => !v)}
            className="px-3 py-1.5 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/20 text-white transition cursor-pointer"
          >
            {simulateDrop ? 'Hide Drop Banner' : 'Preview 1st/NY Drop'}
          </button>

          {summary.totalPlays === 0 && (
            <button
              onClick={() => void onSeedDemoHistory()}
              className="px-3 py-1.5 rounded-xl text-xs font-semibold text-black transition cursor-pointer"
              style={{ backgroundColor: theme.primary }}
            >
              Simulate Listening History
            </button>
          )}
        </div>
      </div>

      {/* Hero Wrap Card */}
      <div className="relative rounded-3xl p-[1px] rgb-border-animated shadow-2xl">
        <div className="rounded-3xl bg-[#090a14] p-6 md:p-8 space-y-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 text-xs font-semibold uppercase tracking-wider mb-2">
                <Calendar className="w-3.5 h-3.5" style={{ color: theme.primary }} />
                {summary.periodLabel}
              </div>
              <h2 className="text-3xl md:text-4xl font-black tracking-tight text-white">
                {summary.totalMinutes} <span className="text-white/50 font-normal text-xl">minutes vibed</span>
              </h2>
            </div>

            <div className="px-4 py-3 rounded-2xl bg-white/5 border border-white/10 text-right">
              <p className="text-[11px] uppercase tracking-widest text-white/50">Sonic RGB Aura</p>
              <p className="text-base font-extrabold" style={{ color: theme.primary }}>
                {summary.vibeAura}
              </p>
            </div>
          </div>

          {/* 4 Metric Tiles */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl bg-white/5 border border-white/10 p-4">
              <div className="flex items-center gap-2 text-xs text-white/50 mb-1">
                <Music className="w-3.5 h-3.5" style={{ color: theme.primary }} />
                Top Track
              </div>
              <p className="text-sm font-bold text-white truncate">
                {summary.topTrack ? summary.topTrack.title : 'Play a track to start'}
              </p>
              <p className="text-xs text-white/55 truncate">
                {summary.topTrack ? `${summary.topTrack.artist} • ${summary.topTrack.minutes}m` : '—'}
              </p>
            </div>

            <div className="rounded-2xl bg-white/5 border border-white/10 p-4">
              <div className="flex items-center gap-2 text-xs text-white/50 mb-1">
                <Award className="w-3.5 h-3.5" style={{ color: theme.secondary }} />
                Top Artist
              </div>
              <p className="text-sm font-bold text-white truncate">
                {summary.topArtist ? summary.topArtist.artist : '—'}
              </p>
              <p className="text-xs text-white/55">
                {summary.topArtist ? `${summary.topArtist.minutes} mins streamed` : 'No data yet'}
              </p>
            </div>

            <div className="rounded-2xl bg-white/5 border border-white/10 p-4">
              <div className="flex items-center gap-2 text-xs text-white/50 mb-1">
                <Flame className="w-3.5 h-3.5 text-amber-400" />
                Active Days
              </div>
              <p className="text-sm font-bold text-white">{summary.streakDays} Days</p>
              <p className="text-xs text-white/55">{summary.totalPlays} sessions logged</p>
            </div>

            <div className="rounded-2xl bg-white/5 border border-white/10 p-4">
              <div className="flex items-center gap-2 text-xs text-white/50 mb-1">
                <Clock className="w-3.5 h-3.5 text-cyan-400" />
                Peak Vibe Hour
              </div>
              <p className="text-sm font-bold text-white">{formatHour(summary.peakHour)}</p>
              <p className="text-xs text-white/55">
                Top Genre: {summary.topGenre?.genre || '—'}
              </p>
            </div>
          </div>

          {/* Top 5 Leaderboard */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-widest text-white/60 mb-3 flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5" style={{ color: theme.primary }} />
              Top Tracks Leaderboard
            </h3>
            {summary.topTracks.length === 0 ? (
              <p className="text-sm text-white/50 py-4">
                Listen to tracks on the Hologram Stage (or click "Simulate Listening History") to populate your {mode} wrap!
              </p>
            ) : (
              <div className="space-y-2.5">
                {summary.topTracks.map((t, idx) => {
                  const maxMin = summary.topTracks[0]?.minutes || 1;
                  const pct = Math.max(12, Math.round((t.minutes / maxMin) * 100));
                  return (
                    <div key={t.id} className="flex items-center gap-3">
                      <span className="w-6 text-xs font-mono font-bold text-white/40">
                        #{idx + 1}
                      </span>
                      <div className="flex-1">
                        <div className="flex justify-between text-xs mb-1">
                          <span className="font-semibold text-white">{t.title}</span>
                          <span className="text-white/60 font-mono">{t.minutes} min</span>
                        </div>
                        <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-500"
                            style={{
                              width: `${pct}%`,
                              background: `linear-gradient(90deg, ${theme.primary}, ${theme.secondary})`,
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
