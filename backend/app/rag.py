import json
import os
import re
from typing import Any, Dict, List
import httpx
from sqlmodel import select
from .models import CachedTranscript, UserNote, get_session
from .search.canonical_catalog import CANONICAL_ENTRIES


def _tokenize(text: str) -> set[str]:
    return {t for t in re.findall(r"[a-z0-9\u0900-\u0d7f]+", text.lower()) if len(t) >= 2}


async def answer_with_rag(question: str, extra_docs: List[Dict[str, str]] | None = None) -> Dict[str, Any]:
    """
    Zero-hallucination Retrieval-Augmented Generation pipeline over:
    1. Cached podcast transcripts in SQLite
    2. User's pinned notes in SQLite
    3. Canonical song/podcast metadata & lyrics
    4. Active frontend library tracks passed in extra_docs
    """
    q_tokens = _tokenize(question)
    candidates: List[Dict[str, Any]] = []

    with get_session() as session:
        for note in session.exec(select(UserNote)).all():
            text = f"{note.episode_title}: {note.content}"
            overlap = len(q_tokens & _tokenize(text))
            if overlap > 0:
                candidates.append({
                    "score": overlap * 2.0,
                    "sourceType": "note",
                    "title": note.episode_title,
                    "timestamp": note.timestamp_sec,
                    "snippet": note.content,
                })

        for tr in session.exec(select(CachedTranscript)).all():
            try:
                segs = json.loads(tr.transcript_json)
            except Exception:
                segs = []
            for seg in segs:
                txt = str(seg.get("text", ""))
                overlap = len(q_tokens & _tokenize(f"{tr.title} {txt}"))
                if overlap > 0:
                    candidates.append({
                        "score": overlap * 1.5,
                        "sourceType": "transcript",
                        "title": tr.title,
                        "timestamp": float(seg.get("start", 0)),
                        "snippet": txt,
                    })

    for e in CANONICAL_ENTRIES:
        blob = f"{e['title']} {e['artist']} {e['language']} {e['movie']} {' '.join(e['moods'])} {e['lyrics']}"
        overlap = len(q_tokens & _tokenize(blob))
        if overlap > 0:
            candidates.append({
                "score": overlap * 1.2,
                "sourceType": e["kind"],
                "title": f"{e['title']} — {e['artist']}",
                "timestamp": 0,
                "snippet": e["lyrics"] or f"{e['language']} • {', '.join(e['moods'])}",
            })

    for doc in extra_docs or []:
        title = doc.get("title", "Library Item")
        body = doc.get("text", "")
        overlap = len(q_tokens & _tokenize(f"{title} {body}"))
        if overlap > 0:
            candidates.append({
                "score": overlap * 1.4,
                "sourceType": "library",
                "title": title,
                "timestamp": 0,
                "snippet": body[:220],
            })

    candidates.sort(key=lambda x: x["score"], reverse=True)
    top_chunks = candidates[:5]

    if not top_chunks:
        return {
            "grounded": False,
            "answer": "No verified match found in your indexed library, lyrics, podcast transcripts, or notes.",
            "citations": [],
        }

    # Optional Claude synthesis strictly grounded in top_chunks
    api_key = os.getenv("ANTHROPIC_API_KEY", "").strip()
    if api_key:
        context = "\n".join(
            f"[{i+1}] ({c['sourceType']}) {c['title']} @{int(c['timestamp'])}s: {c['snippet']}"
            for i, c in enumerate(top_chunks)
        )
        prompt = (
            "Answer the user's question using ONLY the provided verified sources. "
            "Do NOT invent or extrapolate anything outside the sources. Cite [1], [2], etc.\n\n"
            f"Sources:\n{context}\n\nQuestion: {question}"
        )
        try:
            async with httpx.AsyncClient(timeout=20.0) as client:
                r = await client.post(
                    "https://api.anthropic.com/v1/messages",
                    headers={
                        "x-api-key": api_key,
                        "anthropic-version": "2023-06-01",
                        "content-type": "application/json",
                    },
                    json={
                        "model": os.getenv("CLAUDE_MODEL", "claude-3-5-sonnet-latest"),
                        "max_tokens": 500,
                        "messages": [{"role": "user", "content": prompt}],
                    },
                )
                if r.status_code == 200:
                    return {
                        "grounded": True,
                        "answer": r.json()["content"][0]["text"],
                        "citations": top_chunks,
                    }
        except Exception:
            pass

    # Deterministic grounded summary (zero hallucination)
    summary_lines = [
        f"• [{c['sourceType'].upper()}] {c['title']}: \"{c['snippet'][:140]}\""
        for c in top_chunks[:3]
    ]
    return {
        "grounded": True,
        "answer": "Verified matches from your indexed library, transcripts & notes:\n" + "\n".join(summary_lines),
        "citations": top_chunks,
    }
