import { Track, VibeTheme, VibeThemeId } from '../types';
import { parseLrc } from '../utils/lrcParser';

export const VIBE_THEMES: Record<VibeThemeId, VibeTheme> = {
  cyberpunk: {
    id: 'cyberpunk',
    name: 'Cyberpunk Neon',
    primary: '#00f5d4',
    secondary: '#ff2a85',
    accent: '#7b2cbf',
    glow: 'rgba(0, 245, 212, 0.45)',
    gradient: 'from-cyan-400 via-fuchsia-500 to-purple-600',
  },
  'clean-dark': {
    id: 'clean-dark',
    name: 'Clean Dark',
    primary: '#38bdf8',
    secondary: '#6366f1',
    accent: '#94a3b8',
    glow: 'rgba(56, 189, 248, 0.3)',
    gradient: 'from-slate-400 via-sky-500 to-indigo-500',
  },
  light: {
    id: 'light',
    name: 'Clean Light',
    primary: '#0284c7',
    secondary: '#db2777',
    accent: '#7c3aed',
    glow: 'rgba(2, 132, 199, 0.25)',
    gradient: 'from-sky-500 via-pink-500 to-violet-600',
  },
  'high-contrast': {
    id: 'high-contrast',
    name: 'High Contrast',
    primary: '#ffff00',
    secondary: '#00ffff',
    accent: '#ffffff',
    glow: 'rgba(255, 255, 0, 0.5)',
    gradient: 'from-yellow-300 via-cyan-300 to-white',
  },
  emerald: {
    id: 'emerald',
    name: 'Emerald Matrix',
    primary: '#10b981',
    secondary: '#06b6d4',
    accent: '#84cc16',
    glow: 'rgba(16, 185, 129, 0.45)',
    gradient: 'from-emerald-400 via-teal-400 to-cyan-500',
  },
  solar: {
    id: 'solar',
    name: 'Solar Flare',
    primary: '#f59e0b',
    secondary: '#ef4444',
    accent: '#ec4899',
    glow: 'rgba(245, 158, 11, 0.45)',
    gradient: 'from-amber-400 via-orange-500 to-rose-500',
  },
  crimson: {
    id: 'crimson',
    name: 'Crimson Pulse',
    primary: '#ff2a55',
    secondary: '#9333ea',
    accent: '#3b82f6',
    glow: 'rgba(255, 42, 85, 0.45)',
    gradient: 'from-rose-500 via-fuchsia-600 to-indigo-600',
  },
  aurora: {
    id: 'aurora',
    name: 'Aurora Borealis',
    primary: '#38bdf8',
    secondary: '#a855f7',
    accent: '#34d399',
    glow: 'rgba(56, 189, 248, 0.45)',
    gradient: 'from-sky-400 via-violet-500 to-emerald-400',
  },
  prism: {
    id: 'prism',
    name: 'RGB Prism Cycle',
    primary: '#ff0080',
    secondary: '#00ff88',
    accent: '#00d4ff',
    glow: 'rgba(255, 0, 128, 0.45)',
    gradient: 'from-pink-500 via-emerald-400 to-cyan-400',
  },
};

const rawNeonLyrics = `[00:00.50] Neon lights awaken in the midnight rain
[00:04.50] Zero static, zero ads, pure electric vein
[00:08.50] Hologram silhouettes dancing on the glass
[00:12.50] Bassline shaking every shadow as we pass
[00:16.50] Feel the RGB horizon burning in the dark
[00:20.50] Every frequency alive, every beat a spark
[00:24.50] Spin the prism, let the laser frequencies collide
[00:28.50] We are weightless in the sound, riding on the tide`;

const rawMidnightLyrics = `[00:00.50] City skyline glowing under violet skies
[00:04.20] Heartbeat synced to 124, no compromise
[00:08.00] Holographic dancer moving to the sub-bass drop
[00:12.00] Instant playback, zero lag, we never stop
[00:16.00] Shadows bending in the cyan laser beam
[00:20.00] Living inside an audio-reactive neon dream
[00:24.00] Turn the vibe up till the speakers overflow
[00:28.00] Midnight pulse is taking over the whole show`;

const rawLotusLyrics = `[00:00.50] Digital petals blooming in the cyber mist
[00:04.80] Floating through the frequencies we can't resist
[00:09.20] Astral particles swirling in a golden ring
[00:13.60] Listen to the hologram spirit start to sing
[00:18.00] Smooth reflections on the dark obsidian floor
[00:22.40] Zero interruptions, open up the soundwave door
[00:27.00] Breathe the rhythm in, let the spectrum shine`;

const rawSolarLyrics = `[00:00.50] Ignite the stage with a hundred-twenty-eight BPM
[00:04.00] Solar flare rising like a luminous gem
[00:08.00] Amber lasers cutting through the midnight haze
[00:12.00] Watch the hologram dancer set the room ablaze
[00:16.00] Faster than light, zero buffering in sight
[00:20.00] Pure high-voltage energy all through the night
[00:24.00] Hands up high as the synthesizer climbs
[00:28.00] Echoes of the future ringing through the times`;

const rawVelvetLyrics = `[00:00.50] Deep velvet basslines rolling nice and slow
[00:05.00] Emerald lasers casting an electric glow
[00:10.00] Every note crystal clear, ad-free atmosphere
[00:15.00] Pull the rhythm close and keep the headphones near
[00:20.00] Offline ready, saved inside your private vault
[00:25.00] Pure uninterrupted groove without a single halt`;

const rawStarlightLyrics = `[00:00.50] Starlight echoes bouncing off the stereo wall
[00:04.50] Catch the holographic dancer before we fall
[00:08.50] Aurora colors painting every single beat
[00:12.50] From the first of the month to the New Year's heat
[00:16.50] Every minute counted in your sonic wrap
[00:20.50] Dancing through the cosmos with no gap
[00:24.50] Let the prism carry us into tomorrow's light
[00:28.50] Starlight echoes burning bright tonight`;

export const BUILT_IN_TRACKS: Track[] = [
  {
    id: 'lora-neon-drift',
    title: 'Neon Drift (Hologram Mix)',
    artist: 'LORA Synth Collective',
    album: 'Cybernetic Horizons',
    genre: 'Synthwave',
    duration: 180,
    bpm: 118,
    coverGradient: 'from-cyan-500 via-fuchsia-500 to-purple-700',
    coverEmoji: '⚡',
    sourceType: 'synth',
    synthPreset: 'neon-drift',
    lyricsRaw: rawNeonLyrics,
    lyrics: parseLrc(rawNeonLyrics),
    downloaded: true,
    sizeBytes: 2_822_400,
    addedAt: Date.now() - 86400000 * 5,
    liked: true,
  },
  {
    id: 'lora-midnight-pulse',
    title: 'Midnight Pulse 124',
    artist: 'Kairo & The Prisms',
    album: 'Afterglow Protocol',
    genre: 'Electronic',
    duration: 180,
    bpm: 124,
    coverGradient: 'from-indigo-500 via-purple-600 to-pink-500',
    coverEmoji: '🌌',
    sourceType: 'synth',
    synthPreset: 'midnight-pulse',
    lyricsRaw: rawMidnightLyrics,
    lyrics: parseLrc(rawMidnightLyrics),
    downloaded: true,
    sizeBytes: 2_822_400,
    addedAt: Date.now() - 86400000 * 4,
    liked: true,
  },
  {
    id: 'lora-cyber-lotus',
    title: 'Cyber Lotus',
    artist: 'Aria Vex',
    album: 'Astral Frequencies',
    genre: 'Chillwave',
    duration: 180,
    bpm: 108,
    coverGradient: 'from-emerald-400 via-teal-500 to-cyan-600',
    coverEmoji: '🪷',
    sourceType: 'synth',
    synthPreset: 'cyber-lotus',
    lyricsRaw: rawLotusLyrics,
    lyrics: parseLrc(rawLotusLyrics),
    downloaded: false,
    sizeBytes: 2_822_400,
    addedAt: Date.now() - 86400000 * 3,
    liked: false,
  },
  {
    id: 'lora-solar-flare',
    title: 'Solar Flare Overdrive',
    artist: 'Hyperion',
    album: 'RGB Velocity',
    genre: 'Dance',
    duration: 180,
    bpm: 128,
    coverGradient: 'from-amber-400 via-orange-500 to-rose-600',
    coverEmoji: '🔥',
    sourceType: 'synth',
    synthPreset: 'solar-flare',
    lyricsRaw: rawSolarLyrics,
    lyrics: parseLrc(rawSolarLyrics),
    downloaded: true,
    sizeBytes: 2_822_400,
    addedAt: Date.now() - 86400000 * 2,
    liked: true,
  },
  {
    id: 'lora-velvet-bass',
    title: 'Velvet Sub-Bass',
    artist: 'Nocturne Lab',
    album: 'Deep Obsidian',
    genre: 'Lo-Fi Bass',
    duration: 180,
    bpm: 96,
    coverGradient: 'from-rose-500 via-fuchsia-600 to-indigo-700',
    coverEmoji: '🎧',
    sourceType: 'synth',
    synthPreset: 'velvet-bass',
    lyricsRaw: rawVelvetLyrics,
    lyrics: parseLrc(rawVelvetLyrics),
    downloaded: false,
    sizeBytes: 2_822_400,
    addedAt: Date.now() - 86400000 * 1,
    liked: false,
  },
  {
    id: 'lora-starlight-echo',
    title: 'Starlight Echoes',
    artist: 'LORA Synth Collective',
    album: 'New Year Wrap Edition',
    genre: 'Dream Pop',
    duration: 180,
    bpm: 122,
    coverGradient: 'from-sky-400 via-violet-500 to-emerald-400',
    coverEmoji: '✨',
    sourceType: 'synth',
    synthPreset: 'starlight-echo',
    lyricsRaw: rawStarlightLyrics,
    lyrics: parseLrc(rawStarlightLyrics),
    downloaded: true,
    sizeBytes: 2_822_400,
    addedAt: Date.now(),
    liked: true,
  },
];
