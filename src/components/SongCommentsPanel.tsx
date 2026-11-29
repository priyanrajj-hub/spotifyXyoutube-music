import React, { useEffect, useState } from 'react';
import { MessageCircle, ThumbsUp, Flag, Send } from 'lucide-react';
import { VibeTheme } from '../types';

interface CommentItem {
  id: string;
  author: string;
  text: string;
  likes: number;
  liked?: boolean;
  reported?: boolean;
  createdAt: number;
}

interface SongCommentsPanelProps {
  trackId: string;
  trackTitle: string;
  theme: VibeTheme;
}

const PROFANITY = ['fuck', 'shit', 'bitch', 'asshole', 'bastard', 'slur'];

export const SongCommentsPanel: React.FC<SongCommentsPanelProps> = ({
  trackId,
  trackTitle,
  theme,
}) => {
  const storageKey = `aizen_comments_${trackId}`;
  const [comments, setComments] = useState<CommentItem[]>([]);
  const [draft, setDraft] = useState('');
  const [lastPostAt, setLastPostAt] = useState(0);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(storageKey);
      setComments(raw ? JSON.parse(raw) : []);
    } catch {
      setComments([]);
    }
  }, [storageKey]);

  const persist = (next: CommentItem[]) => {
    setComments(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // Ignore
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const txt = draft.trim();
    if (!txt) return;
    if (Date.now() - lastPostAt < 3000) {
      setNotice('Please wait 3 seconds before posting again.');
      return;
    }
    if (PROFANITY.some((w) => txt.toLowerCase().includes(w))) {
      setNotice('Comment blocked by local moderation filter.');
      return;
    }
    const item: CommentItem = {
      id: `${Date.now()}`,
      author: 'You (Local)',
      text: txt,
      likes: 0,
      createdAt: Date.now(),
    };
    persist([item, ...comments]);
    setDraft('');
    setLastPostAt(Date.now());
    setNotice(null);
  };

  const sorted = [...comments].filter((c) => !c.reported).sort((a, b) => b.likes - a.likes);

  return (
    <div className="glass-panel rounded-2xl p-4 flex flex-col h-full min-h-[340px] space-y-3">
      <div className="flex items-center justify-between border-b border-white/10 pb-2">
        <div className="flex items-center gap-2">
          <MessageCircle className="w-4 h-4" style={{ color: theme.primary }} />
          <h3 className="text-xs font-bold uppercase tracking-wider text-white/90">
            Top Comments • {trackTitle.slice(0, 24)}
          </h3>
        </div>
        <span className="text-[11px] text-white/50">{sorted.length} local</span>
      </div>

      <form onSubmit={handleSubmit} className="flex gap-2">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Share a vibe or memory about this track..."
          className="flex-1 bg-black/40 border border-white/15 rounded-xl px-3 py-1.5 text-xs text-white focus:outline-none focus:border-cyan-400"
        />
        <button
          type="submit"
          className="px-3 py-1.5 rounded-xl text-xs font-bold text-black cursor-pointer flex items-center gap-1"
          style={{ backgroundColor: theme.primary }}
        >
          <Send className="w-3 h-3" /> Post
        </button>
      </form>

      {notice && <p className="text-[11px] text-amber-300">{notice}</p>}

      <div className="flex-1 overflow-y-auto space-y-2 pr-1 text-xs">
        {sorted.length === 0 ? (
          <p className="text-white/45 text-center py-8">
            No comments yet. Be the first to leave a local note on this track.
          </p>
        ) : (
          sorted.map((c) => (
            <div key={c.id} className="p-2.5 rounded-xl bg-white/5 border border-white/10 space-y-1.5">
              <div className="flex items-center justify-between text-[11px] text-white/55">
                <span className="font-semibold text-white/80">{c.author}</span>
                <span>{new Date(c.createdAt).toLocaleTimeString()}</span>
              </div>
              <p className="text-white/90 leading-relaxed">{c.text}</p>
              <div className="flex items-center gap-3 pt-1">
                <button
                  onClick={() => {
                    persist(
                      comments.map((x) =>
                        x.id === c.id
                          ? { ...x, liked: !x.liked, likes: x.liked ? x.likes - 1 : x.likes + 1 }
                          : x
                      )
                    );
                  }}
                  className={`flex items-center gap-1 text-[11px] cursor-pointer ${
                    c.liked ? 'text-cyan-300 font-bold' : 'text-white/50 hover:text-white'
                  }`}
                >
                  <ThumbsUp className="w-3 h-3" /> {c.likes}
                </button>
                <button
                  onClick={() => persist(comments.map((x) => (x.id === c.id ? { ...x, reported: true } : x)))}
                  className="flex items-center gap-1 text-[11px] text-white/40 hover:text-rose-300 cursor-pointer"
                  title="Hide / Report comment"
                >
                  <Flag className="w-3 h-3" /> Report
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
