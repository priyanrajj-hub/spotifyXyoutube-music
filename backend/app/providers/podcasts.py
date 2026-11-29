from typing import Any, Dict, List
import feedparser
import httpx


async def search_podcasts_directory(query: str, limit: int = 12) -> List[Dict[str, Any]]:
    async with httpx.AsyncClient(timeout=10.0) as client:
        resp = await client.get(
            "https://itunes.apple.com/search",
            params={"term": query or "top podcasts", "media": "podcast", "limit": limit},
        )
        resp.raise_for_status()
        results = resp.json().get("results", [])

    shows: List[Dict[str, Any]] = []
    for item in results:
        feed = item.get("feedUrl")
        if not feed:
            continue
        shows.append({
            "id": f"pod-{item.get('collectionId')}",
            "title": item.get("collectionName") or "Podcast",
            "author": item.get("artistName") or "Podcaster",
            "artworkUrl": item.get("artworkUrl600") or item.get("artworkUrl100") or "",
            "feedUrl": feed,
            "genre": item.get("primaryGenreName") or "Podcast",
            "license": "Public RSS Podcast",
        })
    return shows


def _parse_itunes_duration(raw: Any) -> int:
    if not raw:
        return 1800
    s = str(raw).strip()
    if s.isdigit():
        return max(60, int(s))
    parts = [p for p in s.split(":") if p.isdigit()]
    if len(parts) == 3:
        return int(parts[0]) * 3600 + int(parts[1]) * 60 + int(parts[2])
    if len(parts) == 2:
        return int(parts[0]) * 60 + int(parts[1])
    return 1800


async def parse_podcast_rss(feed_url: str, show_title: str = "", author: str = "", artwork: str = "") -> List[Dict[str, Any]]:
    async with httpx.AsyncClient(timeout=12.0, follow_redirects=True) as client:
        resp = await client.get(feed_url)
        resp.raise_for_status()
        parsed = feedparser.parse(resp.text)

    feed_meta = parsed.get("feed", {})
    resolved_title = show_title or feed_meta.get("title", "Podcast")
    resolved_author = author or feed_meta.get("author", "Podcaster")
    resolved_art = artwork or (feed_meta.get("image") or {}).get("href", "")

    episodes: List[Dict[str, Any]] = []
    for idx, entry in enumerate(parsed.get("entries", [])[:30]):
        enclosures = entry.get("enclosures") or []
        audio_url = ""
        for enc in enclosures:
            href = enc.get("href") or enc.get("url")
            if href:
                audio_url = href
                break
        if not audio_url:
            continue

        transcript_url = None
        for key, val in entry.items():
            if "transcript" in key.lower() and isinstance(val, dict):
                transcript_url = val.get("url") or val.get("href")

        dur_sec = _parse_itunes_duration(entry.get("itunes_duration"))

        episodes.append({
            "id": f"ep-{hash(audio_url) & 0xffffffff}-{idx}",
            "provider": "podcast-rss",
            "title": entry.get("title") or f"Episode {idx + 1}",
            "artist": resolved_author,
            "album": resolved_title,
            "genre": "Podcast",
            "duration": dur_sec,
            "streamUrl": audio_url,
            "artworkUrl": resolved_art,
            "transcriptUrl": transcript_url,
            "description": (entry.get("summary") or "")[:500],
            "published": entry.get("published") or "",
            "license": "Public RSS Episode (Ad-Free Player)",
            "isPodcast": True,
        })
    return episodes
