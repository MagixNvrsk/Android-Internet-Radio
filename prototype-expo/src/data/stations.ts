import { RadioMirror, RadioStation } from '../types/radio';

export const ACCENT_SWATCHES = [
  '#F5A623',
  '#2EE59D',
  '#38BDF8',
  '#A78BFA',
  '#FB7185',
  '#F97316',
  '#14B8A6',
  '#EAB308',
];

export const CURATED_STATIONS: RadioStation[] = [
  {
    stationuuid: 'ru-europaplus-320',
    name: 'Europa Plus Hi-Fi',
    streamUrl: 'https://ep256.hostingradio.ru:8052/europaplus256.mp3',
    tags: 'pop, hits, dance, top 40',
    country: 'Russia',
    codec: 'MP3',
    bitrate: 256,
    clickcount: 14820,
    groupTitle: 'Pop',
    accentColor: '#38BDF8',
  },
  {
    stationuuid: 'ru-record-320',
    name: 'Radio Record',
    streamUrl: 'https://radiorecord.hostingradio.ru/rr_main96.aacp',
    tags: 'electronic, dance, club, house',
    country: 'Russia',
    codec: 'AAC+',
    bitrate: 320,
    clickcount: 13950,
    groupTitle: 'Electronic',
    accentColor: '#A78BFA',
  },
  {
    stationuuid: 'ru-nashe-256',
    name: 'Наше Радио',
    streamUrl: 'https://nashe1.hostingradio.ru:80/nashe-256',
    tags: 'rock, russian rock, alternative',
    country: 'Russia',
    codec: 'MP3',
    bitrate: 256,
    clickcount: 12640,
    groupTitle: 'Rock',
    accentColor: '#F97316',
  },
  {
    stationuuid: 'ru-jazz-fm-320',
    name: 'Радио JAZZ 89.1 FM',
    streamUrl: 'https://nashe1.hostingradio.ru/jazz-256',
    tags: 'jazz, smooth jazz, lounge, acoustic',
    country: 'Russia',
    codec: 'MP3',
    bitrate: 256,
    clickcount: 11290,
    groupTitle: 'Jazz',
    accentColor: '#F5A623',
  },
  {
    stationuuid: 'ru-monte-carlo-320',
    name: 'Monte Carlo Gold',
    streamUrl: 'https://montecarlo.hostingradio.ru/montecarlo96.aacp',
    tags: 'lounge, chillout, jazz, easy listening',
    country: 'Russia',
    codec: 'AAC+',
    bitrate: 320,
    clickcount: 10840,
    groupTitle: 'Jazz',
    accentColor: '#EAB308',
  },
  {
    stationuuid: 'ru-orpheus-classic',
    name: 'Радио Орфей Classic',
    streamUrl: 'https://orfeyfm.hostingradio.ru:8034/orfeyfm192.mp3',
    tags: 'classical, symphony, piano, opera',
    country: 'Russia',
    codec: 'MP3',
    bitrate: 192,
    clickcount: 9820,
    groupTitle: 'Classical',
    accentColor: '#2EE59D',
  },
  {
    stationuuid: 'ru-retro-fm',
    name: 'Ретро FM 70-80-90',
    streamUrl: 'https://retro.hostingradio.ru:8014/retro320.mp3',
    tags: 'retro, 80s, 90s, disco, golden hits',
    country: 'Russia',
    codec: 'MP3',
    bitrate: 320,
    clickcount: 10410,
    groupTitle: 'Retro',
    accentColor: '#FB7185',
  },
  {
    stationuuid: 'ru-silver-rain',
    name: 'Серебряный Дождь',
    streamUrl: 'https://silverrain.hostingradio.ru/silver128.mp3',
    tags: 'indie, rock, talk, news, jazz',
    country: 'Russia',
    codec: 'MP3',
    bitrate: 128,
    clickcount: 9120,
    groupTitle: 'News',
    accentColor: '#14B8A6',
  },
  {
    stationuuid: 'ru-maximum-rock',
    name: 'Радио MAXIMUM',
    streamUrl: 'https://maximum.hostingradio.ru/maximum96.aacp',
    tags: 'rock, indie, punk, alternative',
    country: 'Russia',
    codec: 'AAC+',
    bitrate: 192,
    clickcount: 8940,
    groupTitle: 'Rock',
    accentColor: '#FF4D5E',
  },
  {
    stationuuid: 'ru-chillout-record',
    name: 'Record Chill-Out',
    streamUrl: 'https://radiorecord.hostingradio.ru/chil96.aacp',
    tags: 'electronic, chillout, ambient, downtempo',
    country: 'Russia',
    codec: 'AAC+',
    bitrate: 256,
    clickcount: 8320,
    groupTitle: 'Electronic',
    accentColor: '#38BDF8',
  },
  {
    stationuuid: 'ru-dfm-dance',
    name: 'DFM Dance Studio',
    streamUrl: 'https://dfm.hostingradio.ru/dfm96.aacp',
    tags: 'dance, electronic, pop, club',
    country: 'Russia',
    codec: 'AAC+',
    bitrate: 128,
    clickcount: 7980,
    groupTitle: 'Electronic',
    accentColor: '#A78BFA',
  },
  {
    stationuuid: 'ru-business-fm',
    name: 'Business FM 87.5',
    streamUrl: 'https://bfm.hostingradio.ru:9075/fm',
    tags: 'news, business, talk, analytics',
    country: 'Russia',
    codec: 'MP3',
    bitrate: 128,
    clickcount: 7540,
    groupTitle: 'News',
    accentColor: '#F5A623',
  },
  {
    stationuuid: 'ru-relax-fm',
    name: 'Relax FM 90.8',
    streamUrl: 'https://pub0302.101.ru:8443/stream/air/aac/64/200',
    tags: 'relax, lounge, acoustic, chill',
    country: 'Russia',
    codec: 'AAC',
    bitrate: 192,
    clickcount: 7210,
    groupTitle: 'Jazz',
    accentColor: '#2EE59D',
  },
  {
    stationuuid: 'ru-dorozhnoe-fm',
    name: 'Дорожное Радио',
    streamUrl: 'https://dorognoe.hostingradio.ru/radio',
    tags: 'retro, pop, russian, road',
    country: 'Russia',
    codec: 'MP3',
    bitrate: 128,
    clickcount: 6890,
    groupTitle: 'Retro',
    accentColor: '#F97316',
  },
  {
    stationuuid: 'ru-ultra-rock',
    name: 'Radio ULTRA',
    streamUrl: 'https://nashe1.hostingradio.ru/ultra-192.mp3',
    tags: 'rock, metal, grunge, alternative',
    country: 'Russia',
    codec: 'MP3',
    bitrate: 192,
    clickcount: 6410,
    groupTitle: 'Rock',
    accentColor: '#FB7185',
  },
  {
    stationuuid: 'ru-mayak-talk',
    name: 'Радио Маяк',
    streamUrl: 'https://icecast-vgtrk.cdnvideo.ru/mayakfm_mp3_128kbps',
    tags: 'news, talk, culture, pop',
    country: 'Russia',
    codec: 'MP3',
    bitrate: 128,
    clickcount: 6150,
    groupTitle: 'News',
    accentColor: '#14B8A6',
  },
  {
    stationuuid: 'ru-classic-piano',
    name: 'Classic FM Acoustic',
    streamUrl: 'http://media-ice.musicradio.com/ClassicFMMP3',
    tags: 'classical, piano, instrumental',
    country: 'Russia',
    codec: 'MP3',
    bitrate: 64,
    clickcount: 5420,
    groupTitle: 'Classical',
    accentColor: '#EAB308',
  },
];

export const SAMPLE_M3U_PLAYLIST = `#EXTM3U
#EXTINF:-1 tvg-id="hifi-1" group-title="Jazz",Hi-Fi Vinyl Jazz Club
https://nashe1.hostingradio.ru/jazz-256
#EXTINF:-1 tvg-id="hifi-2" group-title="Electronic",Record Deep House 320
https://radiorecord.hostingradio.ru/deep96.aacp
#EXTINF:-1 tvg-id="hifi-3" group-title="Classical",Symphony Hall Stereo
https://orfeyfm.hostingradio.ru:8034/orfeyfm192.mp3`;

const MIRROR_ORDER: Record<RadioMirror, RadioMirror[]> = {
  de1: ['de1', 'nl1', 'at1'],
  nl1: ['nl1', 'de1', 'at1'],
  at1: ['at1', 'de1', 'nl1'],
};

function pickAccent(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) | 0;
  }
  return ACCENT_SWATCHES[Math.abs(hash) % ACCENT_SWATCHES.length];
}

export interface FetchCatalogResult {
  stations: RadioStation[];
  source: string;
  isLiveApi: boolean;
}

export async function fetchRadioBrowserCatalog(
  preferredMirror: RadioMirror
): Promise<FetchCatalogResult> {
  const mirrors = MIRROR_ORDER[preferredMirror] ?? ['de1', 'nl1', 'at1'];

  for (const mirror of mirrors) {
    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 5000);
      const url = `https://${mirror}.api.radio-browser.info/json/stations/search?country=Russia&order=clickcount&reverse=true&hidebroken=true&limit=80`;
      const res = await fetch(url, {
        signal: controller.signal,
        headers: { Accept: 'application/json' },
      });
      clearTimeout(timeout);
      if (!res.ok) continue;

      const raw = (await res.json()) as Array<Record<string, unknown>>;
      if (!Array.isArray(raw) || raw.length === 0) continue;

      const seen = new Set<string>();
      const parsed: RadioStation[] = [];

      for (const item of raw) {
        const streamUrl = String(item.url_resolved || item.url || '').trim();
        const name = String(item.name || '').trim();
        if (!streamUrl || !name) continue;
        const lower = streamUrl.toLowerCase();
        if (seen.has(lower)) continue;
        seen.add(lower);

        const codec = String(item.codec || 'MP3').toUpperCase().slice(0, 8) || 'MP3';
        const rawBitrate = Number(item.bitrate) || 128;
        const bitrate =
          rawBitrate > 1500 ? Math.round(rawBitrate / 1000) : rawBitrate;
        const tags = String(item.tags || '').trim();
        const uuid = String(item.stationuuid || `rb-${parsed.length}-${name}`);
        const favicon = String(item.favicon || '').trim();

        parsed.push({
          stationuuid: uuid,
          name,
          streamUrl,
          favicon: favicon.startsWith('https://') ? favicon : undefined,
          tags: tags || 'radio, stereo',
          country: String(item.country || 'Russia'),
          codec,
          bitrate,
          clickcount: Number(item.clickcount) || 0,
          groupTitle: tags.split(',')[0]?.trim() || 'Radio',
          accentColor: pickAccent(uuid + name),
        });
      }

      if (parsed.length >= 10) {
        return {
          stations: parsed,
          source: `${mirror}.api.radio-browser.info`,
          isLiveApi: true,
        };
      }
    } catch {
      // Fall through to next mirror
    }
  }

  return {
    stations: CURATED_STATIONS,
    source: 'Hi-Fi Local Cache',
    isLiveApi: false,
  };
}

/**
 * M3U / EXTINF parser ported from MagixNvrsk/Android-Internet-Radio M3uParser.kt
 * Supports tvg-id, group-title, tvg-logo, BOM stripping, CRLF/LF, and deduplication.
 */
export function parseM3uPlaylist(content: string): RadioStation[] {
  const cleaned = content.replace(/^\uFEFF/, '');
  const lines = cleaned.split(/\r?\n/);
  const result: RadioStation[] = [];
  const seenUrls = new Set<string>();

  let pendingName = '';
  let pendingGroup = '';
  let pendingLogo = '';
  let pendingId = '';

  const attrRegex = /([a-zA-Z0-9_-]+)="([^"]*)"/g;

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    if (line.startsWith('#EXTINF:')) {
      const commaIdx = line.indexOf(',');
      const metaPart = commaIdx >= 0 ? line.slice(0, commaIdx) : line;
      pendingName = commaIdx >= 0 ? line.slice(commaIdx + 1).trim() : '';
      pendingGroup = '';
      pendingLogo = '';
      pendingId = '';

      let match: RegExpExecArray | null;
      attrRegex.lastIndex = 0;
      while ((match = attrRegex.exec(metaPart)) !== null) {
        const key = match[1].toLowerCase();
        const val = match[2].trim();
        if (key === 'group-title') pendingGroup = val;
        else if (key === 'tvg-logo') pendingLogo = val;
        else if (key === 'tvg-id') pendingId = val;
      }
      continue;
    }

    if (line.startsWith('#')) continue;

    if (/^https?:\/\/.+/i.test(line)) {
      const lower = line.toLowerCase();
      if (seenUrls.has(lower)) {
        pendingName = '';
        continue;
      }
      seenUrls.add(lower);

      const fallbackName = line.split('/').filter(Boolean).pop() || 'Imported Station';
      const name = pendingName || fallbackName;
      const uuid = pendingId || `m3u-${Date.now()}-${result.length}`;
      const codec = lower.includes('.aac')
        ? 'AAC+'
        : lower.includes('.ogg')
          ? 'OGG'
          : lower.includes('.flac')
            ? 'FLAC'
            : 'MP3';

      result.push({
        stationuuid: uuid,
        name,
        streamUrl: line,
        favicon: pendingLogo.startsWith('https://') ? pendingLogo : undefined,
        tags: pendingGroup ? `${pendingGroup.toLowerCase()}, m3u` : 'm3u, custom',
        country: 'Custom',
        codec,
        bitrate: 192,
        clickcount: 100,
        groupTitle: pendingGroup || 'M3U',
        accentColor: pickAccent(name + line),
        isImported: true,
      });

      pendingName = '';
      pendingGroup = '';
      pendingLogo = '';
      pendingId = '';
    }
  }

  return result;
}
