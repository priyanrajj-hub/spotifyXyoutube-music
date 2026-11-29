import os
from typing import Any, Dict, List
import httpx

AUDIUS_HOST = "https://discoveryprovider.audius.co"


async def search_audius(query: str, limit: int = 12) -> List[Dict[str, Any]]:
    url = f"{AUDIUS_HOST}/v1/tracks/search"
    async with httpx.AsyncClient(timeout=10.0) as client:
        resp = await client.get(url, params={"query": query, "limit": limit})
        resp.raise_for_status()
        data = resp.json().get("data", [])

    tracks: List[Dict[str, Any]] = []
    for item in data:
        tid = item.get("id")
        if not tid:
            continue
        artwork = item.get("artwork") or {}
        tracks.append({
            "id": f"audius-{tid}",
            "provider": "audius",
            "title": item.get("title") or "Untitled",
            "artist": (item.get("user") or {}).get("name") or "Independent Artist",
            "album": "Audius Open Stream",
            "genre": item.get("genre") or "Electronic",
            "duration": max(30, int(item.get("duration") or 180)),
            "streamUrl": f"{AUDIUS_HOST}/v1/tracks/{tid}/stream",
            "artworkUrl": artwork.get("480x480") or artwork.get("150x150"),
            "license": "Audius Open Stream (Ad-Free)",
            "isPodcast": False,
        })
    return tracks


async def search_itunes(query: str, country: str = "US", limit: int = 15) -> List[Dict[str, Any]]:
    url = "https://itunes.apple.com/search"
    async with httpx.AsyncClient(timeout=10.0) as client:
        resp = await client.get(url, params={
            "term": query,
            "country": country,
            "media": "music",
            "entity": "song",
            "limit": limit,
        })
        resp.raise_for_status()
        results = resp.json().get("results", [])

    tracks: List[Dict[str, Any]] = []
    for item in results:
        preview = item.get("previewUrl")
        if not preview:
            continue
        art = (item.get("artworkUrl100") or "").replace("100x100bb", "400x400bb")
        tracks.append({
            "id": f"itunes-{item.get('trackId')}",
            "provider": "itunes",
            "title": item.get("trackName") or "Unknown Track",
            "artist": item.get("artistName") or "Unknown Artist",
            "album": item.get("collectionName") or "iTunes Catalog",
            "genre": item.get("primaryGenreName") or "Music",
            "duration": 30,
            "streamUrl": preview,
            "artworkUrl": art,
            "license": "iTunes Official 30s Preview",
            "isPodcast": False,
        })
    return tracks


async def search_jamendo(query: str, limit: int = 10) -> List[Dict[str, Any]]:
    client_id = os.getenv("JAMENDO_CLIENT_ID", "").strip()
    if not client_id:
        return []
    url = "https://api.jamendo.com/v3.0/tracks/"
    async with httpx.AsyncClient(timeout=10.0) as client:
        resp = await client.get(url, params={
            "client_id": client_id,
            "format": "json",
            "limit": limit,
            "search": query,
            "audioformat": "mp32",
        })
        resp.raise_for_status()
        results = resp.json().get("results", [])

    tracks: List[Dict[str, Any]] = []
    for item in results:
        audio = item.get("audio")
        if not audio:
            continue
        tracks.append({
            "id": f"jamendo-{item.get('id')}",
            "provider": "jamendo",
            "title": item.get("name") or "Jamendo Track",
            "artist": item.get("artist_name") or "CC Artist",
            "album": item.get("album_name") or "Jamendo CC",
            "genre": "Creative Commons",
            "duration": int(item.get("duration") or 180),
            "streamUrl": audio,
            "artworkUrl": item.get("album_image") or item.get("image"),
            "license": item.get("license_ccurl") or "Creative Commons",
            "isPodcast": False,
        })
    return tracks


async def search_internet_archive(query: str, limit: int = 8) -> List[Dict[str, Any]]:
    url = "https://archive.org/advancedsearch.php"
    q = f'({query}) AND mediatype:(audio)'
    async with httpx.AsyncClient(timeout=10.0) as client:
        resp = await client.get(url, params={
            "q": q,
            "fl[]": ["identifier", "title", "creator", "licenseurl"],
            "rows": limit,
            "page": 1,
            "output": "json",
        })
        resp.raise_for_status()
        docs = (resp.json().get("response") or {}).get("docs", [])

    tracks: List[Dict[str, Any]] = []
    for doc in docs:
        ident = doc.get("identifier")
        if not ident:
            continue
        creator = doc.get("creator")
        if isinstance(creator, list):
            creator = creator[0] if creator else "Internet Archive"
        tracks.append({
            "id": f"ia-{ident}",
            "provider": "internet-archive",
            "title": doc.get("title") or ident,
            "artist": creator or "Internet Archive",
            "album": "Live Music / Audio Archive",
            "genre": "Archive Audio",
            "duration": 240,
            "streamUrl": f"https://archive.org/download/{ident}/{ident}_vbr.mp3",
            "artworkUrl": f"https://archive.org/services/img/{ident}",
            "license": doc.get("licenseurl") or "Public Domain / Open Archive",
            "isPodcast": False,
        })
    return tracks
