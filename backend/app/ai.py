import json
import os
from typing import Any, Dict, List
import httpx


def _fallback_intelligence(title: str, transcript_segments: List[Dict[str, Any]]) -> Dict[str, Any]:
    """Structured local extractive fallback when ANTHROPIC_API_KEY is not configured."""
    full_text = " ".join(seg.get("text", "") for seg in transcript_segments).strip()
    sentences = [s.strip() for s in full_text.split(".") if len(s.strip()) > 20]

    key_takeaways = []
    for idx, seg in enumerate(transcript_segments[:5]):
        key_takeaways.append({
            "point": seg.get("text", "")[:160],
            "timestamp": float(seg.get("start", idx * 120)),
        })

    if not key_takeaways:
        key_takeaways = [
            {"point": f"Core framework discussed in {title}", "timestamp": 0},
            {"point": "Actionable habit & execution strategy", "timestamp": 180},
            {"point": "Key mental model & takeaway", "timestamp": 420},
        ]

    chapters = [
        {"title": "Opening & Core Thesis", "timestamp": 0},
        {"title": "Deep Dive & Evidence", "timestamp": 240},
        {"title": "Practical Application", "timestamp": 600},
    ]

    return {
        "tldr": sentences[0] if sentences else f"Structured breakdown of {title} with actionable takeaways and spaced-repetition flashcards.",
        "keyTakeaways": key_takeaways,
        "timestampedChapters": chapters,
        "quotes": [s[:140] for s in sentences[1:3]] or ["Focus on systems over goals for compounding results."],
        "actionItems": [
            "Pick one 10-minute habit from this episode to test for 7 days.",
            "Pin your top 2 moments with the (N) hotkey while listening.",
        ],
        "bookAndResourceMentions": ["Episode Show Notes", "AIZEN Growth Hub"],
        "mindmap": {
            "nodes": [
                {"id": "root", "label": title[:28]},
                {"id": "n1", "label": "Core Thesis"},
                {"id": "n2", "label": "Habits & Systems"},
                {"id": "n3", "label": "Action Plan"},
            ],
            "edges": [
                {"from": "root", "to": "n1"},
                {"from": "root", "to": "n2"},
                {"from": "root", "to": "n3"},
            ],
        },
        "flashcards": [
            {
                "front": f"What is the primary takeaway from {title}?",
                "back": key_takeaways[0]["point"],
            },
            {
                "front": "How should you apply this episode this week?",
                "back": "Run one focused 10-minute daily experiment and track your streak.",
            },
        ],
        "applyThisWeek": [
            "Day 1-2: Listen and pin key timestamps",
            "Day 3-5: Practice the primary takeaway for 10 mins/day",
            "Day 6-7: Review flashcards in the Growth Hub",
        ],
    }


async def generate_podcast_intelligence(title: str, transcript_segments: List[Dict[str, Any]]) -> Dict[str, Any]:
    api_key = os.getenv("ANTHROPIC_API_KEY", "").strip()
    model = os.getenv("CLAUDE_MODEL", "claude-3-5-sonnet-latest")
    if not api_key:
        return _fallback_intelligence(title, transcript_segments)

    excerpt = "\n".join(
        f"[{int(s.get('start', 0))}s] {s.get('text', '')}" for s in transcript_segments[:60]
    )
    prompt = (
        f"Analyze this podcast episode '{title}' and return ONLY valid JSON with keys: "
        "tldr (string), keyTakeaways ([{point, timestamp}]), timestampedChapters ([{title, timestamp}]), "
        "quotes ([string]), actionItems ([string]), bookAndResourceMentions ([string]), "
        "mindmap ({nodes:[{id,label}], edges:[{from,to}]}), flashcards ([{front,back}]), applyThisWeek ([string]).\n\n"
        f"Transcript:\n{excerpt}"
    )

    try:
        async with httpx.AsyncClient(timeout=30.0) as client:
            resp = await client.post(
                "https://api.anthropic.com/v1/messages",
                headers={
                    "x-api-key": api_key,
                    "anthropic-version": "2023-06-01",
                    "content-type": "application/json",
                },
                json={
                    "model": model,
                    "max_tokens": 1800,
                    "messages": [{"role": "user", "content": prompt}],
                },
            )
            resp.raise_for_status()
            text = resp.json()["content"][0]["text"]
            start = text.find("{")
            end = text.rfind("}") + 1
            if start >= 0 and end > start:
                return json.loads(text[start:end])
    except Exception:
        pass

    return _fallback_intelligence(title, transcript_segments)
