export const config = {
  runtime: 'nodejs',
};

export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  if (req.method === 'OPTIONS') {
    res.status(200).end();
    return;
  }

  const title = (req.query?.title as string) || '';
  const artist = (req.query?.artist as string) || '';
  const expectedSec = parseInt((req.query?.expected_sec as string) || '0', 10);

  if (!title && !artist) {
    return res.status(400).json({ error: 'Missing title or artist' });
  }

  const cleanTitle = title.replace(/\(.*?\)/g, '').replace(/\[.*?\]/g, '').trim();
  const q = `${cleanTitle} ${artist} official audio`.trim();
  const ytKey = (typeof process !== 'undefined' && process.env?.YOUTUBE_API_KEY) || '';

  // 1. YouTube Data API v3 if API key is configured
  if (ytKey) {
    try {
      const searchUrl = `https://www.googleapis.com/youtube/v3/search?part=snippet&q=${encodeURIComponent(
        q
      )}&type=video&videoCategoryId=10&maxResults=6&key=${ytKey}`;
      const sResp = await fetch(searchUrl, { signal: AbortSignal.timeout(4000) });
      if (sResp.ok) {
        const sData: any = await sResp.json();
        const items = sData.items || [];
        const ids = items.map((it: any) => it.id?.videoId).filter(Boolean);
        if (ids.length > 0) {
          const vUrl = `https://www.googleapis.com/youtube/v3/videos?part=contentDetails,snippet&id=${ids.join(
            ','
          )}&key=${ytKey}`;
          const vResp = await fetch(vUrl, { signal: AbortSignal.timeout(4000) });
          if (vResp.ok) {
            const vData: any = await vResp.json();
            let bestId: string | null = null;
            let bestScore = -999;
            for (const vid of vData.items || []) {
              const snip = vid.snippet || {};
              const vtitle = (snip.title || '').toLowerCase();
              const ch = (snip.channelTitle || '').toLowerCase();
              const iso = vid.contentDetails?.duration || '';
              const m = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
              const dur = m
                ? parseInt(m[1] || '0') * 3600 +
                  parseInt(m[2] || '0') * 60 +
                  parseInt(m[3] || '0')
                : 0;
              if (
                ['karaoke', 'sped up', 'slowed', 'nightcore', '8d', 'cover'].some((bad) =>
                  vtitle.includes(bad)
                )
              ) {
                continue;
              }
              let sc = 0;
              if (ch.includes('- topic')) sc += 40;
              if (artist && ch.includes(artist.toLowerCase().split(',')[0].trim())) sc += 25;
              if (expectedSec > 0 && dur > 0 && Math.abs(dur - expectedSec) <= 5) sc += 35;
              if (sc > bestScore) {
                bestScore = sc;
                bestId = vid.id;
              }
            }
            if (bestId) {
              return res.status(200).json({ videoId: bestId, source: 'youtube-data-api-v3' });
            }
          }
        }
      }
    } catch {
      // ignore & fall through
    }
  }

  // 2. Direct Official YouTube Search Lookup
  try {
    const searchUrl = `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`;
    const ytResp = await fetch(searchUrl, {
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept-Language': 'en-US,en;q=0.9',
      },
      signal: AbortSignal.timeout(5000),
    });
    if (ytResp.ok) {
      const html = await ytResp.text();
      const re = /"videoId":"([a-zA-Z0-9_-]{11})"/g;
      const ids: string[] = [];
      let match;
      while ((match = re.exec(html)) !== null && ids.length < 5) {
        if (!ids.includes(match[1])) ids.push(match[1]);
      }
      if (ids.length > 0) {
        return res.status(200).json({ videoId: ids[0], source: 'youtube-official-embed' });
      }
    }
  } catch {
    // fall through
  }

  // 3. Fast Invidious / Piped Mirror fallback
  const mirrors = [
    `https://yt.chocolatemoo53.com/api/v1/search?q=${encodeURIComponent(q)}&type=video`,
    `https://invidious.nerdvpn.de/api/v1/search?q=${encodeURIComponent(q)}&type=video`,
    `https://pipedapi.kavin.rocks/search?q=${encodeURIComponent(q)}&filter=videos`,
  ];

  for (const mirror of mirrors) {
    try {
      const mResp = await fetch(mirror, { signal: AbortSignal.timeout(3500) });
      if (mResp.ok) {
        const data = await mResp.json();
        const items = Array.isArray(data) ? data : data?.items || [];
        for (const item of items) {
          const vId = item.videoId || item.id || (item.url ? item.url.replace('/watch?v=', '') : null);
          if (vId && typeof vId === 'string' && vId.length === 11) {
            return res.status(200).json({ videoId: vId, source: 'mirror-search' });
          }
        }
      }
    } catch {
      // try next mirror
    }
  }

  return res.status(200).json({ videoId: null, source: 'none' });
}
