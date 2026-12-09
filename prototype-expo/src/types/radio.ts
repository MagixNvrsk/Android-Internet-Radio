export type VisualizerStyle = 'spectrum' | 'wave' | 'radial' | 'particles';

export type EqPresetKey =
  | 'normal'
  | 'classical'
  | 'dance'
  | 'hiphop'
  | 'jazz'
  | 'pop'
  | 'rock';

export type ThemeMode = 'system' | 'dark' | 'light';

export type LanguageCode = 'ru' | 'en';

export type SortMode = 'popular' | 'alphabet' | 'genre';

export type TabKey = 'stations' | 'favorites' | 'history' | 'settings';

export type PlaybackStatus = 'idle' | 'buffering' | 'playing' | 'paused' | 'error';

export type RadioMirror = 'de1' | 'nl1' | 'at1';

export interface RadioStation {
  stationuuid: string;
  name: string;
  streamUrl: string;
  favicon?: string;
  tags: string;
  country: string;
  codec: string;
  bitrate: number;
  clickcount: number;
  groupTitle?: string;
  accentColor?: string;
  isImported?: boolean;
}

export interface FavoriteRecord {
  stationuuid: string;
  folder: string;
  addedAt: number;
  stationSnapshot: RadioStation;
}

export interface HistoryEntry {
  stationuuid: string;
  station: RadioStation;
  playedAt: number;
  playCount: number;
}

export interface RecordingEntry {
  id: string;
  stationName: string;
  codec: string;
  bitrate: number;
  durationSec: number;
  recordedAt: number;
  sizeKb: number;
}

export interface EqPreset {
  key: EqPresetKey;
  bands: [number, number, number, number, number]; // 60Hz, 230Hz, 910Hz, 3.6kHz, 14kHz (-12..+12 dB)
}

export interface AppSettings {
  theme: ThemeMode;
  language: LanguageCode;
  visualizerStyle: VisualizerStyle;
  eqPreset: EqPresetKey;
  eqBands: [number, number, number, number, number];
  volumeBoost: boolean;
  autoConnect: boolean;
  mirror: RadioMirror;
  volume: number; // 0..1
}
