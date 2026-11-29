import { LyricLine } from '../types';

/**
 * Parses standard LRC format ("[mm:ss.xx] Lyric text") into sorted LyricLine[].
 */
export function parseLrc(raw?: string): LyricLine[] {
  if (!raw || !raw.trim()) return [];
  const lines: LyricLine[] = [];
  const regex = /\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]\s*(.*)/;

  for (const row of raw.split(/\r?\n/)) {
    const match = row.match(regex);
    if (match) {
      const minutes = parseInt(match[1], 10);
      const seconds = parseInt(match[2], 10);
      const msPart = match[3] ? parseInt(match[3].padEnd(3, '0'), 10) / 1000 : 0;
      const text = match[4].trim();
      if (text) {
        lines.push({ time: minutes * 60 + seconds + msPart, text });
      }
    }
  }

  return lines.sort((a, b) => a.time - b.time);
}

export function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}
