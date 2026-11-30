export const config = {
  runtime: 'nodejs',
};

function parseDuration(raw: string | undefined): number {
  if (!raw) return 1800;
  const s = raw.trim();
  if (/^\d+$/.test(s)) {
    return Math.max(60, parseInt(s, 10));
  }
  const parts = s.split(':').map((p) => parseInt(p, 10)).filter((n) => !isNaN(n));
  if (parts.length === 3) {
    return parts[0] * 3600 + parts[1] * 60 + parts[2];
  }
  if (parts.length === 2) {
    return parts[0] * 60 + parts[1];
  }
  return 1800;
}

function cleanText(text: string): string {
  return text
    .replace(/<!\[CDATA\[(.*?)\]\]>/gs, '$1')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .trim();
}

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

  const feedUrl = (req.query?.feed_url as string) || '';
  const showTitle = (req.query?.show_title as string) || 'Podcast';
  const author = (req.query?.author as string) || 'Podcaster';
  const artwork = (req.query?.artwork as string) || '';

  if (!feedUrl) {
    return res.status(400).json({ error: 'Missing feed_url parameter' });
  }

  try {
    const rssResp = await fetch(feedUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; AIZEN-MusicPlayer/2.0; +https://aizen-player.vercel.app)',
        Accept: 'application/rss+xml, application/xml, text/xml, */*',
      },
      signal: AbortSignal.timeout(10000),
    });

    if (!rssResp.ok) {
      return res.status(502).json({ error: `Failed to fetch feed: HTTP ${rssResp.status}` });
    }

    const xml = await rssResp.text();

    // Extract channel artwork if missing
    let feedArt = artwork;
    if (!feedArt) {
      const imgMatch = xml.match(/<itunes:image\s+href=["']([^"']+)["']/i) || xml.match(/<image>\s*<url>([^<]+)<\/url>/i);
      if (imgMatch) feedArt = imgMatch[1].trim();
    }

    // Extract item blocks
    const itemRegex = /<item\b[^>]*>(.*?)<\/item>/gis;
    const episodes: any[] = [];
    let match;
    let idx = 0;

    while ((match = itemRegex.exec(xml)) !== null && episodes.length < 30) {
      const itemXml = match[1];

      // Extract audio enclosure URL
      const encMatch =
        itemXml.match(/<enclosure\b[^>]*\burl=["']([^"']+)["']/i) ||
        itemXml.match(/<media:content\b[^>]*\burl=["']([^"']+)["']/i);
      const audioUrl = encMatch ? encMatch[1].trim() : '';

      if (!audioUrl) continue;

      // Extract Title
      const titleMatch = itemXml.match(/<title\b[^>]*>(.*?)<\/title>/is);
      const title = titleMatch ? cleanText(titleMatch[1]) : `Episode ${idx + 1}`;

      // Extract itunes:duration
      const durMatch = itemXml.match(/<itunes:duration\b[^>]*>(.*?)<\/itunes:duration>/is);
      const durationSec = parseDuration(durMatch ? durMatch[1].trim() : undefined);

      // Extract pubDate
      const pubMatch = itemXml.match(/<pubDate\b[^>]*>(.*?)<\/pubDate>/is);
      const published = pubMatch ? pubMatch[1].trim() : '';

      // Extract summary / description
      const descMatch =
        itemXml.match(/<itunes:summary\b[^>]*>(.*?)<\/itunes:summary>/is) ||
        itemXml.match(/<description\b[^>]*>(.*?)<\/description>/is);
      const description = descMatch ? cleanText(descMatch[1]).slice(0, 300) : '';

      // Extract episode-specific image if available
      const epImgMatch = itemXml.match(/<itunes:image\s+href=["']([^"']+)["']/i);
      const epArt = epImgMatch ? epImgMatch[1].trim() : feedArt;

      episodes.push({
        id: `ep-${idx}-${Math.abs(hashString(audioUrl))}`,
        title,
        artist: author,
        album: showTitle,
        genre: 'Podcast',
        duration: durationSec,
        streamUrl: audioUrl,
        artworkUrl: epArt,
        published,
        description,
        license: 'Public RSS Podcast (Ad-Free Player)',
        isPodcast: true,
      });

      idx++;
    }

    return res.status(200).json(episodes);
  } catch (err: any) {
    return res.status(500).json({ error: err?.message || 'Failed to parse RSS feed' });
  }
}

function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = (hash << 5) - hash + str.charCodeAt(i);
    hash |= 0;
  }
  return hash;
}
