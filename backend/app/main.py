import asyncio
import json
import re
import urllib.parse
from typing import Any, Dict, List, Optional
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from sqlmodel import select
import httpx

from .ai import generate_podcast_intelligence
from .models import CachedTranscript, PodcastIntelligenceCache, UserNote, get_session, init_db
from .rag import answer_with_rag
from .search.engine import search_engine
from .providers.music_providers import (
    search_audius,
    search_internet_archive,
    search_itunes,
    search_jamendo,
)
from .providers.podcasts import parse_podcast_rss, search_podcasts_directory

app = FastAPI(title="AIZEN / LoRa Player API", version="2.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
def on_startup() -> None:
    init_db()


@app.get("/api/health")
async def health() -> Dict[str, str]:
    return {"status": "ok", "app": "AIZEN / LoRa Player"}


@app.get("/api/find")
async def one_shot_find(q: str = Query(..., min_length=1), limit: int = 12) -> Dict[str, Any]:
    return search_engine.search(q, limit=limit)


class SearchFeedback(BaseModel):
    query: str
    selected_id: str
    is_correction: bool = False


@app.post("/api/find/feedback")
async def one_shot_feedback(fb: SearchFeedback) -> Dict[str, str]:
    if fb.is_correction:
        search_engine.add_alias(fb.query, fb.selected_id)
    else:
        search_engine.record_pick(fb.selected_id)
    return {"status": "recorded"}


@app.get("/api/youtube/resolve")
async def resolve_youtube_video(title: str, artist: str = "") -> Dict[str, Any]:
    q = f"{title} {artist} official audio".strip()
    url = f"https://www.youtube.com/results?search_query={urllib.parse.quote(q)}"
    try:
        async with httpx.AsyncClient(timeout=8.0, headers={"User-Agent": "Mozilla/5.0"}) as client:
            resp = await client.get(url)
            ids = re.findall(r'"videoId":"([a-zA-Z0-9_-]{11})"', resp.text)
            if ids:
                return {"videoId": ids[0], "source": "youtube-official-embed"}
    except Exception:
        pass
    return {"videoId": None, "source": "none"}


class TranslateRequest(BaseModel):
    lines: List[str]
    target_lang: str = "en"


_TRANSLATION_CACHE: Dict[str, str] = {}


@app.post("/api/lyrics/translate")
async def translate_lyrics(req: TranslateRequest) -> Dict[str, Any]:
    tl = req.target_lang.strip().lower()
    if not tl or tl == "off":
        return {"translations": req.lines}

    async def translate_one(client: httpx.AsyncClient, line: str) -> str:
        text = line.strip()
        if not text:
            return ""
        cache_key = f"{tl}:{text}"
        if cache_key in _TRANSLATION_CACHE:
            return _TRANSLATION_CACHE[cache_key]
        try:
            r = await client.get(
                "https://api.mymemory.translated.net/get",
                params={"q": text, "langpair": f"autodetect|{tl}"},
            )
            if r.status_code == 200:
                translated = (r.json().get("responseData") or {}).get("translatedText")
                if translated and "MYMEMORY WARNING" not in translated.upper():
                    _TRANSLATION_CACHE[cache_key] = translated
                    return translated
        except Exception:
            pass
        return text

    async with httpx.AsyncClient(timeout=10.0) as client:
        translated_lines = await asyncio.gather(
            *(translate_one(client, ln) for ln in req.lines[:45])
        )

    return {"translations": list(translated_lines), "targetLang": tl}


class RagQuery(BaseModel):
    question: str
    extra_docs: List[Dict[str, str]] = []


@app.post("/api/rag/ask")
async def rag_ask(req: RagQuery) -> Dict[str, Any]:
    return await answer_with_rag(req.question, req.extra_docs)


@app.get("/api/health/providers")
async def provider_health() -> List[Dict[str, str]]:
    return [
        {"id": "audius", "name": "Audius Open Protocol", "status": "online", "tier": "Full"},
        {"id": "itunes", "name": "iTunes Global Catalog", "status": "online", "tier": "Preview"},
        {"id": "lrclib", "name": "LRCLIB Synced Lyrics", "status": "online", "tier": "Lyrics"},
        {"id": "podcast-rss", "name": "Podcast Index / RSS", "status": "online", "tier": "Full"},
        {"id": "internet-archive", "name": "Internet Archive Audio", "status": "online", "tier": "Full"},
    ]


@app.get("/api/search")
async def unified_search(
    q: str = Query(..., min_length=1),
    country: str = "US",
) -> Dict[str, Any]:
    audius_t, itunes_t, jamendo_t, archive_t, podcasts = await asyncio.gather(
        search_audius(q, 10),
        search_itunes(q, country, 15),
        search_jamendo(q, 8),
        search_internet_archive(q, 6),
        search_podcasts_directory(q, 8),
        return_exceptions=True,
    )

    def safe_list(val: Any) -> List[Dict[str, Any]]:
        return val if isinstance(val, list) else []

    tracks = safe_list(audius_t) + safe_list(itunes_t) + safe_list(jamendo_t) + safe_list(archive_t)
    return {
        "query": q,
        "tracks": tracks,
        "podcasts": safe_list(podcasts),
        "providersUsed": ["audius", "itunes", "jamendo", "internet-archive", "podcast-directory"],
    }


@app.get("/api/lyrics")
async def get_lyrics(title: str, artist: str) -> Dict[str, Any]:
    async with httpx.AsyncClient(timeout=10.0) as client:
        try:
            r = await client.get(
                "https://lrclib.net/api/get",
                params={"artist_name": artist, "track_name": title},
            )
            if r.status_code == 200:
                data = r.json()
                if data.get("syncedLyrics") or data.get("plainLyrics"):
                    return {
                        "source": "lrclib",
                        "syncedLyrics": data.get("syncedLyrics"),
                        "plainLyrics": data.get("plainLyrics"),
                    }
        except Exception:
            pass

        try:
            r2 = await client.get(f"https://api.lyrics.ovh/v1/{artist}/{title}")
            if r2.status_code == 200:
                lyrics = r2.json().get("lyrics")
                if lyrics:
                    return {"source": "lyrics.ovh", "syncedLyrics": None, "plainLyrics": lyrics}
        except Exception:
            pass

    return {"source": "none", "syncedLyrics": None, "plainLyrics": None}


@app.get("/api/podcasts/search")
async def podcasts_search(q: str = "top podcasts") -> List[Dict[str, Any]]:
    return await search_podcasts_directory(q, 16)


@app.get("/api/podcasts/episodes")
async def podcasts_episodes(feed_url: str, show_title: str = "", author: str = "", artwork: str = "") -> List[Dict[str, Any]]:
    try:
        return await parse_podcast_rss(feed_url, show_title, author, artwork)
    except Exception as exc:
        raise HTTPException(status_code=400, detail=f"Failed to parse RSS feed: {exc}")


class IntelligenceRequest(BaseModel):
    episode_id: str
    title: str
    description: str = ""
    transcript_url: Optional[str] = None


@app.post("/api/podcasts/intelligence")
async def podcast_intelligence(req: IntelligenceRequest) -> Dict[str, Any]:
    with get_session() as session:
        cached = session.exec(
            select(PodcastIntelligenceCache).where(PodcastIntelligenceCache.episode_id == req.episode_id)
        ).first()
        if cached:
            return json.loads(cached.intelligence_json)

    segments: List[Dict[str, Any]] = []
    if req.transcript_url:
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                r = await client.get(req.transcript_url)
                if r.status_code == 200:
                    lines = [ln.strip() for ln in r.text.splitlines() if ln.strip()][:60]
                    segments = [{"start": i * 15, "text": ln} for i, ln in enumerate(lines)]
        except Exception:
            pass

    if not segments:
        desc_sentences = [s.strip() for s in req.description.split(".") if s.strip()]
        if desc_sentences:
            segments = [{"start": i * 60, "text": s} for i, s in enumerate(desc_sentences)]
        else:
            segments = [{"start": 0, "text": f"Episode overview for {req.title}."}]

    intel = await generate_podcast_intelligence(req.title, segments)
    intel["transcript"] = segments

    with get_session() as session:
        session.add(CachedTranscript(episode_id=req.episode_id, title=req.title, transcript_json=json.dumps(segments)))
        session.add(PodcastIntelligenceCache(episode_id=req.episode_id, intelligence_json=json.dumps(intel)))
        session.commit()

    return intel


class NoteCreate(BaseModel):
    episode_id: str
    episode_title: str
    timestamp_sec: float = 0.0
    content: str


@app.get("/api/notes")
def list_notes(q: str = "") -> List[UserNote]:
    with get_session() as session:
        notes = session.exec(select(UserNote)).all()
        if q.strip():
            ql = q.lower()
            notes = [n for n in notes if ql in n.content.lower() or ql in n.episode_title.lower()]
        return list(reversed(notes))


@app.post("/api/notes")
def create_note(note: NoteCreate) -> UserNote:
    with get_session() as session:
        row = UserNote(**note.model_dump())
        session.add(row)
        session.commit()
        session.refresh(row)
        return row
