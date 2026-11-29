# AIZEN — Ad-Free Hologram RGB Music App

A fast, **zero-delay, 100% ad-free** music app combining Spotify & YouTube Music convenience with power-user audio features requested by listeners across Reddit (`r/androidapps`, `r/DigitalAudioPlayer`, `r/foss`):

## Features

- **Zero-Delay Audio Engine**: Web Audio API + pre-warmed object URLs for 0ms track switching, OS Media Session hardware keys, keyboard shortcuts (`Space`, `←`/`→`, `M`), shuffle, repeat, and an **Up Next Queue**.
- **Hologram Video Dancing Stage**: Real-time 60fps Canvas stage driven by live FFT frequency bands (`bass`, `mid`, `treble`) with 4 modes:
  - **Hologram Dancer** (articulated cyber-humanoid dancing to the beat)
  - **Cyber Core** (rotating wireframe rings)
  - **Astral Spirit** (flowing neon frequency ribbons)
  - **Laser EQ** (44-band RGB spectrum stage)
- **RGB Vibe Themes**: Cyberpunk Neon, Emerald Matrix, Solar Flare, Crimson Pulse, Aurora Borealis, and live-cycling **RGB Prism Cycle**.
- **AIZEN Audio Lab**:
  - **6-Band Parametric/Graphic Equalizer** (`60Hz` – `8kHz`, ±12 dB) with 6 presets (*Flat*, *Sub-Bass Boost*, *Electronic / Club*, *Vocal Clarity*, *Late Night Warm*, *Hologram 3D*)
  - **Playback Speed Control** (`0.75x` – `1.5x`)
  - **Sleep Timer** (`15m`, `30m`, `60m`, or *End of Track*)
- **Live Synced Karaoke Lyrics**: Auto-scrolling `.LRC` lyrics with click-to-seek and a built-in `.LRC` editor.
- **Downloads Dashboard**: IndexedDB offline vault with storage tracking, one-click Download All, local audio import (MP3/WAV/FLAC/OGG/M4A), and direct ad-free audio stream URL support.
- **Wrap of the Month & Wrap of the Year**: Persistent listening analytics automatically unlocked on the **1st of every month** and **every New Year's Day**, complete with top tracks, top artist, peak vibe hour, and Sonic RGB Aura.

## Run Locally

```bash
npm install
npm run dev
```
