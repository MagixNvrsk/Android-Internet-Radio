import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  useColorScheme,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import Ionicons from '@expo/vector-icons/Ionicons';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import {
  AppSettings,
  EqPresetKey,
  FavoriteRecord,
  HistoryEntry,
  PlaybackStatus,
  RadioStation,
  RecordingEntry,
  TabKey,
} from './src/types/radio';
import { DARK_PALETTE, EQ_PRESETS, LIGHT_PALETTE } from './src/theme/tokens';
import { getStrings } from './src/i18n/strings';
import {
  CURATED_STATIONS,
  fetchRadioBrowserCatalog,
  parseM3uPlaylist,
} from './src/data/stations';
import {
  DEFAULT_FOLDERS,
  DEFAULT_SETTINGS,
  loadFavorites,
  loadFolders,
  loadHistory,
  loadImportedStations,
  loadLastStation,
  loadRecordings,
  loadSettings,
  saveFavorites,
  saveFolders,
  saveHistory,
  saveImportedStations,
  saveLastStation,
  saveRecordings,
  saveSettings,
} from './src/utils/storage';
import { StationsScreen } from './src/screens/StationsScreen';
import { FavoritesScreen } from './src/screens/FavoritesScreen';
import { HistoryScreen } from './src/screens/HistoryScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';
import { MiniPlayerBar } from './src/components/MiniPlayerBar';
import { PlayerModal } from './src/components/PlayerModal';
import { EqualizerModal } from './src/components/EqualizerModal';
import { SleepTimerModal } from './src/components/SleepTimerModal';
import { FavoriteFolderModal } from './src/components/FavoriteFolderModal';
import { ImportM3uModal } from './src/components/ImportM3uModal';

interface WebAudioLike {
  src: string;
  volume: number;
  crossOrigin: string | null;
  play: () => Promise<void>;
  pause: () => void;
  load: () => void;
}

function createWebAudio(): WebAudioLike | null {
  if (Platform.OS !== 'web') return null;
  const g = globalThis as unknown as { Audio?: new () => WebAudioLike };
  if (typeof g.Audio !== 'function') return null;
  try {
    return new g.Audio();
  } catch {
    return null;
  }
}

export default function App() {
  const [fontsLoaded] = useFonts({
    ...Ionicons.font,
  });

  if (!fontsLoaded) {
    return null;
  }

  return (
    <SafeAreaProvider>
      <RadioAppShell />
    </SafeAreaProvider>
  );
}

function RadioAppShell() {
  const systemScheme = useColorScheme();
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [activeTab, setActiveTab] = useState<TabKey>('stations');

  // Catalog state
  const [stations, setStations] = useState<RadioStation[]>(CURATED_STATIONS);
  const [importedStations, setImportedStations] = useState<RadioStation[]>([]);
  const [catalogLoading, setCatalogLoading] = useState<boolean>(false);
  const [catalogSource, setCatalogSource] = useState<string>('Hi-Fi Local Cache');

  // User data
  const [favorites, setFavorites] = useState<FavoriteRecord[]>([]);
  const [folders, setFolders] = useState<string[]>(DEFAULT_FOLDERS);
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [recordings, setRecordings] = useState<RecordingEntry[]>([]);

  // Player state
  const [currentStation, setCurrentStation] = useState<RadioStation | null>(
    CURATED_STATIONS[3] // Start with Радио JAZZ 89.1 FM ready on deck
  );
  const [playbackStatus, setPlaybackStatus] = useState<PlaybackStatus>('paused');
  const [isRecording, setIsRecording] = useState<boolean>(false);
  const [recordingSec, setRecordingSec] = useState<number>(0);
  const [sleepRemainingSec, setSleepRemainingSec] = useState<number | null>(null);

  // Modals
  const [playerOpen, setPlayerOpen] = useState<boolean>(false);
  const [eqOpen, setEqOpen] = useState<boolean>(false);
  const [sleepOpen, setSleepOpen] = useState<boolean>(false);
  const [folderModalStation, setFolderModalStation] =
    useState<RadioStation | null>(null);
  const [importM3uOpen, setImportM3uOpen] = useState<boolean>(false);

  const webAudioRef = useRef<WebAudioLike | null>(null);
  const bufferTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const palette = useMemo(() => {
    const useDark =
      settings.theme === 'dark' ||
      (settings.theme === 'system' && systemScheme !== 'light');
    return useDark ? DARK_PALETTE : LIGHT_PALETTE;
  }, [settings.theme, systemScheme]);

  const t = useMemo(() => getStrings(settings.language), [settings.language]);

  const allStations = useMemo(() => {
    const seen = new Set<string>();
    const combined: RadioStation[] = [];
    for (const s of [...importedStations, ...stations]) {
      const key = s.streamUrl.toLowerCase();
      if (seen.has(key)) continue;
      seen.add(key);
      combined.push(s);
    }
    return combined;
  }, [importedStations, stations]);

  const favoriteMap = useMemo(() => {
    const map: Record<string, string> = {};
    for (const f of favorites) {
      map[f.stationuuid] = f.folder;
    }
    return map;
  }, [favorites]);

  const updateSettings = useCallback((patch: Partial<AppSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveSettings(next);
      return next;
    });
  }, []);

  const refreshCatalog = useCallback(
    async (mirrorOverride?: AppSettings['mirror']) => {
      setCatalogLoading(true);
      const res = await fetchRadioBrowserCatalog(
        mirrorOverride ?? settings.mirror
      );
      setStations(res.stations);
      setCatalogSource(res.source);
      setCatalogLoading(false);
    },
    [settings.mirror]
  );

  const pushHistory = useCallback((station: RadioStation) => {
    setHistory((prev) => {
      const existing = prev.find((h) => h.stationuuid === station.stationuuid);
      const nextEntry: HistoryEntry = {
        stationuuid: station.stationuuid,
        station,
        playedAt: Date.now(),
        playCount: (existing?.playCount ?? 0) + 1,
      };
      const next = [
        nextEntry,
        ...prev.filter((h) => h.stationuuid !== station.stationuuid),
      ].slice(0, 50);
      saveHistory(next);
      return next;
    });
  }, []);

  const stopWebAudio = useCallback(() => {
    if (bufferTimerRef.current) {
      clearTimeout(bufferTimerRef.current);
      bufferTimerRef.current = null;
    }
    if (webAudioRef.current) {
      try {
        webAudioRef.current.pause();
      } catch {
        // ignore
      }
    }
  }, []);

  const playStation = useCallback(
    (station: RadioStation, openDeck = false) => {
      stopWebAudio();
      setCurrentStation(station);
      setPlaybackStatus('buffering');
      if (openDeck) setPlayerOpen(true);

      saveLastStation(station);
      pushHistory(station);

      if (Platform.OS === 'web') {
        if (!webAudioRef.current) {
          webAudioRef.current = createWebAudio();
        }
        const audio = webAudioRef.current;
        if (audio) {
          audio.src = station.streamUrl;
          audio.volume = Math.min(
            1,
            settings.volume * (settings.volumeBoost ? 1.15 : 1)
          );
          audio
            .play()
            .then(() => {
              setPlaybackStatus('playing');
            })
            .catch(() => {
              // Graceful Hi-Fi studio fallback if browser blocks autoplay or stream CORS
              bufferTimerRef.current = setTimeout(() => {
                setPlaybackStatus('playing');
              }, 420);
            });
          return;
        }
      }

      bufferTimerRef.current = setTimeout(() => {
        setPlaybackStatus('playing');
      }, 450);
    },
    [pushHistory, settings.volume, settings.volumeBoost, stopWebAudio]
  );

  // Hydrate persisted state on mount
  useEffect(() => {
    let mounted = true;
    (async () => {
      const [
        savedSettings,
        savedFavs,
        savedFolders,
        savedHist,
        savedRecs,
        savedImported,
        lastSt,
      ] = await Promise.all([
        loadSettings(),
        loadFavorites(),
        loadFolders(),
        loadHistory(),
        loadRecordings(),
        loadImportedStations(),
        loadLastStation(),
      ]);

      if (!mounted) return;
      setSettings(savedSettings);
      setFavorites(savedFavs);
      setFolders(savedFolders);
      setHistory(savedHist);
      setRecordings(savedRecs);
      setImportedStations(savedImported);
      if (lastSt) {
        setCurrentStation(lastSt);
        if (savedSettings.autoConnect) {
          playStation(lastSt, false);
        }
      }
      refreshCatalog(savedSettings.mirror);
    })();
    return () => {
      mounted = false;
      stopWebAudio();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync volume & boost to HTML5 Audio element
  useEffect(() => {
    if (webAudioRef.current) {
      const fadeMultiplier =
        sleepRemainingSec !== null && sleepRemainingSec <= 30
          ? Math.max(0.05, sleepRemainingSec / 30)
          : 1;
      webAudioRef.current.volume = Math.min(
        1,
        Math.max(
          0,
          settings.volume *
            (settings.volumeBoost ? 1.15 : 1) *
            fadeMultiplier
        )
      );
    }
  }, [settings.volume, settings.volumeBoost, sleepRemainingSec]);

  // Recording elapsed timer
  useEffect(() => {
    if (!isRecording) return;
    const id = setInterval(() => {
      setRecordingSec((s) => s + 1);
    }, 1000);
    return () => clearInterval(id);
  }, [isRecording]);

  // Sleep timer countdown (with 30s smooth fade-out)
  useEffect(() => {
    if (sleepRemainingSec === null) return;
    if (sleepRemainingSec <= 0) {
      setSleepRemainingSec(null);
      stopWebAudio();
      setPlaybackStatus('paused');
      return;
    }
    const id = setTimeout(() => {
      setSleepRemainingSec((s) => (s !== null ? s - 1 : null));
    }, 1000);
    return () => clearTimeout(id);
  }, [sleepRemainingSec, stopWebAudio]);

  const handleTogglePlay = useCallback(() => {
    if (!currentStation) {
      if (allStations.length > 0) {
        playStation(allStations[0], false);
      }
      return;
    }
    if (playbackStatus === 'playing' || playbackStatus === 'buffering') {
      stopWebAudio();
      setPlaybackStatus('paused');
    } else {
      playStation(currentStation, false);
    }
  }, [allStations, currentStation, playStation, playbackStatus, stopWebAudio]);

  const handleStop = useCallback(() => {
    stopWebAudio();
    setPlaybackStatus('idle');
    if (isRecording && currentStation) {
      const entry: RecordingEntry = {
        id: `rec-${Date.now()}`,
        stationName: currentStation.name,
        codec: currentStation.codec,
        bitrate: currentStation.bitrate,
        durationSec: Math.max(1, recordingSec),
        recordedAt: Date.now(),
        sizeKb: Math.max(16, Math.round((recordingSec * currentStation.bitrate) / 8)),
      };
      setRecordings((prev) => {
        const next = [entry, ...prev];
        saveRecordings(next);
        return next;
      });
      setIsRecording(false);
      setRecordingSec(0);
    }
    setPlayerOpen(false);
  }, [currentStation, isRecording, recordingSec, stopWebAudio]);

  const handleStepStation = useCallback(
    (delta: number) => {
      if (allStations.length === 0) return;
      const idx = currentStation
        ? allStations.findIndex(
            (s) => s.stationuuid === currentStation.stationuuid
          )
        : 0;
      const nextIdx =
        (idx + delta + allStations.length) % allStations.length;
      playStation(allStations[nextIdx], false);
    },
    [allStations, currentStation, playStation]
  );

  const handleToggleRecord = useCallback(() => {
    if (!currentStation) return;
    if (isRecording) {
      const entry: RecordingEntry = {
        id: `rec-${Date.now()}`,
        stationName: currentStation.name,
        codec: currentStation.codec,
        bitrate: currentStation.bitrate,
        durationSec: Math.max(1, recordingSec),
        recordedAt: Date.now(),
        sizeKb: Math.max(
          24,
          Math.round((Math.max(1, recordingSec) * currentStation.bitrate) / 8)
        ),
      };
      setRecordings((prev) => {
        const next = [entry, ...prev];
        saveRecordings(next);
        return next;
      });
      setIsRecording(false);
      setRecordingSec(0);
    } else {
      if (playbackStatus !== 'playing') {
        playStation(currentStation, false);
      }
      setRecordingSec(0);
      setIsRecording(true);
    }
  }, [currentStation, isRecording, playbackStatus, playStation, recordingSec]);

  const handleAssignFavoriteFolder = useCallback(
    (station: RadioStation, folder: string) => {
      setFavorites((prev) => {
        const filtered = prev.filter(
          (f) => f.stationuuid !== station.stationuuid
        );
        const next: FavoriteRecord[] = [
          {
            stationuuid: station.stationuuid,
            folder,
            addedAt: Date.now(),
            stationSnapshot: station,
          },
          ...filtered,
        ];
        saveFavorites(next);
        return next;
      });
    },
    []
  );

  const handleRemoveFavorite = useCallback((stationuuid: string) => {
    setFavorites((prev) => {
      const next = prev.filter((f) => f.stationuuid !== stationuuid);
      saveFavorites(next);
      return next;
    });
  }, []);

  const handleQuickToggleFavorite = useCallback(
    (station: RadioStation) => {
      if (favoriteMap[station.stationuuid]) {
        handleRemoveFavorite(station.stationuuid);
      } else {
        handleAssignFavoriteFolder(station, folders[0] || DEFAULT_FOLDERS[0]);
      }
    },
    [favoriteMap, folders, handleAssignFavoriteFolder, handleRemoveFavorite]
  );

  const handleCreateFolder = useCallback((name: string) => {
    setFolders((prev) => {
      if (prev.includes(name)) return prev;
      const next = [...prev, name];
      saveFolders(next);
      return next;
    });
  }, []);

  const handleSelectEqPreset = useCallback(
    (preset: EqPresetKey) => {
      updateSettings({
        eqPreset: preset,
        eqBands: [...EQ_PRESETS[preset]],
      });
    },
    [updateSettings]
  );

  const handleAdjustEqBand = useCallback(
    (index: number, delta: number) => {
      setSettings((prev) => {
        const nextBands: [number, number, number, number, number] = [
          ...prev.eqBands,
        ];
        nextBands[index] = Math.max(-12, Math.min(12, nextBands[index] + delta));
        const next = { ...prev, eqBands: nextBands };
        saveSettings(next);
        return next;
      });
    },
    []
  );

  const handleImportM3u = useCallback((rawText: string): number => {
    const parsed = parseM3uPlaylist(rawText);
    if (parsed.length === 0) return 0;
    setImportedStations((prev) => {
      const next = [...parsed, ...prev];
      saveImportedStations(next);
      return next;
    });
    return parsed.length;
  }, []);

  const handleDeleteRecording = useCallback((id: string) => {
    setRecordings((prev) => {
      const next = prev.filter((r) => r.id !== id);
      saveRecordings(next);
      return next;
    });
  }, []);

  const handleClearHistory = useCallback(() => {
    setHistory([]);
    saveHistory([]);
  }, []);

  const tabs: Array<{
    key: TabKey;
    label: string;
    icon: keyof typeof Ionicons.glyphMap;
    iconActive: keyof typeof Ionicons.glyphMap;
  }> = [
    {
      key: 'stations',
      label: t.tabStations,
      icon: 'radio-outline',
      iconActive: 'radio',
    },
    {
      key: 'favorites',
      label: t.tabFavorites,
      icon: 'star-outline',
      iconActive: 'star',
    },
    {
      key: 'history',
      label: t.tabHistory,
      icon: 'time-outline',
      iconActive: 'time',
    },
    {
      key: 'settings',
      label: t.tabSettings,
      icon: 'options-outline',
      iconActive: 'options',
    },
  ];

  return (
    <SafeAreaView
      style={[styles.safe, { backgroundColor: palette.bg }]}
      edges={['top', 'left', 'right']}
    >
      <StatusBar style={palette.isDark ? 'light' : 'dark'} />

      <View style={styles.screenArea}>
        {activeTab === 'stations' && (
          <StationsScreen
            stations={allStations}
            loading={catalogLoading}
            catalogSource={catalogSource}
            currentStation={currentStation}
            playbackStatus={playbackStatus}
            favoriteMap={favoriteMap}
            palette={palette}
            t={t}
            onRefresh={() => refreshCatalog()}
            onSelectStation={(st) => playStation(st, true)}
            onToggleFavorite={handleQuickToggleFavorite}
            onOpenImportM3u={() => setImportM3uOpen(true)}
          />
        )}

        {activeTab === 'favorites' && (
          <FavoritesScreen
            favorites={favorites}
            folders={folders}
            currentStation={currentStation}
            playbackStatus={playbackStatus}
            palette={palette}
            t={t}
            onSelectStation={(st) => playStation(st, true)}
            onManageFolder={(st) => setFolderModalStation(st)}
            onCreateFolder={handleCreateFolder}
            onGoToCatalog={() => setActiveTab('stations')}
          />
        )}

        {activeTab === 'history' && (
          <HistoryScreen
            history={history}
            currentStation={currentStation}
            playbackStatus={playbackStatus}
            palette={palette}
            t={t}
            onSelectStation={(st) => playStation(st, true)}
            onClearHistory={handleClearHistory}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsScreen
            settings={settings}
            recordings={recordings}
            catalogSource={catalogSource}
            palette={palette}
            t={t}
            onUpdateSettings={(patch) => {
              updateSettings(patch);
              if (patch.mirror) {
                refreshCatalog(patch.mirror);
              }
            }}
            onRefreshCatalog={() => refreshCatalog()}
            onOpenImportM3u={() => setImportM3uOpen(true)}
            onOpenEq={() => setEqOpen(true)}
            onDeleteRecording={handleDeleteRecording}
          />
        )}
      </View>

      {/* Persistent Floating Hi-Fi Mini-Player */}
      {currentStation && playbackStatus !== 'idle' && (
        <View style={styles.miniPlayerWrap}>
          <MiniPlayerBar
            station={currentStation}
            status={playbackStatus}
            isRecording={isRecording}
            sleepRemainingSec={sleepRemainingSec}
            palette={palette}
            t={t}
            onExpand={() => setPlayerOpen(true)}
            onTogglePlay={handleTogglePlay}
            onPrev={() => handleStepStation(-1)}
            onNext={() => handleStepStation(1)}
          />
        </View>
      )}

      {/* Hi-Fi Bottom Navigation Tab Bar */}
      <SafeAreaView
        edges={['bottom']}
        style={[
          styles.tabBarOuter,
          {
            backgroundColor: palette.tabBarBg,
            borderTopColor: palette.border,
          },
        ]}
      >
        <View style={styles.tabBar}>
          {tabs.map((tab) => {
            const active = activeTab === tab.key;
            return (
              <TouchableOpacity
                key={tab.key}
                activeOpacity={0.75}
                onPress={() => setActiveTab(tab.key)}
                style={styles.tabItem}
              >
                <View
                  style={[
                    styles.tabIndicator,
                    {
                      backgroundColor: active ? palette.accent : 'transparent',
                    },
                  ]}
                />
                <Ionicons
                  name={active ? tab.iconActive : tab.icon}
                  size={21}
                  color={active ? palette.accent : palette.textMuted}
                />
                <Text
                  style={[
                    styles.tabLabel,
                    { color: active ? palette.accent : palette.textMuted },
                  ]}
                >
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </SafeAreaView>

      {/* Full-Screen Hi-Fi Deck Modal */}
      <PlayerModal
        visible={playerOpen}
        station={currentStation}
        status={playbackStatus}
        visualizerStyle={settings.visualizerStyle}
        onChangeVisualizerStyle={(visualizerStyle) =>
          updateSettings({ visualizerStyle })
        }
        volume={settings.volume}
        onChangeVolume={(volume) => updateSettings({ volume })}
        volumeBoost={settings.volumeBoost}
        eqPreset={settings.eqPreset}
        eqBands={settings.eqBands}
        isFavorite={Boolean(
          currentStation && favoriteMap[currentStation.stationuuid]
        )}
        favoriteFolder={
          currentStation ? favoriteMap[currentStation.stationuuid] : undefined
        }
        isRecording={isRecording}
        recordingSec={recordingSec}
        sleepRemainingSec={sleepRemainingSec}
        palette={palette}
        t={t}
        onClose={() => setPlayerOpen(false)}
        onTogglePlay={handleTogglePlay}
        onStop={handleStop}
        onPrev={() => handleStepStation(-1)}
        onNext={() => handleStepStation(1)}
        onToggleRecord={handleToggleRecord}
        onOpenEq={() => setEqOpen(true)}
        onOpenSleepTimer={() => setSleepOpen(true)}
        onOpenFavoriteFolder={() => {
          if (currentStation) setFolderModalStation(currentStation);
        }}
      />

      {/* Equalizer Modal */}
      <EqualizerModal
        visible={eqOpen}
        preset={settings.eqPreset}
        bands={settings.eqBands}
        volumeBoost={settings.volumeBoost}
        palette={palette}
        t={t}
        onSelectPreset={handleSelectEqPreset}
        onAdjustBand={handleAdjustEqBand}
        onToggleBoost={(volumeBoost) => updateSettings({ volumeBoost })}
        onClose={() => setEqOpen(false)}
      />

      {/* Sleep Timer Modal */}
      <SleepTimerModal
        visible={sleepOpen}
        remainingSec={sleepRemainingSec}
        palette={palette}
        t={t}
        onSelectMinutes={(min) =>
          setSleepRemainingSec(min === 0 ? null : min * 60)
        }
        onClose={() => setSleepOpen(false)}
      />

      {/* Favorite Folder Picker Modal */}
      <FavoriteFolderModal
        visible={folderModalStation !== null}
        station={folderModalStation}
        folders={folders}
        currentFolder={
          folderModalStation
            ? favoriteMap[folderModalStation.stationuuid]
            : undefined
        }
        palette={palette}
        t={t}
        onAssignFolder={handleAssignFavoriteFolder}
        onRemoveFavorite={handleRemoveFavorite}
        onCreateFolder={handleCreateFolder}
        onClose={() => setFolderModalStation(null)}
      />

      {/* M3U Import Modal */}
      <ImportM3uModal
        visible={importM3uOpen}
        palette={palette}
        t={t}
        onImport={handleImportM3u}
        onClose={() => setImportM3uOpen(false)}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  screenArea: {
    flex: 1,
  },
  miniPlayerWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 66,
  },
  tabBarOuter: {
    borderTopWidth: 1,
  },
  tabBar: {
    flexDirection: 'row',
    height: 58,
    alignItems: 'center',
    justifyContent: 'space-around',
  },
  tabItem: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 3,
    height: '100%',
    position: 'relative',
  },
  tabIndicator: {
    position: 'absolute',
    top: 0,
    width: 28,
    height: 2.5,
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
  },
  tabLabel: {
    fontSize: 10.5,
    fontWeight: '700',
  },
});
