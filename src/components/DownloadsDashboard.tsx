import React, { useRef, useState } from 'react';
import {
  Download,
  HardDrive,
  CheckCircle2,
  Trash2,
  Upload,
  Link as LinkIcon,
  Play,
  Zap,
  FolderOpen,
  FileText,
  Save,
} from 'lucide-react';
import { getAudioBlob } from '../utils/indexedDb';
import { generateSynthWavBlob } from '../audio/synthGenerator';
import { Track, VibeTheme } from '../types';

interface DownloadsDashboardProps {
  tracks: Track[];
  currentTrackId: string;
  theme: VibeTheme;
  onPlayTrack: (track: Track) => void;
  onToggleDownload: (track: Track) => Promise<void>;
  onDownloadAll: () => Promise<void>;
  onImportFiles: (files: FileList) => Promise<void>;
  onAddStreamUrl: (url: string, title: string, artist: string) => Promise<void>;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const DownloadsDashboard: React.FC<DownloadsDashboardProps> = ({
  tracks,
  currentTrackId,
  theme,
  onPlayTrack,
  onToggleDownload,
  onDownloadAll,
  onImportFiles,
  onAddStreamUrl,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const folderInputRef = useRef<HTMLInputElement | null>(null);
  const [streamUrl, setStreamUrl] = useState('');
  const [streamTitle, setStreamTitle] = useState('');
  const [streamArtist, setStreamArtist] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);
  const [downloadingAll, setDownloadingAll] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const downloadedTracks = tracks.filter((t) => t.downloaded);
  const totalBytes = downloadedTracks.reduce((acc, t) => acc + (t.sizeBytes || 0), 0);

  const handleUrlSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!streamUrl.trim()) return;
    await onAddStreamUrl(
      streamUrl.trim(),
      streamTitle.trim() || 'Custom Ad-Free Stream',
      streamArtist.trim() || 'External Source'
    );
    setStreamUrl('');
    setStreamTitle('');
    setStreamArtist('');
  };

  const handleSaveToPc = async (track: Track) => {
    try {
      let blob = await getAudioBlob(track.id);
      if (!blob && track.sourceType === 'synth' && track.synthPreset) {
        blob = generateSynthWavBlob(track.synthPreset, track.duration);
      } else if (!blob && track.audioUrl) {
        const res = await fetch(track.audioUrl);
        blob = await res.blob();
      }
      if (!blob) {
        setStatusMsg(`Cannot export "${track.title}" directly (external host restriction).`);
        return;
      }
      const ext = blob.type.includes('mpeg') ? 'mp3' : blob.type.includes('ogg') ? 'ogg' : 'wav';
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${track.title.replace(/[^a-z0-9-_ ]/gi, '')}.${ext}`;
      a.click();
      URL.revokeObjectURL(url);
      setStatusMsg(`Downloaded "${track.title}.${ext}" to your PC.`);
    } catch {
      setStatusMsg(`Download blocked by external CORS host for "${track.title}".`);
    }
  };

  return (
    <div className="space-y-6">
      {statusMsg && (
        <div className="px-4 py-2.5 rounded-xl bg-cyan-500/15 border border-cyan-400/30 text-xs text-cyan-200 flex items-center justify-between">
          <span>{statusMsg}</span>
          <button onClick={() => setStatusMsg(null)} className="text-white/60 hover:text-white cursor-pointer">✕</button>
        </div>
      )}

      {/* Top Stats Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="glass-panel rounded-2xl p-5 flex items-center gap-4">
          <div
            className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: `linear-gradient(135deg, ${theme.primary}33, ${theme.secondary}33)` }}
          >
            <HardDrive className="w-6 h-6" style={{ color: theme.primary }} />
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-white/50">Offline Vault</p>
            <p className="text-2xl font-bold text-white">{downloadedTracks.length} Tracks</p>
            <p className="text-xs text-emerald-400">Zero-delay local IndexedDB cache</p>
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-5 flex items-center gap-4">
          <div
            className="w-12 h-12 rounded-xl flex items-center justify-center shrink-0"
            style={{ background: `linear-gradient(135deg, ${theme.secondary}33, ${theme.accent}33)` }}
          >
            <Zap className="w-6 h-6" style={{ color: theme.secondary }} />
          </div>
          <div>
            <p className="text-xs uppercase tracking-wider text-white/50">Cached Storage</p>
            <p className="text-2xl font-bold text-white">{formatBytes(totalBytes)}</p>
            <p className="text-xs text-white/60">100% Ad-Free • Instant Play</p>
          </div>
        </div>

        <div className="glass-panel rounded-2xl p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <span className="text-xs uppercase tracking-wider text-white/50">Import & Cache</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              onClick={async () => {
                setDownloadingAll(true);
                await onDownloadAll();
                setDownloadingAll(false);
              }}
              disabled={downloadingAll}
              className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold bg-white/10 hover:bg-white/20 text-white transition cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5 shrink-0" />
              {downloadingAll ? 'Caching...' : 'Cache All'}
            </button>
            <button
              onClick={() => fileInputRef.current?.click()}
              className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-black transition cursor-pointer whitespace-nowrap"
              style={{ backgroundColor: theme.primary }}
            >
              <Upload className="w-3.5 h-3.5 shrink-0" />
              Files (MP3/FLAC)
            </button>
            <button
              onClick={() => folderInputRef.current?.click()}
              className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold bg-white/5 hover:bg-white/15 border border-white/10 text-white transition cursor-pointer whitespace-nowrap"
            >
              <FolderOpen className="w-3.5 h-3.5 shrink-0" style={{ color: theme.secondary }} />
              Import Entire Music Folder
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="audio/*,.lrc"
              multiple
              className="hidden"
              onChange={(e) => {
                if (e.target.files && e.target.files.length > 0) {
                  void onImportFiles(e.target.files);
                  e.target.value = '';
                }
              }}
            />
            <input
              ref={folderInputRef}
              type="file"
              accept="audio/*"
              multiple
              webkitdirectory=""
              className="hidden"
              onChange={(e) => {
                if (e.target.files && e.target.files.length > 0) {
                  void onImportFiles(e.target.files);
                  e.target.value = '';
                }
              }}
            />
          </div>
        </div>
      </div>

      {/* Add Direct Stream URL */}
      <form onSubmit={handleUrlSubmit} className="glass-panel rounded-2xl p-4 flex flex-col md:flex-row gap-3 items-stretch md:items-center">
        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-white/70 shrink-0">
          <LinkIcon className="w-4 h-4" style={{ color: theme.primary }} />
          Add Audio URL
        </div>
        <input
          type="url"
          value={streamUrl}
          onChange={(e) => setStreamUrl(e.target.value)}
          placeholder="https://example.com/track.mp3"
          className="flex-1 bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400"
        />
        <input
          type="text"
          value={streamTitle}
          onChange={(e) => setStreamTitle(e.target.value)}
          placeholder="Track Title"
          className="w-full md:w-40 bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400"
        />
        <input
          type="text"
          value={streamArtist}
          onChange={(e) => setStreamArtist(e.target.value)}
          placeholder="Artist"
          className="w-full md:w-36 bg-black/40 border border-white/10 rounded-xl px-3 py-2 text-xs text-white focus:outline-none focus:border-cyan-400"
        />
        <button
          type="submit"
          className="px-4 py-2 rounded-xl text-xs font-bold text-black cursor-pointer transition hover:opacity-90"
          style={{ backgroundColor: theme.secondary }}
        >
          Add Track
        </button>
      </form>

      {/* Downloads Table */}
      <div className="glass-panel rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between">
          <h3 className="text-sm font-bold uppercase tracking-wider text-white/90 flex items-center gap-2">
            <FileText className="w-4 h-4 text-cyan-300" />
            Downloads & Offline Cache Manager
          </h3>
          <span className="text-xs text-white/50">
            {downloadedTracks.length} / {tracks.length} tracks cached offline
          </span>
        </div>

        <div className="divide-y divide-white/5">
          {tracks.map((track) => {
            const isCurrent = track.id === currentTrackId;
            const isBusy = busyId === track.id;
            return (
              <div
                key={track.id}
                className={`px-5 py-3 flex items-center justify-between gap-4 hover:bg-white/5 transition ${
                  isCurrent ? 'bg-white/10' : ''
                }`}
              >
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    onClick={() => onPlayTrack(track)}
                    className={`w-10 h-10 rounded-xl bg-gradient-to-br ${track.coverGradient} flex items-center justify-center text-lg shrink-0 cursor-pointer hover:scale-105 transition`}
                  >
                    {isCurrent ? <Play className="w-4 h-4 fill-white text-white" /> : track.coverEmoji}
                  </button>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-white truncate">{track.title}</p>
                    <p className="text-xs text-white/55 truncate">
                      {track.artist} • {track.genre} • {formatBytes(track.sizeBytes)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {track.downloaded ? (
                    <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                      <CheckCircle2 className="w-3 h-3" /> Offline Ready
                    </span>
                  ) : (
                    <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-white/5 text-white/50">
                      Not Cached
                    </span>
                  )}

                  <button
                    onClick={() => void handleSaveToPc(track)}
                    className="p-2 rounded-xl bg-white/5 hover:bg-white/15 text-white/80 hover:text-white transition cursor-pointer"
                    title="Download audio file to PC"
                  >
                    <Save className="w-4 h-4" />
                  </button>

                  <button
                    disabled={isBusy}
                    onClick={async () => {
                      setBusyId(track.id);
                      await onToggleDownload(track);
                      setBusyId(null);
                    }}
                    className={`p-2 rounded-xl transition cursor-pointer ${
                      track.downloaded
                        ? 'bg-rose-500/15 hover:bg-rose-500/30 text-rose-300'
                        : 'bg-cyan-500/15 hover:bg-cyan-500/30 text-cyan-300'
                    }`}
                    title={track.downloaded ? 'Remove from offline cache' : 'Cache for offline playback'}
                  >
                    {track.downloaded ? <Trash2 className="w-4 h-4" /> : <Download className="w-4 h-4" />}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
