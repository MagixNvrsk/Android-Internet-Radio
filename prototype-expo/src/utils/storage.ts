import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  AppSettings,
  FavoriteRecord,
  HistoryEntry,
  RadioStation,
  RecordingEntry,
} from '../types/radio';
import { EQ_PRESETS } from '../theme/tokens';

const KEYS = {
  SETTINGS: '@magix_hifi/settings_v1',
  FAVORITES: '@magix_hifi/favorites_v1',
  FOLDERS: '@magix_hifi/folders_v1',
  HISTORY: '@magix_hifi/history_v1',
  RECORDINGS: '@magix_hifi/recordings_v1',
  LAST_STATION: '@magix_hifi/last_station_v1',
  IMPORTED: '@magix_hifi/imported_v1',
};

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  language: 'ru',
  visualizerStyle: 'spectrum',
  eqPreset: 'normal',
  eqBands: [...EQ_PRESETS.normal],
  volumeBoost: false,
  autoConnect: false,
  mirror: 'de1',
  volume: 0.82,
};

export const DEFAULT_FOLDERS = ['Избранное', 'Hi-Fi Джаз', 'В дорогу'];

export async function loadSettings(): Promise<AppSettings> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.SETTINGS);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  try {
    await AsyncStorage.setItem(KEYS.SETTINGS, JSON.stringify(settings));
  } catch {
    // ignore storage errors
  }
}

export async function loadFavorites(): Promise<FavoriteRecord[]> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.FAVORITES);
    return raw ? (JSON.parse(raw) as FavoriteRecord[]) : [];
  } catch {
    return [];
  }
}

export async function saveFavorites(items: FavoriteRecord[]): Promise<void> {
  try {
    await AsyncStorage.setItem(KEYS.FAVORITES, JSON.stringify(items));
  } catch {
    // ignore
  }
}

export async function loadFolders(): Promise<string[]> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.FOLDERS);
    const parsed = raw ? (JSON.parse(raw) as string[]) : [];
    return parsed.length > 0 ? parsed : DEFAULT_FOLDERS;
  } catch {
    return DEFAULT_FOLDERS;
  }
}

export async function saveFolders(folders: string[]): Promise<void> {
  try {
    await AsyncStorage.setItem(KEYS.FOLDERS, JSON.stringify(folders));
  } catch {
    // ignore
  }
}

export async function loadHistory(): Promise<HistoryEntry[]> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.HISTORY);
    return raw ? (JSON.parse(raw) as HistoryEntry[]) : [];
  } catch {
    return [];
  }
}

export async function saveHistory(entries: HistoryEntry[]): Promise<void> {
  try {
    await AsyncStorage.setItem(KEYS.HISTORY, JSON.stringify(entries.slice(0, 50)));
  } catch {
    // ignore
  }
}

export async function loadRecordings(): Promise<RecordingEntry[]> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.RECORDINGS);
    return raw ? (JSON.parse(raw) as RecordingEntry[]) : [];
  } catch {
    return [];
  }
}

export async function saveRecordings(items: RecordingEntry[]): Promise<void> {
  try {
    await AsyncStorage.setItem(KEYS.RECORDINGS, JSON.stringify(items.slice(0, 30)));
  } catch {
    // ignore
  }
}

export async function loadLastStation(): Promise<RadioStation | null> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.LAST_STATION);
    return raw ? (JSON.parse(raw) as RadioStation) : null;
  } catch {
    return null;
  }
}

export async function saveLastStation(station: RadioStation): Promise<void> {
  try {
    await AsyncStorage.setItem(KEYS.LAST_STATION, JSON.stringify(station));
  } catch {
    // ignore
  }
}

export async function loadImportedStations(): Promise<RadioStation[]> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.IMPORTED);
    return raw ? (JSON.parse(raw) as RadioStation[]) : [];
  } catch {
    return [];
  }
}

export async function saveImportedStations(stations: RadioStation[]): Promise<void> {
  try {
    await AsyncStorage.setItem(KEYS.IMPORTED, JSON.stringify(stations));
  } catch {
    // ignore
  }
}
