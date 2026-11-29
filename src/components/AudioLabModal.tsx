import React from 'react';
import { Sliders, Moon, Gauge, X, RotateCcw } from 'lucide-react';
import { EQ_FREQUENCIES, EQ_PRESETS } from '../audio/zeroDelayEngine';
import { VibeTheme } from '../types';

interface AudioLabModalProps {
  open: boolean;
  onClose: () => void;
  theme: VibeTheme;
  eqGains: number[];
  onChangeEqBand: (index: number, val: number) => void;
  onApplyEqPreset: (gains: number[]) => void;
  playbackRate: number;
  onChangePlaybackRate: (rate: number) => void;
  sleepMinutesLeft: number | null;
  sleepEndOfTrack: boolean;
  onSetSleepTimer: (minutes: number | 'eot' | null) => void;
}

export const AudioLabModal: React.FC<AudioLabModalProps> = ({
  open,
  onClose,
  theme,
  eqGains,
  onChangeEqBand,
  onApplyEqPreset,
  playbackRate,
  onChangePlaybackRate,
  sleepMinutesLeft,
  sleepEndOfTrack,
  onSetSleepTimer,
}) => {
  if (!open) return null;

  const formatFreq = (hz: number) => (hz >= 1000 ? `${hz / 1000}kHz` : `${hz}Hz`);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/70 backdrop-blur-md flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl glass-panel rounded-3xl p-6 space-y-6 border border-white/15 shadow-2xl max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/10 pb-3">
          <div className="flex items-center gap-2.5">
            <Sliders className="w-5 h-5" style={{ color: theme.primary }} />
            <div>
              <h2 className="text-lg font-black text-white">AIZEN Audio Lab</h2>
              <p className="text-xs text-white/55">10-Band Hi-Fi Equalizer • Speed (0.5x–3x) • Sleep Timer</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 rounded-xl bg-white/5 hover:bg-white/15 text-white/70 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 6-Band Graphic Equalizer */}
        <div className="space-y-3">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-white/70">
              10-Band Parametric Equalizer
            </h3>
            <button
              onClick={() => onApplyEqPreset(EQ_PRESETS.flat.gains)}
              className="flex items-center gap-1 text-xs text-white/60 hover:text-white cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" /> Reset Flat
            </button>
          </div>

          {/* Presets */}
          <div className="flex flex-wrap gap-2">
            {Object.entries(EQ_PRESETS).map(([key, preset]) => (
              <button
                key={key}
                onClick={() => onApplyEqPreset(preset.gains)}
                className="px-3 py-1 rounded-full text-xs font-semibold bg-white/5 hover:bg-white/15 border border-white/10 text-white/85 transition cursor-pointer"
              >
                {preset.label}
              </button>
            ))}
          </div>

          {/* Sliders */}
          <div className="grid grid-cols-5 sm:grid-cols-10 gap-2 bg-black/40 rounded-2xl p-4 border border-white/10">
            {EQ_FREQUENCIES.map((freq, idx) => {
              const val = eqGains[idx] ?? 0;
              return (
                <div key={freq} className="flex flex-col items-center gap-2">
                  <span className="text-[11px] font-mono text-cyan-300">
                    {val > 0 ? `+${val}` : val}dB
                  </span>
                  <input
                    type="range"
                    min={-12}
                    max={12}
                    step={1}
                    value={val}
                    onChange={(e) => onChangeEqBand(idx, Number(e.target.value))}
                    className="h-24 w-2 appearance-none bg-white/15 rounded-full cursor-pointer accent-cyan-400"
                    style={{ writingMode: 'vertical-lr', direction: 'rtl' }}
                  />
                  <span className="text-[11px] font-semibold text-white/60">
                    {formatFreq(freq)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Playback Speed + Sleep Timer */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Speed */}
          <div className="bg-black/35 rounded-2xl p-4 border border-white/10 space-y-2.5">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white/70">
              <Gauge className="w-4 h-4" style={{ color: theme.primary }} />
              Playback Speed ({playbackRate}x)
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[0.5, 0.75, 1.0, 1.25, 1.5, 2.0, 3.0].map((r) => (
                <button
                  key={r}
                  onClick={() => onChangePlaybackRate(r)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                    playbackRate === r
                      ? 'text-black'
                      : 'bg-white/5 hover:bg-white/15 text-white/75'
                  }`}
                  style={playbackRate === r ? { backgroundColor: theme.primary } : undefined}
                >
                  {r}x
                </button>
              ))}
            </div>
          </div>

          {/* Sleep Timer */}
          <div className="bg-black/35 rounded-2xl p-4 border border-white/10 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-white/70">
                <Moon className="w-4 h-4" style={{ color: theme.secondary }} />
                Sleep Timer
              </div>
              {(sleepMinutesLeft !== null || sleepEndOfTrack) && (
                <span className="text-[11px] font-mono text-amber-300">
                  {sleepEndOfTrack ? 'Ends after track' : `${sleepMinutesLeft}m left`}
                </span>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {[
                { label: 'Off', val: null as null },
                { label: '15m', val: 15 },
                { label: '30m', val: 30 },
                { label: '60m', val: 60 },
                { label: 'End of Track', val: 'eot' as const },
              ].map((opt) => {
                const active =
                  (opt.val === null && sleepMinutesLeft === null && !sleepEndOfTrack) ||
                  (opt.val === 'eot' && sleepEndOfTrack) ||
                  (typeof opt.val === 'number' && sleepMinutesLeft === opt.val);
                return (
                  <button
                    key={opt.label}
                    onClick={() => onSetSleepTimer(opt.val)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition cursor-pointer ${
                      active ? 'text-black' : 'bg-white/5 hover:bg-white/15 text-white/75'
                    }`}
                    style={active ? { backgroundColor: theme.secondary } : undefined}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
