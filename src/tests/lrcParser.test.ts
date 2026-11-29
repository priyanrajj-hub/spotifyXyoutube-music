import { describe, expect, it } from 'vitest';
import { formatTime, parseLrc } from '../utils/lrcParser';

describe('LRC Parser', () => {
  it('parses synced LRC timestamps and sorts chronologically', () => {
    const raw = `[00:12.50] Second line\n[00:04.00] First line\n[01:05.25] Third line`;
    const parsed = parseLrc(raw);
    expect(parsed).toHaveLength(3);
    expect(parsed[0]).toEqual({ time: 4, text: 'First line' });
    expect(parsed[1]).toEqual({ time: 12.5, text: 'Second line' });
    expect(parsed[2]).toEqual({ time: 65.25, text: 'Third line' });
  });

  it('formats seconds into mm:ss', () => {
    expect(formatTime(0)).toBe('0:00');
    expect(formatTime(65)).toBe('1:05');
  });
});
