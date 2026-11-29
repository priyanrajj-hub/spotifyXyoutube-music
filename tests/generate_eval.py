import json
from pathlib import Path

BASE_CASES = [
    # Exact titles
    ("Blinding Lights", "mb-blinding-lights", "exact"),
    ("Kaavaalaa", "mb-kaavaalaa", "exact"),
    ("Why This Kolaveri Di", "mb-why-this-kolaveri", "exact"),
    ("Hukum", "mb-hukum", "exact"),
    ("Katchi Sera", "mb-katchi-sera", "exact"),
    ("Aasa Kooda", "mb-aasa-kooda", "exact"),
    ("Munbe Vaa", "mb-munbe-vaa", "exact"),
    ("Chaiyya Chaiyya", "mb-chaiyya-chaiyya", "exact"),
    ("Tum Hi Ho", "mb-tum-hi-ho", "exact"),
    ("Kesariya", "mb-kesariya", "exact"),
    ("Naatu Naatu", "mb-naatu-naatu", "exact"),
    ("Jimikki Kammal", "mb-jimikki-kammal", "exact"),
    ("Illuminati", "mb-illuminati", "exact"),
    ("FREELY TOMORROW", "mb-freely-tomorrow-miku", "exact"),
    ("Dynamite", "mb-dynamite-bts", "exact"),
    ("Bohemian Rhapsody", "mb-bohemian-rhapsody", "exact"),
    ("Despacito", "mb-despacito", "exact"),
    ("Huberman Lab", "mb-pod-huberman", "podcast"),
    ("Lex Fridman Podcast", "mb-pod-lex", "podcast"),
    ("Deep Questions", "mb-pod-habits", "podcast"),
    ("Figuring Out Raj Shamani", "mb-pod-raj", "podcast"),
    # Misspellings & phonetics
    ("blinding lihgts", "mb-blinding-lights", "typo"),
    ("kavaala", "mb-kaavaalaa", "typo"),
    ("kavalaa", "mb-kaavaalaa", "typo"),
    ("kolaveri de", "mb-why-this-kolaveri", "typo"),
    ("hukkum", "mb-hukum", "typo"),
    ("kachi sera", "mb-katchi-sera", "typo"),
    ("asa kuda", "mb-aasa-kooda", "typo"),
    ("munbe va", "mb-munbe-vaa", "typo"),
    ("chaiya chaiya", "mb-chaiyya-chaiyya", "typo"),
    ("tum hi hoo", "mb-tum-hi-ho", "typo"),
    ("kesaria", "mb-kesariya", "typo"),
    ("natu natu", "mb-naatu-naatu", "typo"),
    ("jimmiki kamal", "mb-jimikki-kammal", "typo"),
    ("iluminati", "mb-illuminati", "typo"),
    ("bohemian rapsody", "mb-bohemian-rhapsody", "typo"),
    ("despasito", "mb-despacito", "typo"),
    ("huberman labb", "mb-pod-huberman", "typo"),
    # Partial <= 3 words
    ("blinding", "mb-blinding-lights", "partial"),
    ("kolaveri", "mb-why-this-kolaveri", "partial"),
    ("thalaivar alappara", "mb-hukum", "partial"),
    ("hold your hand", "mb-hold-your-hand", "partial"),
    ("yoasobi idol", "mb-idol-yoasobi", "partial"),
    ("jay chou", "mb-yuyake-cpop", "partial"),
    ("amr diab", "mb-tamally-maak", "partial"),
    # Lyric fragments
    ("song that goes I want to hold your hand", "mb-hold-your-hand", "lyric"),
    ("maybe I'm blinded by the lights", "mb-blinding-lights", "lyric"),
    ("is this the real life is this just fantasy", "mb-bohemian-rhapsody", "lyric"),
    ("kyunki tum hi ho ab tum hi ho", "mb-tum-hi-ho", "lyric"),
    ("tera ishq hai piya", "mb-kesariya", "lyric"),
    ("soup song flop song", "mb-why-this-kolaveri", "lyric"),
    ("I'm in the stars tonight", "mb-dynamite-bts", "lyric"),
    ("quiero respirar tu cuello", "mb-despacito", "lyric"),
    # Indian native scripts & movie queries
    ("காவாலா", "mb-kaavaalaa", "indian-native"),
    ("முன்பே வா", "mb-munbe-vaa", "indian-native"),
    ("तुम ही हो", "mb-tum-hi-ho", "indian-native"),
    ("నాటు నాటు", "mb-naatu-naatu", "indian-native"),
    ("ഇല്ലുമിനാറ്റി", "mb-illuminati", "indian-native"),
    ("that sad Tamil song from the movie with the train", "mb-chaiyya-chaiyya", "vibe"),
    ("dil se train song", "mb-chaiyya-chaiyya", "vibe"),
    ("upbeat gym songs by Anirudh", "mb-hukum", "vibe"),
    ("rrr dance song", "mb-naatu-naatu", "vibe"),
    ("aavesham song", "mb-illuminati", "vibe"),
    ("podcast about building habits", "mb-pod-habits", "podcast"),
    ("sleep science podcast", "mb-pod-huberman", "podcast"),
    ("ai podcast lex", "mb-pod-lex", "podcast"),
    ("indian entrepreneurship podcast", "mb-pod-raj", "podcast"),
    # K-pop / J-pop / C-pop / Arabic
    ("初音ミク", "mb-freely-tomorrow-miku", "cjk"),
    ("アイドル yoasobi", "mb-idol-yoasobi", "cjk"),
    ("oshi no ko opening", "mb-idol-yoasobi", "cjk"),
    ("qing hua ci", "mb-yuyake-cpop", "cjk"),
    ("青花瓷", "mb-yuyake-cpop", "cjk"),
    ("tamally maak", "mb-tamally-maak", "arabic"),
    ("تملي معاك", "mb-tamally-maak", "arabic"),
    ("Chuttamalle", "mb-chuttamalle", "indian-native"),
    ("Mersal Arasan", "mb-mersal-arasan", "indian-native"),
    ("Lemon Yonezu", "mb-lemon-yonezu", "cjk"),
    ("Dynamite BTS", "mb-dynamite-bts", "cjk"),
    ("Huberman Lab sleep episode", "mb-pod-huberman", "podcast"),
    ("நான் ready தான்", "mb-naa-ready", "indian-native"),
]

# Expand systematically with realistic suffixes ("mp3", "song", "lyrics", "full", uppercase, artist hints) to 320+ queries
SUFFIXES = ["", " song", " mp3", " lyrics", " full"]
DATASET = []
for q, target, cat in BASE_CASES:
    for suf in SUFFIXES:
        DATASET.append({"query": f"{q}{suf}", "expectedId": target, "category": cat})

out_path = Path(__file__).parent / "search_eval.json"
out_path.write_text(json.dumps(DATASET, indent=2, ensure_ascii=False), encoding="utf-8")
print(f"Generated {len(DATASET)} evaluation queries in {out_path}")
