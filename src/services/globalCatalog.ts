import { PodcastShow, Track } from '../types';
import { computePlaybackBadge } from '../playback/resolver';
import { parseLrc } from '../utils/lrcParser';

export interface LanguageRegion {
  id: string;
  label: string;
  country: string;
  query: string;
  curatedSoundtracks?: string[];
}

export const LANGUAGE_REGIONS: LanguageRegion[] = [
  {
    id: 'global',
    label: '🌍 Global (US/GB)',
    country: 'US',
    query: 'rss-chart',
    curatedSoundtracks: [
      'Lady Gaga Bruno Mars Die With A Smile',
      'Billie Eilish Birds Of A Feather',
      'Sabrina Carpenter Espresso',
      'The Weeknd Dancing In The Flames',
      'Kendrick Lamar Not Like Us',
      'Taylor Swift Fortnight',
      'Post Malone I Had Some Help',
      'Chappell Roan Good Luck Babe',
      'Benson Boone Beautiful Things',
      'Hozier Too Sweet',
    ],
  },
  {
    id: 'tamil',
    label: '🎶 Tamil (IN)',
    country: 'IN',
    query: 'tamil hits',
    curatedSoundtracks: [
      'Naa Ready Leo Anirudh',
      'Chuttamalle Devara Anirudh',
      'Hukum Jailer Anirudh',
      'Porkanda Singam Vikram Anirudh',
      'Vaathi Coming Master Anirudh',
      'Hey Minnale Amaran GV Prakash',
      'Whistle Podu The Greatest Of All Time',
      'Manasilaayo Vettaiyan Anirudh',
      'Arabic Kuthu Beast Anirudh',
      'Selfie Pulla Kaththi Anirudh',
      'Badass Leo Anirudh',
      'Kaavaalaa Jailer Anirudh',
    ],
  },
  {
    id: 'hindi',
    label: '🇮🇳 Hindi (IN)',
    country: 'IN',
    query: 'bollywood hits',
    curatedSoundtracks: [
      'Aaj Ki Raat Stree 2',
      'Arjan Vailly Animal',
      'Chaleya Jawan Arijit',
      'Lutt Putt Gaya Dunki Arijit',
      'Angaaron Pushpa 2 Shreya',
      'Ami Je Tomar 3.0 Bhool Bhulaiyaa 3 Arijit',
      'Sher Khul Gaye Fighter',
      'Tum Hi Ho Aashiqui 2 Arijit',
      'Bekhayali Kabir Singh Sachet',
      'Kesariya Brahmastra Arijit',
    ],
  },
  {
    id: 'telugu',
    label: '✨ Telugu (IN)',
    country: 'IN',
    query: 'telugu hits',
    curatedSoundtracks: [
      'Pushpa Pushpa Pushpa 2 Devi Sri Prasad',
      'Fear Song Devara Anirudh',
      'Theme of Kalki Kalki 2898 AD Santhosh Narayanan',
      'Sooreede Salaar Ravi Basrur',
      'Naatu Naatu RRR Keeravani',
      'Kurchi Madathapetti Guntur Kaaram Thaman S',
      'Samajavaragamana Ala Vaikunthapurramuloo',
      'Boss Party Waltair Veerayya',
      'Garam Garam Saripodhaa Sanivaaram',
    ],
  },
  {
    id: 'malayalam',
    label: '🌴 Malayalam (IN)',
    country: 'IN',
    query: 'malayalam hits',
    curatedSoundtracks: [
      'Kuthanthram Manjummel Boys Sushin Shyam',
      'Illuminati Aavesham Sushin Shyam',
      'Mini Maharani Premalu Vishnu Vijay',
      'Aadithyan Bramayugam Christo Xavier',
      'Periyone The Goat Life AR Rahman',
      'Neela Nilave RDX Jakes Bejoy',
    ],
  },
  {
    id: 'punjabi',
    label: '🔥 Punjabi (IN)',
    country: 'IN',
    query: 'punjabi hits',
    curatedSoundtracks: [
      'Tauba Tauba Karan Aujla',
      'Naina Diljit Dosanjh',
      'With You AP Dhillon',
      '295 Sidhu Moose Wala',
      'Cheques Shubh',
      'Softly Karan Aujla',
      'Lover Diljit Dosanjh',
    ],
  },
  {
    id: 'kpop',
    label: '🇰🇷 Korean (KR)',
    country: 'KR',
    query: 'kpop hits',
    curatedSoundtracks: [
      'APT ROSE Bruno Mars',
      'Seven BTS Jungkook',
      'Chk Chk Boom Stray Kids',
      'Supernatural NewJeans',
      'Supernova aespa',
      'Crazy LE SSERAFIM',
      'Magnetic ILLIT',
    ],
  },
  {
    id: 'jpop',
    label: '🇯🇵 Japanese (JP)',
    country: 'JP',
    query: 'jpop hits',
    curatedSoundtracks: [
      'Bling Bang Bang Born Creepy Nuts',
      'Idol YOASOBI',
      'Kick Back Kenshi Yonezu',
      'Shinunoga E-Wa Fujii Kaze',
      'Show Ado',
    ],
  },
  {
    id: 'kannada',
    label: '💛 Kannada (IN)',
    country: 'IN',
    query: 'kannada hits',
    curatedSoundtracks: [
      'Singara Siriye Kantara Ajaneesh Loknath',
      'Mehabooba KGF Chapter 2 Ravi Basrur',
      'Varaha Roopam Kantara',
      'Toofan KGF Chapter 2 Ravi Basrur',
      'The Torture Song 777 Charlie Nobin Paul',
    ],
  },
  {
    id: 'bengali',
    label: '🎵 Bengali (IN)',
    country: 'IN',
    query: 'bengali hits',
    curatedSoundtracks: [
      'Boba Tunnel Anupam Roy',
      'Tumi Jaake Bhalobasho Iman Chakraborty',
      'Amake Amar Moto Thakte Dao Anupam Roy',
      'Mon Majhi Re Boss Arijit Singh',
      'Bhalobashar Morshum X Prem Tumi Shreya Ghoshal',
    ],
  },
  {
    id: 'marathi',
    label: '🟠 Marathi (IN)',
    country: 'IN',
    query: 'marathi hits',
    curatedSoundtracks: [
      'Zingaat Sairat Ajay Atul',
      'Yad Lagla Sairat Ajay Atul',
      'Chandra Chandramukhi Ajay Atul Shreya Ghoshal',
      'Apsara Aali Natarang Ajay Atul',
      'Dolby Walya Deva Ajay Atul',
    ],
  },
  { id: 'mandarin', label: '🇨🇳 Mandarin (TW/CN)', country: 'TW', query: 'rss-chart' },
  { id: 'cantonese', label: '🇭🇰 Cantonese (HK)', country: 'HK', query: 'rss-chart' },
  {
    id: 'arabic',
    label: '🌙 Arabic (SA/AE)',
    country: 'AE',
    query: 'arabic hits',
    curatedSoundtracks: [
      'Tamally Maak Amr Diab',
      'Nour El Ain Amr Diab',
      'El Bakht Wegz',
      'Lmallem Saad Lamjarred',
      'Albi Ya Albi Nancy Ajram',
    ],
  },
  {
    id: 'spanish',
    label: '🇪🇸 Spanish (ES/MX)',
    country: 'ES',
    query: 'spanish hits',
    curatedSoundtracks: [
      'Monaco Bad Bunny',
      'Qlona Karol G Peso Pluma',
      'LALA Myke Towers',
      'TQG Shakira Karol G',
      'Ella Baila Sola Eslabon Armado Peso Pluma',
    ],
  },
  { id: 'portuguese', label: '🇧🇷 Portuguese (BR)', country: 'BR', query: 'rss-chart' },
  { id: 'french', label: '🇫🇷 French (FR)', country: 'FR', query: 'rss-chart' },
  { id: 'german', label: '🇩🇪 German (DE)', country: 'DE', query: 'rss-chart' },
  { id: 'turkish', label: '🇹🇷 Turkish (TR)', country: 'TR', query: 'rss-chart' },
  { id: 'indonesian', label: '🇮🇩 Indonesian (ID)', country: 'ID', query: 'rss-chart' },
  { id: 'thai', label: '🇹🇭 Thai (TH)', country: 'TH', query: 'rss-chart' },
  { id: 'russian', label: '🇷🇺 Russian (RU)', country: 'RU', query: 'rss-chart' },
];

export const MOOD_SCENES = [
  { id: 'nostalgia', label: '📼 Nostalgia', query: '90s 2000s classic hits' },
  { id: 'romance', label: '💖 Romance', query: 'romantic love melodies' },
  { id: 'joy', label: '☀️ Joy', query: 'happy upbeat feel good' },
  { id: 'heartbreak', label: '💔 Heartbreak', query: 'sad emotional breakup songs' },
  { id: 'focus', label: '🧠 Focus', query: 'instrumental lo-fi focus study' },
  { id: 'workout', label: '💪 Workout', query: 'high energy gym workout bass' },
  { id: 'sleep', label: '🌙 Sleep', query: 'ambient sleep calm piano' },
  { id: 'roadtrip', label: '🚗 Road Trip', query: 'road trip driving anthems' },
  { id: 'rain', label: '🌧️ Rain', query: 'rainy day chill acoustic' },
  { id: 'party', label: '🪩 Party', query: 'dance club party hits' },
  { id: 'devotion', label: '🪔 Devotion', query: 'devotional peaceful chants' },
  { id: 'motivation', label: '🚀 Motivation', query: 'motivational workout anthem' },
];

const AUDIUS_HOST = 'https://discoveryprovider.audius.co';

interface AudiusTrack {
  id: string;
  title: string;
  genre?: string;
  duration?: number;
  artwork?: { '480x480'?: string; '150x150'?: string };
  user?: { name?: string };
}

interface ItunesSong {
  trackId: number;
  trackName: string;
  artistName: string;
  collectionName?: string;
  primaryGenreName?: string;
  trackTimeMillis?: number;
  artworkUrl100?: string;
  previewUrl?: string;
  releaseDate?: string;
}

interface ItunesPodcast {
  collectionId: number;
  collectionName: string;
  artistName: string;
  artworkUrl600?: string;
  artworkUrl100?: string;
  feedUrl?: string;
  primaryGenreName?: string;
}

function mapAudiusTrack(item: AudiusTrack): Track {
  const dur = Math.max(30, item.duration || 180);
  const track: Track = {
    id: `audius-${item.id}`,
    title: item.title || 'Untitled Track',
    artist: item.user?.name || 'Independent Artist',
    album: 'Audius Open Stream',
    genre: item.genre || 'Electronic',
    duration: dur,
    playableDuration: dur,
    bpm: 120,
    coverGradient: 'from-cyan-500 via-purple-600 to-pink-600',
    coverEmoji: '🎵',
    artworkUrl: item.artwork?.['480x480'] || item.artwork?.['150x150'],
    language: 'Global',
    providerName: 'Audius',
    sourceType: 'url',
    audioUrl: `${AUDIUS_HOST}/v1/tracks/${item.id}/stream`,
    lyricsRaw: '',
    lyrics: [],
    downloaded: false,
    sizeBytes: 0,
    addedAt: Date.now(),
  };
  track.playbackBadge = computePlaybackBadge(track);
  return track;
}

function mapItunesSong(item: ItunesSong, languageLabel = 'Global'): Track | null {
  if (!item.previewUrl) return null;
  const fullDurationSec = item.trackTimeMillis
    ? Math.max(60, Math.round(item.trackTimeMillis / 1000))
    : 210;
  const track: Track = {
    id: `itunes-${item.trackId}`,
    title: item.trackName,
    artist: item.artistName,
    album: item.collectionName || 'Catalog',
    genre: item.primaryGenreName || 'Music',
    duration: fullDurationSec,
    playableDuration: fullDurationSec,
    bpm: 120,
    coverGradient: 'from-fuchsia-500 via-violet-600 to-cyan-500',
    coverEmoji: '🌍',
    artworkUrl: item.artworkUrl100?.replace('100x100bb', '600x600bb'),
    language: languageLabel,
    providerName: 'iTunes',
    sourceType: 'url',
    audioUrl: item.previewUrl,
    lyricsRaw: '',
    lyrics: [],
    downloaded: false,
    sizeBytes: 0,
    addedAt: item.releaseDate ? new Date(item.releaseDate).getTime() : Date.now(),
  };
  track.playbackBadge = computePlaybackBadge(track, 'youtube');
  return track;
}

/**
 * Fetches auto-updated Official Top Charts & New Releases (zero AI-spam albums)
 * from Apple Official Top Songs RSS + regional catalog + Audius Trending.
 */
export async function fetchMarketNewReleases(regionId = 'global'): Promise<Track[]> {
  const region = LANGUAGE_REGIONS.find((r) => r.id === regionId) || LANGUAGE_REGIONS[0];
  const results: Track[] = [];

  // 1. Parallel fetch for curated blockbuster soundtracks to guarantee diverse, high-res artwork
  if (region.curatedSoundtracks && region.curatedSoundtracks.length > 0) {
    const promises = region.curatedSoundtracks.map((soundtrack) =>
      fetch(
        `https://itunes.apple.com/search?term=${encodeURIComponent(
          soundtrack
        )}&country=${region.country}&media=music&entity=song&limit=1`
      )
        .then((r) => r.json())
        .catch(() => null)
    );
    const settled = await Promise.allSettled(promises);
    for (const res of settled) {
      if (res.status === 'fulfilled' && Array.isArray(res.value?.results)) {
        for (const item of res.value.results as ItunesSong[]) {
          const mapped = mapItunesSong(item, region.label);
          if (mapped) results.push(mapped);
        }
      }
    }

    // If region storefront (like KR or JP) returned 0 results due to local licensing, fallback to global US catalog
    if (results.length === 0) {
      const usPromises = region.curatedSoundtracks.map((soundtrack) =>
        fetch(
          `https://itunes.apple.com/search?term=${encodeURIComponent(
            soundtrack
          )}&country=US&media=music&entity=song&limit=1`
        )
          .then((r) => r.json())
          .catch(() => null)
      );
      const usSettled = await Promise.allSettled(usPromises);
      for (const res of usSettled) {
        if (res.status === 'fulfilled' && Array.isArray(res.value?.results)) {
          for (const item of res.value.results as ItunesSong[]) {
            const mapped = mapItunesSong(item, region.label);
            if (mapped) results.push(mapped);
          }
        }
      }
    }
  }

  // 2. Official Real-Time Country Top Songs RSS -> batch lookup
  if (region.query === 'rss-chart' || results.length < 8) {
    try {
      const cc = region.country.toLowerCase();
      const rssRes = await fetch(`https://itunes.apple.com/${cc}/rss/topsongs/limit=25/json`).then((r) =>
        r.json()
      );
      const entries = (rssRes?.feed?.entry || []) as Array<{ id?: { attributes?: { 'im:id'?: string } } }>;
      const ids = entries.map((e) => e.id?.attributes?.['im:id']).filter(Boolean) as string[];
      if (ids.length > 0) {
        const lookupRes = await fetch(
          `https://itunes.apple.com/lookup?id=${ids.slice(0, 25).join(',')}&country=${region.country}`
        ).then((r) => r.json());
        if (Array.isArray(lookupRes?.results)) {
          for (const item of lookupRes.results as ItunesSong[]) {
            const mapped = mapItunesSong(item, region.label);
            if (mapped) results.push(mapped);
          }
        }
      }
    } catch {
      // Fallback below
    }
  }

  const [itunesRes, audiusRes] = await Promise.allSettled([
    results.length === 0
      ? fetch(
          `https://itunes.apple.com/search?term=${encodeURIComponent(
            region.query === 'rss-chart' ? 'The Weeknd SZA Billie Eilish' : region.query
          )}&country=${region.country}&media=music&entity=song&limit=20`
        ).then((r) => r.json())
      : Promise.resolve({ results: [] }),
    region.id === 'global'
      ? fetch(`${AUDIUS_HOST}/v1/tracks/trending?limit=8`).then((r) => r.json())
      : Promise.resolve({ data: [] }),
  ]);

  if (itunesRes.status === 'fulfilled' && Array.isArray(itunesRes.value?.results)) {
    for (const item of itunesRes.value.results as ItunesSong[]) {
      const mapped = mapItunesSong(item, region.label);
      if (mapped) results.push(mapped);
    }
  }

  if (audiusRes.status === 'fulfilled' && Array.isArray(audiusRes.value?.data)) {
    for (const item of audiusRes.value.data as AudiusTrack[]) {
      results.push(mapAudiusTrack(item));
    }
  }

  return cleanAndRankTracks(results, region.query === 'rss-chart' ? '' : region.query);
}

const SLOP_PATTERNS = [
  'kidz bop',
  'rockabye baby',
  'tribute',
  'karaoke',
  'piano version',
  'lullaby',
  'music box',
  'sped up',
  'slowed',
  'nightcore',
  '8d audio',
  'type beat',
  'ringtone',
  'backing track',
  'made famous by',
  'originally performed by',
  'soundalike',
  'cover',
  'country version',
  'acoustic version',
  'top hits 202',
  'best songs 202',
  'trending hits 202',
  'viral hits 202',
  'tiktok hits',
  'nonstop remix',
  'club remix',
  'dj mix',
];

function cleanBaseTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/[\(\[].*$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function primaryArtistKey(artist: string): string {
  return artist
    .toLowerCase()
    .split(/[,&]|feat\.|ft\./)[0]
    .replace(/[^\w\s]/g, '')
    .trim();
}

function cleanAndRankTracks(tracks: Track[], query: string): Track[] {
  const qLow = query.toLowerCase().trim();
  const userAskedForSlop = SLOP_PATTERNS.some((p) => qLow.includes(p));
  const userAskedForRemix = qLow.includes('remix') || qLow.includes('live');

  // 1. Filter out obvious AI slop / Kidz Bop / Karaoke / Tribute clones unless requested
  const filtered = tracks.filter((t) => {
    if (userAskedForSlop) return true;
    const hay = `${t.title} ${t.artist} ${t.album} ${t.genre}`.toLowerCase();
    return !SLOP_PATTERNS.some((p) => hay.includes(p));
  });

  // 2. Score each track so original studio versions rank at the very top
  const scored = filtered.map((t) => {
    const baseTitle = cleanBaseTitle(t.title);
    const fullTitle = t.title.toLowerCase();
    const artistLow = t.artist.toLowerCase();
    let score = 0;

    if (baseTitle === qLow || fullTitle === qLow) score += 60;
    else if (baseTitle.startsWith(qLow)) score += 35;
    else if (fullTitle.includes(qLow)) score += 20;

    if (artistLow.includes(qLow)) score += 25;

    const isVariant = /\b(remix|live|acoustic|instrumental|edit|version)\b/i.test(t.title);
    if (!isVariant && !userAskedForRemix) score += 30;

    // Prefer original movie/studio albums over compilation albums ("Party Time Hits", "Best of", etc.)
    const isCompilation = /\b(party time|hits of|best of|collection|anthology|top \d+|essential|nonstop|jukebox|evergreen|greatest hits|superhits|playlist)\b/i.test(
      t.album
    );
    if (isCompilation) score -= 40;
    else score += 20;

    // Prefer official iTunes/catalog studio masters over random user uploads when searching commercial songs
    if (t.id.startsWith('itunes-')) score += 15;
    if (t.artworkUrl) score += 5;

    return { track: t, score };
  });

  scored.sort((a, b) => b.score - a.score);

  // 3. Deduplicate same canonical song + primary artist & preserve versions[]
  const deduped: Track[] = [];
  const byKey = new Map<string, Track>();
  for (const { track } of scored) {
    const key = `${cleanBaseTitle(track.title)}::${primaryArtistKey(track.artist)}`;
    const existing = byKey.get(key);
    if (!existing) {
      const copy: Track = { ...track, versions: [{ label: 'Original', track }] };
      byKey.set(key, copy);
      deduped.push(copy);
    } else {
      const label = /\blive\b/i.test(track.title)
        ? 'Live'
        : /\bremix\b/i.test(track.title)
        ? 'Remix'
        : /\binstrumental|background score\b/i.test(track.title)
        ? 'Score'
        : 'Alt Version';
      if (!existing.versions?.some((v) => v.track.id === track.id)) {
        existing.versions?.push({ label, track });
      }
    }
  }

  // 4. Strictly cap identical artwork URLs to max 1 per feed so compilation covers never flood the grid
  const artCount = new Map<string, number>();
  const primary: Track[] = [];
  for (const t of deduped) {
    const art = t.artworkUrl || '';
    const count = art ? artCount.get(art) || 0 : 0;
    if (art && count >= 1) {
      continue; // Skip duplicate compilation album artwork completely!
    }
    if (art) artCount.set(art, count + 1);
    primary.push(t);
  }

  return primary;
}

/**
 * Universal search across all languages & artists (iTunes Global + Audius),
 * filtered to remove AI slop / tribute / karaoke clones and deduplicated.
 */
export async function searchGlobalMusic(query: string, country = 'US'): Promise<Track[]> {
  const q = query.trim();
  if (!q) return [];
  const rawResults: Track[] = [];
  const seenIds = new Set<string>();

  const [audiusRes, itunesUsRes, itunesInRes] = await Promise.allSettled([
    fetch(`${AUDIUS_HOST}/v1/tracks/search?query=${encodeURIComponent(q)}&limit=8`).then((r) =>
      r.json()
    ),
    fetch(
      `https://itunes.apple.com/search?term=${encodeURIComponent(q)}&country=${country}&media=music&entity=song&limit=20`
    ).then((r) => r.json()),
    country !== 'IN'
      ? fetch(
          `https://itunes.apple.com/search?term=${encodeURIComponent(q)}&country=IN&media=music&entity=song&limit=12`
        ).then((r) => r.json())
      : Promise.resolve({ results: [] }),
  ]);

  const pushUnique = (t: Track | null) => {
    if (!t || seenIds.has(t.id)) return;
    seenIds.add(t.id);
    rawResults.push(t);
  };

  if (itunesUsRes.status === 'fulfilled' && Array.isArray(itunesUsRes.value?.results)) {
    for (const item of itunesUsRes.value.results as ItunesSong[]) {
      pushUnique(mapItunesSong(item));
    }
  }

  if (itunesInRes.status === 'fulfilled' && Array.isArray(itunesInRes.value?.results)) {
    for (const item of itunesInRes.value.results as ItunesSong[]) {
      pushUnique(mapItunesSong(item));
    }
  }

  if (audiusRes.status === 'fulfilled' && Array.isArray(audiusRes.value?.data)) {
    for (const item of audiusRes.value.data as AudiusTrack[]) {
      pushUnique(mapAudiusTrack(item));
    }
  }

  return cleanAndRankTracks(rawResults, q);
}

/**
 * Automatic live synced lyrics lookup via LRCLIB (free, open, multi-language).
 */
export async function fetchSyncedLyrics(
  title: string,
  artist: string
): Promise<{ raw: string; parsed: ReturnType<typeof parseLrc> } | null> {
  const cleanTitle = title.replace(/\(.*?\)|\[.*?\]/g, '').trim();
  const cleanArtist = artist.split(/[,&]/)[0].trim();

  try {
    const exactUrl = `https://lrclib.net/api/get?artist_name=${encodeURIComponent(cleanArtist)}&track_name=${encodeURIComponent(cleanTitle)}`;
    const res = await fetch(exactUrl);
    if (res.ok) {
      const data = await res.json();
      const raw = data?.syncedLyrics || data?.plainLyrics;
      if (raw) {
        const parsed = parseLrc(raw);
        if (parsed.length > 0) return { raw, parsed };
        // Convert plain lyrics into timed fallback lines if synced unavailable
        const lines = String(raw)
          .split(/\r?\n/)
          .filter((l) => l.trim())
          .map((l, idx) => `[00:${String(Math.min(59, idx * 3)).padStart(2, '0')}.00] ${l}`)
          .join('\n');
        return { raw: lines, parsed: parseLrc(lines) };
      }
    }
  } catch {
    // Fallback to search
  }

  try {
    const searchUrl = `https://lrclib.net/api/search?q=${encodeURIComponent(`${cleanTitle} ${cleanArtist}`)}`;
    const res = await fetch(searchUrl);
    if (res.ok) {
      const list = await res.json();
      if (Array.isArray(list) && list.length > 0) {
        const best = list.find((item) => item.syncedLyrics) || list[0];
        const raw = best?.syncedLyrics || best?.plainLyrics;
        if (raw) {
          const parsed = parseLrc(raw);
          if (parsed.length > 0) return { raw, parsed };
        }
      }
    }
  } catch {
    // No lyrics found
  }

  return null;
}

const EPISODE_CACHE = new Map<string, Track[]>();

/**
 * Search all top podcasters & podcasts worldwide (100% free RSS audio).
 */
export async function searchPodcasts(query: string): Promise<PodcastShow[]> {
  const q = query.trim();

  // When loading default/home podcasts, pull the Official Real-Time US + IN Top Podcasts charts!
  if (!q || q.toLowerCase() === 'top podcasts') {
    try {
      const [usChart, inChart] = await Promise.allSettled([
        fetch('https://itunes.apple.com/us/rss/toppodcasts/limit=12/json').then((r) => r.json()),
        fetch('https://itunes.apple.com/in/rss/toppodcasts/limit=10/json').then((r) => r.json()),
      ]);
      const ids: string[] = [];
      for (const ch of [usChart, inChart]) {
        if (ch.status !== 'fulfilled') continue;
        const entries = (ch.value?.feed?.entry || []) as Array<{ id?: { attributes?: { 'im:id'?: string } } }>;
        for (const e of entries) {
          const pid = e.id?.attributes?.['im:id'];
          if (pid && !ids.includes(pid)) ids.push(pid);
        }
      }
      if (ids.length > 0) {
        const lookup = await fetch(`https://itunes.apple.com/lookup?id=${ids.slice(0, 20).join(',')}`).then((r) =>
          r.json()
        );
        if (Array.isArray(lookup?.results)) {
          return (lookup.results as ItunesPodcast[])
            .filter((p) => Boolean(p.feedUrl))
            .map((p) => ({
              id: `pod-${p.collectionId}`,
              title: p.collectionName,
              author: p.artistName,
              artworkUrl: p.artworkUrl600 || p.artworkUrl100 || '',
              feedUrl: p.feedUrl!,
              genre: p.primaryGenreName || 'Podcast',
            }));
        }
      }
    } catch {
      // Fallback to directory search
    }
  }

  const searchTerm = q || 'Huberman Lab';
  const [usRes, inRes] = await Promise.allSettled([
    fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(searchTerm)}&country=US&media=podcast&limit=16`).then((r) => r.json()),
    fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(searchTerm)}&country=IN&media=podcast&limit=10`).then((r) => r.json()),
  ]);

  const seenFeeds = new Set<string>();
  const shows: PodcastShow[] = [];

  for (const res of [usRes, inRes]) {
    if (res.status !== 'fulfilled' || !Array.isArray(res.value?.results)) continue;
    for (const p of res.value.results as ItunesPodcast[]) {
      if (!p.feedUrl || seenFeeds.has(p.feedUrl)) continue;
      seenFeeds.add(p.feedUrl);
      shows.push({
        id: `pod-${p.collectionId}`,
        title: p.collectionName,
        author: p.artistName,
        artworkUrl: p.artworkUrl600 || p.artworkUrl100 || '',
        feedUrl: p.feedUrl,
        genre: p.primaryGenreName || 'Podcast',
      });
    }
  }
  return shows;
}

interface RssEpisode {
  title?: string;
  pubDate?: string;
  enclosure?: { link?: string; duration?: number };
}

/**
 * Fetches up to 30 full-length free podcast episodes via FastAPI feedparser (with real durations)
 * or rss2json fallback, cached in memory for instant 0ms reopening.
 */
export async function fetchPodcastEpisodes(show: PodcastShow): Promise<Track[]> {
  const cached = EPISODE_CACHE.get(show.feedUrl);
  if (cached && cached.length > 0) return cached;

  // 1. Fast backend RSS parser (up to 30 episodes + true itunes:duration)
  try {
    const isLocal =
      typeof window !== 'undefined' &&
      (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
    const apiBase =
      import.meta.env.VITE_API_BASE_URL || (isLocal ? 'http://localhost:8000' : '');
    let backendResp = await fetch(
      `${apiBase}/api/podcasts/episodes?feed_url=${encodeURIComponent(show.feedUrl)}&show_title=${encodeURIComponent(show.title)}&author=${encodeURIComponent(show.author)}&artwork=${encodeURIComponent(show.artworkUrl)}`,
      { signal: AbortSignal.timeout(6000) }
    ).catch(() => null);

    if ((!backendResp || !backendResp.ok) && isLocal) {
      backendResp = await fetch(
        `https://aizen-player.vercel.app/api/podcasts/episodes?feed_url=${encodeURIComponent(show.feedUrl)}&show_title=${encodeURIComponent(show.title)}&author=${encodeURIComponent(show.author)}&artwork=${encodeURIComponent(show.artworkUrl)}`,
        { signal: AbortSignal.timeout(6000) }
      ).catch(() => null);
    }
    if (backendResp && backendResp.ok) {
      const list = await backendResp.json();
      if (Array.isArray(list) && list.length > 0) {
        const mapped: Track[] = list.map((ep: {
          id: string;
          title: string;
          artist: string;
          album: string;
          genre: string;
          duration: number;
          streamUrl: string;
          artworkUrl: string;
          published?: string;
        }) => ({
          id: ep.id,
          title: ep.title,
          artist: ep.artist || show.author,
          album: ep.album || show.title,
          genre: ep.genre || show.genre,
          duration: ep.duration || 1800,
          playableDuration: ep.duration || 1800,
          bpm: 100,
          coverGradient: 'from-amber-500 via-orange-600 to-rose-600',
          coverEmoji: '🎙️',
          artworkUrl: ep.artworkUrl || show.artworkUrl,
          isPodcast: true,
          providerName: 'Podcast RSS',
          playbackBadge: 'FULL (open)',
          sourceType: 'url',
          audioUrl: ep.streamUrl,
          lyricsRaw: '',
          lyrics: [],
          downloaded: false,
          sizeBytes: 0,
          addedAt: ep.published ? new Date(ep.published).getTime() : Date.now(),
        }));
        EPISODE_CACHE.set(show.feedUrl, mapped);
        return mapped;
      }
    }
  } catch {
    // Fall back to rss2json
  }

  // 2. Client-side rss2json fallback
  const res = await fetch(
    `https://api.rss2json.com/v1/api.json?rss_url=${encodeURIComponent(show.feedUrl)}`
  );
  if (!res.ok) return [];
  const data = await res.json();
  if (!Array.isArray(data?.items)) return [];

  const episodes: Track[] = [];
  for (let i = 0; i < data.items.length; i++) {
    const ep = data.items[i] as RssEpisode;
    const audioUrl = ep.enclosure?.link;
    if (!audioUrl) continue;
    const dur = ep.enclosure?.duration || 1800;
    episodes.push({
      id: `${show.id}-ep-${i}-${ep.pubDate || i}`,
      title: (ep.title || `Episode ${i + 1}`).replace(/&amp;/g, '&'),
      artist: show.author,
      album: show.title,
      genre: show.genre,
      duration: dur,
      playableDuration: dur,
      bpm: 100,
      coverGradient: 'from-amber-500 via-orange-600 to-rose-600',
      coverEmoji: '🎙️',
      artworkUrl: show.artworkUrl,
      isPodcast: true,
      providerName: 'Podcast RSS',
      playbackBadge: 'FULL (open)',
      sourceType: 'url',
      audioUrl,
      lyricsRaw: '',
      lyrics: [],
      downloaded: false,
      sizeBytes: 0,
      addedAt: ep.pubDate ? new Date(ep.pubDate).getTime() : Date.now(),
    });
  }
  EPISODE_CACHE.set(show.feedUrl, episodes);
  return episodes;
}
