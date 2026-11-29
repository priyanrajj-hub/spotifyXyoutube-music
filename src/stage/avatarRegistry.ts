export interface ArtistAvatarConfig {
  id: string;
  name: string;
  aliases: string[];
  modelUrl: string;
  style: 'hologram' | 'toon';
  colorTheme: string;
  secondaryColor: string;
  danceSet: 'idol-pop' | 'concert-hype' | 'concert-groove' | 'default';
  avatarShape: 'miku-twintail' | 'concert-performer' | 'silhouette';
  license: string;
  attribution: string;
  disclaimer: string;
}

export const DEFAULT_AVATARS: ArtistAvatarConfig[] = [
  {
    id: 'hatsune-miku',
    name: 'Hatsune Miku',
    aliases: ['miku', '初音ミク', 'hatsune miku'],
    modelUrl: '/models/miku/miku.vrm',
    style: 'hologram',
    colorTheme: '#00f5d4',
    secondaryColor: '#39c5bb',
    danceSet: 'idol-pop',
    avatarShape: 'miku-twintail',
    license: 'Piapro Character License (Non-Commercial Fan Use)',
    attribution: 'Hatsune Miku © Crypton Future Media, Inc.',
    disclaimer: 'Built-in teal twin-tail stylized hologram; user-supplied licensed model supported.',
  },
  {
    id: 'anirudh-ravichander',
    name: 'Anirudh Ravichander',
    aliases: ['anirudh', 'anirudh ravichander', 'rockstar anirudh'],
    modelUrl: '',
    style: 'hologram',
    colorTheme: '#ff2a85',
    secondaryColor: '#00f5d4',
    danceSet: 'concert-hype',
    avatarShape: 'concert-performer',
    license: 'Original Stylized Fan Avatar (MIT)',
    attribution: 'Original stylized silhouette performer; replaceable via artists.json',
    disclaimer: 'Stylized fan visualization; not the real artist; no endorsement.',
  },
  {
    id: 'sai-abhyankkar',
    name: 'Sai Abhyankkar',
    aliases: ['sai abhyankkar', 'abhyankkar'],
    modelUrl: '',
    style: 'hologram',
    colorTheme: '#f59e0b',
    secondaryColor: '#10b981',
    danceSet: 'concert-groove',
    avatarShape: 'concert-performer',
    license: 'Original Stylized Fan Avatar (MIT)',
    attribution: 'Original stylized silhouette performer; replaceable via artists.json',
    disclaimer: 'Stylized fan visualization; not the real artist; no endorsement.',
  },
];

export function resolveArtistAvatar(
  artistName: string,
  trackTitle = '',
  registry: ArtistAvatarConfig[] = DEFAULT_AVATARS
): ArtistAvatarConfig {
  const haystack = `${artistName} ${trackTitle}`.toLowerCase().trim();

  for (const entry of registry) {
    if (entry.name.toLowerCase() === artistName.toLowerCase().trim()) {
      return entry;
    }
    for (const alias of entry.aliases) {
      if (alias && haystack.includes(alias.toLowerCase())) {
        return entry;
      }
    }
  }

  return {
    id: 'default-performer',
    name: artistName || 'AIZEN Performer',
    aliases: [],
    modelUrl: '',
    style: 'hologram',
    colorTheme: '#00f5d4',
    secondaryColor: '#a855f7',
    danceSet: 'default',
    avatarShape: 'silhouette',
    license: 'Original Procedural Silhouette (MIT)',
    attribution: 'AIZEN / LoRa Procedural Hologram',
    disclaimer: 'Original stylized hologram visualization.',
  };
}
