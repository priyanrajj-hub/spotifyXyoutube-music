import React, { useState } from 'react';
import { Rocket, Flame, CheckCircle2, Search, BookOpen, Brain } from 'lucide-react';
import { searchPodcasts } from '../services/globalCatalog';
import { PodcastShow, VibeTheme } from '../types';

interface GrowthHubProps {
  theme: VibeTheme;
  onOpenPodcastSearch: (shows: PodcastShow[]) => void;
}

const CATEGORIES = [
  { id: 'habits', label: 'Habits', query: 'Atomic Habits James Clear' },
  { id: 'focus', label: 'Focus & Productivity', query: 'Deep Questions Cal Newport' },
  { id: 'mindset', label: 'Mindset', query: 'Mel Robbins Diary Of A CEO' },
  { id: 'fitness', label: 'Fitness & Sleep', query: 'Huberman Lab' },
  { id: 'money', label: 'Money & Wealth', query: 'Tim Ferriss' },
  { id: 'learning', label: 'Learning / Skills', query: 'TED Talks Daily' },
  { id: 'meditation', label: 'Meditation', query: 'Ten Percent Happier' },
];

const GOALS = [
  'Improve Deep Focus',
  'Build Unbreakable Habits',
  'Optimize Sleep & Energy',
  'Master Communication & Mindset',
];

export const GrowthHub: React.FC<GrowthHubProps> = ({ theme, onOpenPodcastSearch }) => {
  const [selectedGoal, setSelectedGoal] = useState(GOALS[0]);
  const [streak, setStreak] = useState(3);
  const [completedToday, setCompletedToday] = useState(false);
  const [loadingCat, setLoadingCat] = useState<string | null>(null);
  const [discoveredShows, setDiscoveredShows] = useState<PodcastShow[]>([]);
  const [ragQuestion, setRagQuestion] = useState('');
  const [ragAnswer, setRagAnswer] = useState<string | null>(null);
  const [ragLoading, setRagLoading] = useState(false);

  const handleAskRag = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ragQuestion.trim()) return;
    setRagLoading(true);
    try {
      const apiBase = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000';
      const resp = await fetch(`${apiBase}/api/rag/ask`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ question: ragQuestion.trim(), extra_docs: [] }),
      });
      if (resp.ok) {
        const data = await resp.json();
        setRagAnswer(data.answer);
      } else {
        setRagAnswer('Backend RAG service returned an error.');
      }
    } catch {
      setRagAnswer('Start the FastAPI backend (port 8000) to query your indexed transcripts, lyrics & notes.');
    } finally {
      setRagLoading(false);
    }
  };

  const handleCategoryClick = async (cat: (typeof CATEGORIES)[number]) => {
    setLoadingCat(cat.id);
    try {
      const shows = await searchPodcasts(cat.query);
      setDiscoveredShows(shows);
      onOpenPodcastSearch(shows);
    } finally {
      setLoadingCat(null);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header + Streak */}
      <div className="glass-panel rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Rocket className="w-4 h-4" style={{ color: theme.primary }} />
            <span className="text-xs font-bold uppercase tracking-wider text-cyan-300">
              Self-Improvement & Growth Hub
            </span>
          </div>
          <h2 className="text-2xl font-black text-white">4-Week Learning Paths & Daily Review</h2>
          <p className="text-xs text-white/55">
            Turn podcasts into daily 10-minute actions, flashcards & measurable streaks
          </p>
        </div>

        <div className="flex items-center gap-3 px-4 py-2.5 rounded-2xl bg-amber-500/10 border border-amber-500/25">
          <Flame className="w-6 h-6 text-amber-400" />
          <div>
            <p className="text-lg font-black text-white">{streak} Day Streak</p>
            <p className="text-[11px] text-amber-200/80">10-min daily growth</p>
          </div>
        </div>
      </div>

      {/* Grounded RAG Pipeline Q&A (Zero Hallucination) */}
      <form onSubmit={handleAskRag} className="glass-panel rounded-2xl p-5 space-y-3">
        <div className="flex items-center gap-2">
          <Brain className="w-4 h-4 text-cyan-300" />
          <h3 className="text-sm font-bold text-white">Ask AIZEN (Grounded RAG — Zero Hallucination)</h3>
        </div>
        <div className="flex gap-2">
          <input
            type="text"
            value={ragQuestion}
            onChange={(e) => setRagQuestion(e.target.value)}
            placeholder="Ask across your indexed lyrics, podcast transcripts & pinned notes (e.g. 'habits', 'Anirudh gym', 'rain')..."
            className="flex-1 bg-black/40 border border-white/15 rounded-xl px-3.5 py-2 text-xs text-white focus:outline-none focus:border-cyan-400"
          />
          <button
            type="submit"
            disabled={ragLoading}
            className="px-4 py-2 rounded-xl text-xs font-bold text-black cursor-pointer disabled:opacity-50"
            style={{ backgroundColor: theme.secondary }}
          >
            {ragLoading ? 'Searching...' : 'Ask RAG'}
          </button>
        </div>
        {ragAnswer && (
          <pre className="whitespace-pre-wrap text-xs text-emerald-200 bg-black/40 border border-emerald-500/25 rounded-xl p-3 font-sans">
            {ragAnswer}
          </pre>
        )}
      </form>

      {/* Curated Discovery Categories */}
      <div className="space-y-3">
        <h3 className="text-xs font-bold uppercase tracking-wider text-white/60 flex items-center gap-2">
          <Search className="w-3.5 h-3.5" style={{ color: theme.primary }} />
          Discover Top Shows by Topic (Live Podcast Index Search)
        </h3>
        <div className="flex flex-wrap gap-2">
          {CATEGORIES.map((cat) => (
            <button
              key={cat.id}
              onClick={() => void handleCategoryClick(cat)}
              disabled={loadingCat === cat.id}
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-white/5 hover:bg-white/15 border border-white/10 text-white transition cursor-pointer"
            >
              {loadingCat === cat.id ? 'Searching...' : cat.label}
            </button>
          ))}
        </div>

        {discoveredShows.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
            {discoveredShows.slice(0, 4).map((s) => (
              <div key={s.id} className="glass-panel rounded-xl p-3 flex items-center gap-3">
                {s.artworkUrl && (
                  <img src={s.artworkUrl} alt={s.title} className="w-11 h-11 rounded-lg object-cover shrink-0" />
                )}
                <div className="min-w-0">
                  <p className="text-xs font-bold text-white truncate">{s.title}</p>
                  <p className="text-[11px] text-white/55 truncate">{s.author}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 4-Week Learning Path Builder + Daily Review */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="glass-panel rounded-2xl p-5 space-y-4">
          <div className="flex items-center gap-2">
            <BookOpen className="w-4 h-4" style={{ color: theme.primary }} />
            <h3 className="text-sm font-bold text-white">4-Week Learning Path Builder</h3>
          </div>
          <select
            value={selectedGoal}
            onChange={(e) => setSelectedGoal(e.target.value)}
            className="w-full bg-black/40 border border-white/15 rounded-xl px-3 py-2 text-xs text-white"
          >
            {GOALS.map((g) => (
              <option key={g} value={g} className="bg-[#0b0c16]">
                Goal: {g}
              </option>
            ))}
          </select>

          <div className="space-y-2 text-xs">
            {[
              { week: 'Week 1', task: `Foundations of ${selectedGoal} (10m/day + 2 pinned notes)` },
              { week: 'Week 2', task: 'Habit stacking & friction removal from Huberman / Clear' },
              { week: 'Week 3', task: 'Deep-work sprints & spaced-repetition flashcard review' },
              { week: 'Week 4', task: 'Capstone weekly review & export notes to Obsidian' },
            ].map((w) => (
              <div key={w.week} className="p-3 rounded-xl bg-white/5 border border-white/10 flex gap-3">
                <span className="font-mono font-bold text-cyan-300 shrink-0">{w.week}</span>
                <span className="text-white/85">{w.task}</span>
              </div>
            ))}
          </div>
        </div>

        {/* Daily Review Screen */}
        <div className="glass-panel rounded-2xl p-5 flex flex-col justify-between gap-4">
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <Brain className="w-4 h-4" style={{ color: theme.secondary }} />
              <h3 className="text-sm font-bold text-white">Daily Review</h3>
            </div>
            <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-xs space-y-1">
              <p className="text-[10px] uppercase tracking-wider text-amber-300">Today's 10-Min Action</p>
              <p className="text-white/90">
                Listen to 10 minutes of your active Growth podcast and pin 1 timestamped insight with <kbd className="px-1 bg-white/10 rounded">N</kbd>.
              </p>
            </div>
            <div className="p-3 rounded-xl bg-white/5 border border-white/10 text-xs space-y-1">
              <p className="text-[10px] uppercase tracking-wider text-cyan-300">Flashcard Recall</p>
              <p className="text-white/85">
                2 flashcards due for spaced repetition in AI Podcast Intelligence.
              </p>
            </div>
          </div>

          <button
            onClick={() => {
              if (!completedToday) {
                setCompletedToday(true);
                setStreak((s) => s + 1);
              }
            }}
            className={`w-full py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-2 transition cursor-pointer ${
              completedToday ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'text-black'
            }`}
            style={!completedToday ? { backgroundColor: theme.primary } : undefined}
          >
            <CheckCircle2 className="w-4 h-4" />
            {completedToday ? 'Daily Review Completed!' : 'Complete Today’s 10-Min Review (+1 Streak)'}
          </button>
        </div>
      </div>
    </div>
  );
};
