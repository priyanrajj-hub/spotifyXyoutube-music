import re
import sqlite3
import time
import unicodedata
from typing import Any, Dict, List, Optional, Tuple
from .canonical_catalog import CANONICAL_ENTRIES

STOP_WORDS = {
    "song", "songs", "mp3", "full", "video", "audio", "lyrics", "lyric",
    "official", "hd", "4k", "download", "free", "ft", "feat", "featuring",
    "that", "the", "from", "with", "goes", "about", "by", "in", "a", "an", "of",
}

PENALTY_KEYWORDS = {"karaoke", "nightcore", "sped up", "type beat", "8d audio", "slowed"}


def normalize_text(text: str) -> str:
    nfkd = unicodedata.normalize("NFKD", text or "")
    ascii_ish = "".join(ch for ch in nfkd if not unicodedata.combining(ch))
    lowered = ascii_ish.lower()
    cleaned = re.sub(r"[^\w\s\u0900-\u0d7f\uac00-\ud7af\u3040-\u30ff\u4e00-\u9fff\u0600-\u06ff]", " ", lowered)
    tokens = [t for t in cleaned.split() if t and t not in STOP_WORDS]
    return " ".join(tokens)


def phonetic_key(word: str) -> str:
    """Lightweight Double-Metaphone-inspired phonetic normalizer for Indian & English transliterations."""
    w = re.sub(r"[^a-z]", "", word.lower())
    if not w:
        return ""
    # Collapse doubled letters (kaavaalaa -> kavala, anirudh -> anirud)
    w = re.sub(r"(.)\1+", r"\1", w)
    w = w.replace("ph", "f").replace("gh", "g").replace("kh", "k").replace("th", "t").replace("dh", "d")
    w = w.replace("zh", "l").replace("aa", "a").replace("ee", "i").replace("oo", "u")
    w = re.sub(r"[aeiou]+", "a", w)
    return w


def levenshtein(a: str, b: str) -> int:
    if a == b:
        return 0
    if not a:
        return len(b)
    if not b:
        return len(a)
    if abs(len(a) - len(b)) > 5:
        return abs(len(a) - len(b))
    prev = list(range(len(b) + 1))
    for i, ca in enumerate(a, 1):
        curr = [i]
        for j, cb in enumerate(b, 1):
            cost = 0 if ca == cb else 1
            curr.append(min(curr[-1] + 1, prev[j] + 1, prev[j - 1] + cost))
        prev = curr
    return prev[-1]


def detect_script(text: str) -> str:
    for ch in text:
        code = ord(ch)
        if 0x0B80 <= code <= 0x0BFF:
            return "Tamil"
        if 0x0900 <= code <= 0x097F:
            return "Hindi"
        if 0x0C00 <= code <= 0x0C7F:
            return "Telugu"
        if 0x0D00 <= code <= 0x0D7F:
            return "Malayalam"
        if 0xAC00 <= code <= 0xD7AF:
            return "Korean"
        if 0x3040 <= code <= 0x30FF:
            return "Japanese"
        if 0x4E00 <= code <= 0x9FFF:
            return "Chinese"
        if 0x0600 <= code <= 0x06FF:
            return "Arabic"
    return "Latin"


def classify_intent(raw_query: str) -> Dict[str, Any]:
    q = raw_query.lower()
    intent = "song"
    if "podcast" in q or "episode" in q:
        intent = "podcast"
    elif "goes" in q or "lyric" in q or len(q.split()) >= 6:
        intent = "lyric"
    elif any(w in q for w in ("sad", "gym", "workout", "upbeat", "chill", "vibe", "party", "movie with")):
        intent = "vibe"
    return {
        "intent": intent,
        "script": detect_script(raw_query),
        "normalized": normalize_text(raw_query),
    }


class OneShotSearchEngine:
    def __init__(self) -> None:
        self.entries = list(CANONICAL_ENTRIES)
        self.user_aliases: Dict[str, str] = {}
        self.history_boosts: Dict[str, float] = {}
        self._fts_conn = sqlite3.connect(":memory:", check_same_thread=False)
        self._init_fts()

    def _init_fts(self) -> None:
        cur = self._fts_conn.cursor()
        cur.execute("CREATE VIRTUAL TABLE IF NOT EXISTS fts_catalog USING fts5(id, text)")
        for e in self.entries:
            blob = " ".join([
                e["title"], e["artist"], e["album"], e["language"], e["movie"],
                " ".join(e["moods"]), " ".join(e["aliases"]), e["lyrics"],
            ])
            cur.execute("INSERT INTO fts_catalog(id, text) VALUES (?, ?)", (e["id"], blob))
        self._fts_conn.commit()

    def add_alias(self, query_text: str, entry_id: str) -> None:
        self.user_aliases[normalize_text(query_text)] = entry_id

    def record_pick(self, entry_id: str) -> None:
        self.history_boosts[entry_id] = min(0.25, self.history_boosts.get(entry_id, 0.0) + 0.05)

    def _score_entry(self, raw_query: str, norm_q: str, q_tokens: List[str], entry: Dict[str, Any], fts_hits: set[str]) -> float:
        title_norm = normalize_text(entry["title"])
        artist_norm = normalize_text(entry["artist"])
        aliases_norm = [normalize_text(a) for a in entry["aliases"]]
        lyrics_norm = normalize_text(entry["lyrics"])
        movie_norm = normalize_text(entry["movie"])
        moods_norm = {normalize_text(m) for m in entry["moods"]}

        # Exact user-taught alias
        if norm_q and self.user_aliases.get(norm_q) == entry["id"]:
            return 2.5

        score = 0.0

        # 1. Exact or prefix match on title / alias
        if norm_q and (norm_q == title_norm or norm_q in aliases_norm):
            score += 1.35
        elif norm_q and (title_norm.startswith(norm_q) or any(a.startswith(norm_q) for a in aliases_norm)):
            score += 1.05
        elif norm_q and (norm_q in title_norm or any(norm_q in a for a in aliases_norm)):
            score += 0.85

        # 2. Raw native-script substring match (Tamil, Hindi, Telugu, Malayalam, Kanji, Hangul, Arabic)
        raw_low = raw_query.strip().lower()
        if raw_low and any(raw_low in str(a).lower() for a in entry["aliases"] + [entry["title"]]):
            score += 1.25

        # 3. Token & phonetic / Levenshtein fuzzy match across fields
        field_words = (
            title_norm.split()
            + artist_norm.split()
            + movie_norm.split()
            + " ".join(aliases_norm).split()
            + list(moods_norm)
            + lyrics_norm.split()
        )
        field_phonetics = {phonetic_key(w): w for w in field_words if len(w) >= 2}

        matched_tokens = 0
        for qt in q_tokens:
            if qt in title_norm.split():
                matched_tokens += 1
                score += 0.34
            elif qt in artist_norm.split():
                matched_tokens += 1
                score += 0.24
            elif qt in moods_norm or qt in movie_norm.split():
                matched_tokens += 1
                score += 0.26
            elif qt in lyrics_norm.split():
                matched_tokens += 1
                score += 0.22
            else:
                q_phon = phonetic_key(qt)
                if q_phon and q_phon in field_phonetics:
                    matched_tokens += 1
                    score += 0.25
                else:
                    # Typo tolerance via Levenshtein
                    best_dist = min((levenshtein(qt, fw) for fw in field_words if abs(len(qt) - len(fw)) <= 2), default=99)
                    if (len(qt) >= 4 and best_dist <= 2) or (len(qt) >= 3 and best_dist <= 1):
                        matched_tokens += 1
                        score += 0.22

        if q_tokens:
            coverage_ratio = matched_tokens / len(q_tokens)
            score += coverage_ratio * 0.45

        # 4. FTS5 lyric/metadata boost
        if entry["id"] in fts_hits:
            score += 0.15

        # 5. Popularity prior & Playability tier boost (Full > Official > Preview)
        score += entry["popularity"] * 0.12
        tier_boost = 0.06 if entry["coverage"] == "Full" else 0.03 if entry["coverage"] == "Official player" else 0.01
        score += tier_boost

        # 6. Personal history boost
        score += self.history_boosts.get(entry["id"], 0.0)

        # 7. Penalty for covers/karaoke/nightcore unless explicitly requested
        for pk in PENALTY_KEYWORDS:
            if pk in title_norm and pk not in raw_low:
                score -= 0.4

        return round(score, 4)

    def search(self, raw_query: str, limit: int = 10) -> Dict[str, Any]:
        t0 = time.perf_counter()
        meta = classify_intent(raw_query)
        norm_q = meta["normalized"]
        q_tokens = norm_q.split()

        fts_hits: set[str] = set()
        if q_tokens:
            try:
                fts_q = " OR ".join(f'"{t}"' for t in q_tokens[:6])
                rows = self._fts_conn.execute(
                    "SELECT id FROM fts_catalog WHERE fts_catalog MATCH ?", (fts_q,)
                ).fetchall()
                fts_hits = {r[0] for r in rows}
            except Exception:
                pass

        scored: List[Tuple[float, Dict[str, Any]]] = []
        for entry in self.entries:
            s = self._score_entry(raw_query, norm_q, q_tokens, entry, fts_hits)
            if s > 0.15:
                scored.append((s, entry))

        scored.sort(key=lambda x: x[0], reverse=True)
        top = scored[:limit]
        latency_ms = round((time.perf_counter() - t0) * 1000, 2)

        margin = 0.0
        if len(top) >= 2:
            margin = round(top[0][0] - top[1][0], 3)
        elif len(top) == 1:
            margin = 1.0

        return {
            "query": raw_query,
            "intent": meta["intent"],
            "script": meta["script"],
            "latencyMs": latency_ms,
            "bestMatch": {**top[0][1], "score": top[0][0]} if top and margin >= 0.18 else None,
            "needsDisambiguation": bool(top and margin < 0.18),
            "results": [{**item, "score": sc} for sc, item in top],
        }


search_engine = OneShotSearchEngine()
