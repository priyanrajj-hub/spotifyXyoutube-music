import React, { useMemo, useRef, useState, useCallback } from 'react';
import { VibeTheme } from '../types';
import { formatTime } from '../utils/lrcParser';

interface SoundCloudWaveformProps {
  currentTime: number;
  duration: number;
  onSeek: (seconds: number) => void;
  theme: VibeTheme;
  isPlaying: boolean;
  trackId?: string;
}

export const SoundCloudWaveform: React.FC<SoundCloudWaveformProps> = ({
  currentTime,
  duration,
  onSeek,
  theme,
  isPlaying,
  trackId = 'default',
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const [hoverX, setHoverX] = useState<number | null>(null);
  const [hoverTime, setHoverTime] = useState<number | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Generate 64 deterministic bar heights (18% to 100%) based on trackId
  const bars = useMemo(() => {
    let hash = 0;
    for (let i = 0; i < trackId.length; i++) {
      hash = (hash << 5) - hash + trackId.charCodeAt(i);
      hash |= 0;
    }
    const res: number[] = [];
    const count = 56;
    for (let i = 0; i < count; i++) {
      // Natural music envelope: ramps up, dynamic middle peaks, drops at ends
      const envelope = Math.sin((i / count) * Math.PI);
      const pseudoRand = Math.abs(Math.sin((hash + i * 17) * 9.1));
      const height = Math.max(16, Math.min(100, Math.round(18 + envelope * 65 + pseudoRand * 25)));
      res.push(height);
    }
    return res;
  }, [trackId]);

  const currentPercent = duration > 0 ? Math.min(100, (currentTime / duration) * 100) : 0;
  const hoverPercent = hoverX !== null && containerRef.current
    ? Math.max(0, Math.min(100, (hoverX / containerRef.current.clientWidth) * 100))
    : null;

  const handlePointer = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!containerRef.current || duration <= 0) return;
      const rect = containerRef.current.getBoundingClientRect();
      const clientX = Math.max(rect.left, Math.min(rect.right, e.clientX));
      const x = clientX - rect.left;
      const pct = Math.max(0, Math.min(1, x / rect.width));
      setHoverX(x);
      setHoverTime(pct * duration);
      if (isDragging || e.buttons === 1) {
        onSeek(pct * duration);
      }
    },
    [duration, onSeek, isDragging]
  );

  return (
    <div
      ref={containerRef}
      onPointerDown={(e) => {
        setIsDragging(true);
        handlePointer(e);
      }}
      onPointerMove={handlePointer}
      onPointerUp={() => setIsDragging(false)}
      onPointerLeave={() => {
        setHoverX(null);
        setHoverTime(null);
        setIsDragging(false);
      }}
      className="relative w-full h-8 flex items-end justify-between gap-[2px] cursor-pointer group py-1 select-none"
    >
      {/* Floating Hover Timestamp Tooltip */}
      {hoverTime !== null && hoverX !== null && (
        <div
          className="absolute -top-7 px-2 py-0.5 rounded-md text-[10px] font-mono font-bold bg-black/90 text-white border border-white/20 shadow-xl pointer-events-none -translate-x-1/2 z-30 transition-opacity"
          style={{ left: hoverX }}
        >
          {formatTime(hoverTime)}
        </div>
      )}

      {/* Waveform Bars */}
      {bars.map((height, i) => {
        const barPct = (i / bars.length) * 100;
        const isPlayed = barPct <= currentPercent;
        const isHovered = hoverPercent !== null && barPct <= hoverPercent;

        return (
          <div
            key={i}
            className="flex-1 rounded-full transition-all duration-75 relative"
            style={{
              height: `${height}%`,
              minHeight: '4px',
              backgroundColor: isPlayed
                ? theme.primary
                : isHovered
                ? `${theme.secondary}99`
                : 'rgba(255, 255, 255, 0.22)',
              boxShadow: isPlayed && isPlaying ? `0 0 8px ${theme.glow}` : undefined,
              transform: isPlayed && isPlaying ? `scaleY(${1 + Math.sin(Date.now() / 200 + i) * 0.12})` : 'scaleY(1)',
            }}
          />
        );
      })}
    </div>
  );
};
