import React, { useEffect, useState } from 'react';
import { Brain, Download, FileText, Network, Pin, RotateCw, Sparkles, Clock } from 'lucide-react';
import { Track, VibeTheme } from '../types';
import { formatTime } from '../utils/lrcParser';

interface IntelligenceData {
  tldr: string;
  keyTakeaways: Array<{ point: string; timestamp: number }>;
  timestampedChapters: Array<{ title: string; timestamp: number }>;
  quotes: string[];
  actionItems: string[];
  bookAndResourceMentions: string[];
  mindmap: {
    nodes: Array<{ id: string; label: string }>;
    edges: Array<{ from: string; to: string }>;
  };
  flashcards: Array<{ front: string; back: string }>;
  applyThisWeek: string[];
}

interface NoteItem {
  id: string;
  timestamp: number;
  text: string;
}

interface PodcastIntelligencePanelProps {
  track: Track;
  currentTime: number;
  theme: VibeTheme;
  onSeek: (sec: number) => void;
}

const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';

export const PodcastIntelligencePanel: React.FC<PodcastIntelligencePanelProps> = ({
  track,
  currentTime,
  theme,
  onSeek,
}) => {
  const [subTab, setSubTab] = useState<'summary' | 'keypoints' | 'mindmap' | 'cards' | 'notes'>('summary');
  const [intel, setIntel] = useState<IntelligenceData | null>(null);
  const [loading, setLoading] = useState(false);
  const [cardIdx, setCardIdx] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [notes, setNotes] = useState<NoteItem[]>([]);
  const [noteDraft, setNoteDraft] = useState('');
  const [noteSearch, setNoteSearch] = useState('');

  const generateIntelligence = async () => {
    setLoading(true);
    try {
      const resp = await fetch(`${API_BASE}/api/podcasts/intelligence`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          episode_id: track.id,
          title: track.title,
          description: `${track.album} by ${track.artist}`,
        }),
      });
      if (resp.ok) {
        setIntel(await resp.json());
        setLoading(false);
        return;
      }
    } catch {
      // Offline / backend not running fallback
    }

    setIntel({
      tldr: `AI Breakdown of "${track.title}" by ${track.artist}: structured chapters, actionable takeaways, mind map, and spaced-repetition flashcards.`,
      keyTakeaways: [
        { point: 'Core mental model & opening thesis', timestamp: 0 },
        { point: 'Deep-dive practical framework & evidence', timestamp: Math.round(track.duration * 0.3) },
        { point: '10-minute daily execution habit', timestamp: Math.round(track.duration * 0.65) },
      ],
      timestampedChapters: [
        { title: 'Introduction', timestamp: 0 },
        { title: 'Key Framework', timestamp: Math.round(track.duration * 0.3) },
        { title: 'Actionable Wrap-Up', timestamp: Math.round(track.duration * 0.7) },
      ],
      quotes: ['Consistency compounds faster than intensity when paired with daily review.'],
      actionItems: [
        'Pin your favorite moment using the (N) hotkey.',
        'Review these flashcards tomorrow in the Growth Hub.',
      ],
      bookAndResourceMentions: ['AIZEN Growth Hub', track.album],
      mindmap: {
        nodes: [
          { id: 'root', label: track.title.slice(0, 22) },
          { id: 'n1', label: 'Core Thesis' },
          { id: 'n2', label: 'Frameworks' },
          { id: 'n3', label: 'Weekly Action' },
        ],
        edges: [
          { from: 'root', to: 'n1' },
          { from: 'root', to: 'n2' },
          { from: 'root', to: 'n3' },
        ],
      },
      flashcards: [
        {
          front: `What is the core idea in "${track.title}"?`,
          back: 'Apply one focused 10-minute daily habit and track your streak.',
        },
        {
          front: 'How do you retain insights from podcasts?',
          back: 'Pin timestamped notes and review spaced-repetition flashcards.',
        },
      ],
      applyThisWeek: [
        'Listen actively and pin 2 timestamps',
        'Test the main habit for 10 mins/day',
      ],
    });
    setLoading(false);
  };

  // Pin moment hotkey (N)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      if (e.key.toLowerCase() === 'n') {
        e.preventDefault();
        setNotes((prev) => [
          { id: `${Date.now()}`, timestamp: currentTime, text: `Pinned moment at ${formatTime(currentTime)}` },
          ...prev,
        ]);
        setSubTab('notes');
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [currentTime]);

  const exportMarkdown = () => {
    const md = [
      `# ${track.title} — ${track.artist}`,
      intel ? `\n## TL;DR\n${intel.tldr}` : '',
      `\n## Pinned Notes\n${notes.map((n) => `- **[${formatTime(n.timestamp)}]** ${n.text}`).join('\n')}`,
    ].join('\n');
    const blob = new Blob([md], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${track.title.replace(/[^a-z0-9]/gi, '_')}_notes.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredNotes = notes.filter((n) =>
    n.text.toLowerCase().includes(noteSearch.toLowerCase())
  );

  return (
    <div className="glass-panel rounded-2xl p-4 flex flex-col h-full min-h-[380px] space-y-3">
      <div className="flex items-center justify-between border-b border-white/10 pb-2">
        <div className="flex items-center gap-2">
          <Brain className="w-4 h-4" style={{ color: theme.secondary }} />
          <h3 className="text-xs font-bold uppercase tracking-wider text-white/90">
            AI Podcast Intelligence
          </h3>
        </div>
        <button
          onClick={() => void generateIntelligence()}
          disabled={loading}
          className="flex items-center gap-1 text-xs px-2.5 py-1 rounded-lg text-black font-bold cursor-pointer disabled:opacity-50"
          style={{ backgroundColor: theme.primary }}
        >
          <Sparkles className="w-3 h-3" />
          {loading ? 'Analyzing...' : intel ? 'Refresh AI' : 'Analyze Episode'}
        </button>
      </div>

      {/* Sub-tabs */}
      <div className="flex items-center gap-1 overflow-x-auto pb-1">
        {(
          [
            { id: 'summary', label: 'Summary' },
            { id: 'keypoints', label: 'Key Points' },
            { id: 'mindmap', label: 'Mind Map' },
            { id: 'cards', label: 'Flashcards' },
            { id: 'notes', label: `Notes (${notes.length})` },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            onClick={() => setSubTab(t.id)}
            className={`px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap cursor-pointer ${
              subTab === t.id ? 'bg-white/15 text-white' : 'text-white/55 hover:text-white'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="flex-1 overflow-y-auto pr-1 space-y-3 text-xs">
        {!intel && subTab !== 'notes' ? (
          <div className="py-10 text-center text-white/60 space-y-2">
            <p>Click <strong>Analyze Episode</strong> to generate transcript summary, clickable chapters, mind map & flashcards.</p>
            <p className="text-[11px] text-white/40">Tip: Press <kbd className="px-1.5 py-0.5 bg-white/10 rounded">N</kbd> anytime to pin a timestamped note.</p>
          </div>
        ) : null}

        {intel && subTab === 'summary' && (
          <div className="space-y-3">
            <div className="p-3 rounded-xl bg-white/5 border border-white/10">
              <p className="text-[10px] uppercase tracking-wider text-cyan-300 mb-1">TL;DR</p>
              <p className="text-white/90 leading-relaxed">{intel.tldr}</p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-white/50 mb-1.5">Apply This Week</p>
              <ul className="space-y-1.5">
                {intel.applyThisWeek.map((item, i) => (
                  <li key={i} className="p-2 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-200">
                    • {item}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {intel && subTab === 'keypoints' && (
          <div className="space-y-2">
            {intel.keyTakeaways.map((kp, i) => (
              <button
                key={i}
                onClick={() => onSeek(kp.timestamp)}
                className="w-full text-left p-2.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 flex items-start gap-2.5 cursor-pointer"
              >
                <span className="px-1.5 py-0.5 rounded bg-cyan-500/20 text-cyan-300 font-mono text-[10px] shrink-0">
                  {formatTime(kp.timestamp)}
                </span>
                <span className="text-white/90">{kp.point}</span>
              </button>
            ))}
          </div>
        )}

        {intel && subTab === 'mindmap' && (
          <div className="p-3 rounded-xl bg-black/40 border border-white/10 flex flex-col items-center">
            <div className="flex items-center gap-1.5 text-[11px] text-white/60 mb-2">
              <Network className="w-3.5 h-3.5" style={{ color: theme.primary }} />
              Interactive Concept Graph
            </div>
            <svg viewBox="0 0 320 200" className="w-full h-44">
              {intel.mindmap.nodes.slice(1).map((node, idx) => {
                const angle = (idx / Math.max(1, intel.mindmap.nodes.length - 1)) * Math.PI * 2;
                const nx = 160 + Math.cos(angle) * 100;
                const ny = 100 + Math.sin(angle) * 65;
                return (
                  <g key={node.id}>
                    <line x1={160} y1={100} x2={nx} y2={ny} stroke={theme.primary} strokeOpacity={0.45} strokeWidth={2} />
                    <rect x={nx - 46} y={ny - 14} width={92} height={28} rx={8} fill="#111324" stroke={theme.secondary} />
                    <text x={nx} y={ny + 4} textAnchor="middle" fill="#fff" fontSize="9" fontWeight="bold">
                      {node.label.slice(0, 14)}
                    </text>
                  </g>
                );
              })}
              <rect x={105} y={84} width={110} height={32} rx={10} fill={theme.primary} />
              <text x={160} y={104} textAnchor="middle" fill="#000" fontSize="10" fontWeight="bold">
                {intel.mindmap.nodes[0]?.label.slice(0, 16) || 'Episode'}
              </text>
            </svg>
          </div>
        )}

        {intel && subTab === 'cards' && intel.flashcards.length > 0 && (
          <div className="space-y-3">
            <button
              onClick={() => setFlipped((f) => !f)}
              className="w-full min-h-[130px] p-5 rounded-2xl bg-white/5 border border-white/15 flex flex-col items-center justify-center text-center cursor-pointer hover:bg-white/10 transition"
            >
              <span className="text-[10px] uppercase tracking-widest text-cyan-300 mb-2">
                {flipped ? 'Answer' : 'Question'} (Click to Flip)
              </span>
              <p className="text-sm font-semibold text-white">
                {flipped
                  ? intel.flashcards[cardIdx % intel.flashcards.length].back
                  : intel.flashcards[cardIdx % intel.flashcards.length].front}
              </p>
            </button>
            <div className="flex justify-between items-center">
              <span className="text-white/50">
                Card {(cardIdx % intel.flashcards.length) + 1} / {intel.flashcards.length}
              </span>
              <button
                onClick={() => {
                  setFlipped(false);
                  setCardIdx((i) => i + 1);
                }}
                className="flex items-center gap-1 px-3 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <RotateCw className="w-3 h-3" /> Next Card
              </button>
            </div>
          </div>
        )}

        {subTab === 'notes' && (
          <div className="space-y-2.5">
            <div className="flex gap-1.5">
              <input
                type="text"
                value={noteDraft}
                onChange={(e) => setNoteDraft(e.target.value)}
                placeholder={`Add note at ${formatTime(currentTime)}...`}
                className="flex-1 bg-black/40 border border-white/15 rounded-lg px-2.5 py-1.5 text-xs text-white focus:outline-none"
              />
              <button
                onClick={() => {
                  if (!noteDraft.trim()) return;
                  setNotes((prev) => [
                    { id: `${Date.now()}`, timestamp: currentTime, text: noteDraft.trim() },
                    ...prev,
                  ]);
                  setNoteDraft('');
                }}
                className="px-2.5 py-1.5 rounded-lg text-black font-bold cursor-pointer flex items-center gap-1"
                style={{ backgroundColor: theme.primary }}
              >
                <Pin className="w-3 h-3" /> Pin
              </button>
            </div>

            <div className="flex items-center justify-between gap-2">
              <input
                type="text"
                value={noteSearch}
                onChange={(e) => setNoteSearch(e.target.value)}
                placeholder="Search notes..."
                className="flex-1 bg-white/5 border border-white/10 rounded-lg px-2.5 py-1 text-[11px] text-white"
              />
              <button
                onClick={exportMarkdown}
                className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-[11px] text-white cursor-pointer"
              >
                <Download className="w-3 h-3" /> Export .MD
              </button>
            </div>

            <div className="space-y-1.5">
              {filteredNotes.length === 0 ? (
                <p className="text-white/45 text-center py-4 flex items-center justify-center gap-1">
                  <FileText className="w-3.5 h-3.5" /> Press N while listening to pin a moment.
                </p>
              ) : (
                filteredNotes.map((n) => (
                  <div
                    key={n.id}
                    onClick={() => onSeek(n.timestamp)}
                    className="p-2 rounded-lg bg-white/5 hover:bg-white/10 border border-white/10 flex items-start gap-2 cursor-pointer"
                  >
                    <span className="flex items-center gap-0.5 text-[10px] font-mono text-cyan-300 shrink-0">
                      <Clock className="w-2.5 h-2.5" /> {formatTime(n.timestamp)}
                    </span>
                    <span className="text-white/90">{n.text}</span>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
