import React from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from '@expo/vector-icons/Ionicons';
import {
  EqPresetKey,
  PlaybackStatus,
  RadioStation,
  VisualizerStyle,
} from '../types/radio';
import { HiFiPalette } from '../theme/tokens';
import { Translations } from '../i18n/strings';
import { StationArtwork } from './StationArtwork';
import { HiFiVisualizer } from './HiFiVisualizer';

interface PlayerModalProps {
  visible: boolean;
  station: RadioStation | null;
  status: PlaybackStatus;
  visualizerStyle: VisualizerStyle;
  onChangeVisualizerStyle: (style: VisualizerStyle) => void;
  volume: number;
  onChangeVolume: (v: number) => void;
  volumeBoost: boolean;
  eqPreset: EqPresetKey;
  eqBands: [number, number, number, number, number];
  isFavorite: boolean;
  favoriteFolder?: string;
  isRecording: boolean;
  recordingSec: number;
  sleepRemainingSec: number | null;
  palette: HiFiPalette;
  t: Translations;
  onClose: () => void;
  onTogglePlay: () => void;
  onStop: () => void;
  onPrev: () => void;
  onNext: () => void;
  onToggleRecord: () => void;
  onOpenEq: () => void;
  onOpenSleepTimer: () => void;
  onOpenFavoriteFolder: () => void;
}

function formatDuration(totalSec: number): string {
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

const VOLUME_STEPS = [0, 0.15, 0.3, 0.45, 0.6, 0.75, 0.88, 1];

export const PlayerModal: React.FC<PlayerModalProps> = ({
  visible,
  station,
  status,
  visualizerStyle,
  onChangeVisualizerStyle,
  volume,
  onChangeVolume,
  volumeBoost,
  eqPreset,
  eqBands,
  isFavorite,
  favoriteFolder,
  isRecording,
  recordingSec,
  sleepRemainingSec,
  palette,
  t,
  onClose,
  onTogglePlay,
  onStop,
  onPrev,
  onNext,
  onToggleRecord,
  onOpenEq,
  onOpenSleepTimer,
  onOpenFavoriteFolder,
}) => {
  if (!station) return null;

  const isPlaying = status === 'playing';
  const isBuffering = status === 'buffering';
  const isHttp = station.streamUrl.toLowerCase().startsWith('http://');
  const isLowBitrate = station.bitrate > 0 && station.bitrate < 96;

  return (
    <Modal
      visible={visible}
      animationType="slide"
      presentationStyle="pageSheet"
      onRequestClose={onClose}
    >
      <SafeAreaView style={[styles.safe, { backgroundColor: palette.bg }]}>
        {/* Top Hardware Header */}
        <View style={[styles.topBar, { borderBottomColor: palette.border }]}>
          <TouchableOpacity
            onPress={onClose}
            style={[
              styles.roundBtn,
              { backgroundColor: palette.surfaceElevated, borderColor: palette.border },
            ]}
          >
            <Ionicons name="chevron-down" size={22} color={palette.textPrimary} />
          </TouchableOpacity>

          <View style={styles.topCenter}>
            <View
              style={[
                styles.livePill,
                {
                  backgroundColor: isPlaying
                    ? palette.signalSoft
                    : isBuffering
                      ? palette.accentSoft
                      : palette.surfaceElevated,
                  borderColor: isPlaying
                    ? `${palette.signal}55`
                    : isBuffering
                      ? `${palette.accent}55`
                      : palette.border,
                },
              ]}
            >
              <View
                style={[
                  styles.led,
                  {
                    backgroundColor: isPlaying
                      ? palette.signal
                      : isBuffering
                        ? palette.accent
                        : palette.textMuted,
                  },
                ]}
              />
              <Text
                style={[
                  styles.livePillText,
                  {
                    color: isPlaying
                      ? palette.signal
                      : isBuffering
                        ? palette.accent
                        : palette.textSecondary,
                  },
                ]}
              >
                {isBuffering
                  ? t.buffering
                  : isPlaying
                    ? t.liveOnAir
                    : status === 'error'
                      ? t.streamError
                      : t.paused}
              </Text>
            </View>

            {isRecording && (
              <View style={[styles.recChip, { backgroundColor: palette.crimsonSoft }]}>
                <View style={[styles.led, { backgroundColor: palette.crimson }]} />
                <Text style={[styles.recChipText, { color: palette.crimson }]}>
                  REC {formatDuration(recordingSec)}
                </Text>
              </View>
            )}
          </View>

          <TouchableOpacity
            onPress={onOpenFavoriteFolder}
            style={[
              styles.roundBtn,
              {
                backgroundColor: isFavorite
                  ? palette.accentSoft
                  : palette.surfaceElevated,
                borderColor: isFavorite ? palette.accent : palette.border,
              },
            ]}
          >
            <Ionicons
              name={isFavorite ? 'star' : 'star-outline'}
              size={20}
              color={isFavorite ? palette.accent : palette.textPrimary}
            />
          </TouchableOpacity>
        </View>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Station Identity Card */}
          <View
            style={[
              styles.identityCard,
              {
                backgroundColor: palette.surface,
                borderColor: palette.border,
              },
            ]}
          >
            <StationArtwork
              station={station}
              size={72}
              palette={palette}
              isPlaying={isPlaying}
            />
            <View style={styles.identityInfo}>
              <Text
                style={[styles.stationName, { color: palette.textPrimary }]}
                numberOfLines={2}
              >
                {station.name}
              </Text>
              <Text
                style={[styles.stationTags, { color: palette.textSecondary }]}
                numberOfLines={1}
              >
                {station.tags || station.country}
              </Text>
              <View style={styles.specRow}>
                <View
                  style={[
                    styles.specBadge,
                    { backgroundColor: palette.accentSoft },
                  ]}
                >
                  <Text style={[styles.specText, { color: palette.accent }]}>
                    {station.codec}
                  </Text>
                </View>
                <View
                  style={[
                    styles.specBadge,
                    { backgroundColor: palette.surfaceElevated },
                  ]}
                >
                  <Text style={[styles.specText, { color: palette.textPrimary }]}>
                    {station.bitrate} {t.kbps}
                  </Text>
                </View>
                <View
                  style={[
                    styles.specBadge,
                    {
                      backgroundColor: isHttp
                        ? palette.warningSoft
                        : palette.signalSoft,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.specText,
                      { color: isHttp ? palette.warning : palette.signal },
                    ]}
                  >
                    {isHttp ? 'HTTP' : 'HTTPS'}
                  </Text>
                </View>
                {favoriteFolder && (
                  <View
                    style={[
                      styles.specBadge,
                      { backgroundColor: palette.surfaceElevated },
                    ]}
                  >
                    <Text
                      style={[styles.specText, { color: palette.textSecondary }]}
                      numberOfLines={1}
                    >
                      {favoriteFolder}
                    </Text>
                  </View>
                )}
              </View>
            </View>
          </View>

          {/* Safety / Quality Banners */}
          {isHttp && (
            <View
              style={[
                styles.warningBanner,
                {
                  backgroundColor: palette.warningSoft,
                  borderColor: `${palette.warning}44`,
                },
              ]}
            >
              <Ionicons name="shield-outline" size={16} color={palette.warning} />
              <Text style={[styles.warningText, { color: palette.warning }]}>
                {t.httpWarning}
              </Text>
            </View>
          )}
          {isLowBitrate && (
            <View
              style={[
                styles.warningBanner,
                {
                  backgroundColor: palette.warningSoft,
                  borderColor: `${palette.warning}44`,
                },
              ]}
            >
              <Ionicons name="analytics-outline" size={16} color={palette.warning} />
              <Text style={[styles.warningText, { color: palette.warning }]}>
                {t.lowBitrateWarning}
              </Text>
            </View>
          )}

          {/* OLED Visualizer + VU Meter */}
          <HiFiVisualizer
            styleMode={visualizerStyle}
            onChangeMode={onChangeVisualizerStyle}
            isPlaying={isPlaying}
            isBuffering={isBuffering}
            volume={volume}
            volumeBoost={volumeBoost}
            eqBands={eqBands}
            palette={palette}
            t={t}
          />

          {/* Precision Transport Controls */}
          <View
            style={[
              styles.transportDeck,
              {
                backgroundColor: palette.surface,
                borderColor: palette.border,
              },
            ]}
          >
            <View style={styles.transportRow}>
              <TouchableOpacity
                onPress={onStop}
                style={[
                  styles.sideTransportBtn,
                  {
                    backgroundColor: palette.surfaceElevated,
                    borderColor: palette.border,
                  },
                ]}
              >
                <Ionicons name="stop" size={18} color={palette.textSecondary} />
              </TouchableOpacity>

              <TouchableOpacity
                onPress={onPrev}
                style={[
                  styles.stepTransportBtn,
                  {
                    backgroundColor: palette.surfaceElevated,
                    borderColor: palette.borderStrong,
                  },
                ]}
              >
                <Ionicons
                  name="play-skip-back"
                  size={24}
                  color={palette.textPrimary}
                />
              </TouchableOpacity>

              <TouchableOpacity
                onPress={onTogglePlay}
                activeOpacity={0.85}
                style={[
                  styles.heroPlayBtn,
                  {
                    backgroundColor: palette.accent,
                    shadowColor: palette.accent,
                  },
                ]}
              >
                <Ionicons
                  name={isPlaying || isBuffering ? 'pause' : 'play'}
                  size={34}
                  color={palette.accentText}
                  style={!isPlaying && !isBuffering ? { marginLeft: 4 } : undefined}
                />
              </TouchableOpacity>

              <TouchableOpacity
                onPress={onNext}
                style={[
                  styles.stepTransportBtn,
                  {
                    backgroundColor: palette.surfaceElevated,
                    borderColor: palette.borderStrong,
                  },
                ]}
              >
                <Ionicons
                  name="play-skip-forward"
                  size={24}
                  color={palette.textPrimary}
                />
              </TouchableOpacity>

              <TouchableOpacity
                onPress={() => onChangeVolume(volume > 0 ? 0 : 0.8)}
                style={[
                  styles.sideTransportBtn,
                  {
                    backgroundColor: palette.surfaceElevated,
                    borderColor: palette.border,
                  },
                ]}
              >
                <Ionicons
                  name={
                    volume === 0
                      ? 'volume-mute'
                      : volume < 0.5
                        ? 'volume-low'
                        : 'volume-high'
                  }
                  size={18}
                  color={volume === 0 ? palette.crimson : palette.textSecondary}
                />
              </TouchableOpacity>
            </View>

            {/* Segmented Hi-Fi Volume Attenuator */}
            <View style={styles.volumeRow}>
              <Text
                style={[styles.volumeLabel, { color: palette.textMuted }]}
                numberOfLines={1}
              >
                {t.volume.toUpperCase()}
              </Text>
              <View style={styles.volumeSteps}>
                {VOLUME_STEPS.map((step, idx) => {
                  const active = volume >= step && (step > 0 || volume === 0);
                  const lit = step > 0 && volume >= step - 0.04;
                  return (
                    <TouchableOpacity
                      key={idx}
                      onPress={() => onChangeVolume(step)}
                      activeOpacity={0.7}
                      style={styles.volumeTapZone}
                    >
                      <View
                        style={[
                          styles.volumeSegment,
                          {
                            height: 6 + idx * 1.6,
                            backgroundColor: lit
                              ? idx >= 6
                                ? palette.accent
                                : palette.signal
                              : active && step === 0
                                ? palette.crimson
                                : palette.borderStrong,
                          },
                        ]}
                      />
                    </TouchableOpacity>
                  );
                })}
              </View>
              <Text style={[styles.volumePct, { color: palette.textPrimary }]}>
                {Math.round(volume * 100)}%
              </Text>
            </View>
          </View>

          {/* 4 Hi-Fi Feature Tiles */}
          <View style={styles.toolsGrid}>
            <TouchableOpacity
              onPress={onOpenEq}
              style={[
                styles.toolTile,
                {
                  backgroundColor:
                    eqPreset !== 'normal' || volumeBoost
                      ? palette.accentSoft
                      : palette.surface,
                  borderColor:
                    eqPreset !== 'normal' || volumeBoost
                      ? palette.accent
                      : palette.border,
                },
              ]}
            >
              <Ionicons
                name="options"
                size={20}
                color={
                  eqPreset !== 'normal' || volumeBoost
                    ? palette.accent
                    : palette.textPrimary
                }
              />
              <Text
                style={[styles.toolTitle, { color: palette.textPrimary }]}
                numberOfLines={1}
              >
                {t.equalizer}
              </Text>
              <Text
                style={[styles.toolSub, { color: palette.textSecondary }]}
                numberOfLines={1}
              >
                {t.eqPresets[eqPreset]}
                {volumeBoost ? ' · +4dB' : ''}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={onOpenSleepTimer}
              style={[
                styles.toolTile,
                {
                  backgroundColor:
                    sleepRemainingSec !== null
                      ? palette.accentSoft
                      : palette.surface,
                  borderColor:
                    sleepRemainingSec !== null ? palette.accent : palette.border,
                },
              ]}
            >
              <Ionicons
                name="moon-outline"
                size={20}
                color={
                  sleepRemainingSec !== null
                    ? palette.accent
                    : palette.textPrimary
                }
              />
              <Text
                style={[styles.toolTitle, { color: palette.textPrimary }]}
                numberOfLines={1}
              >
                {t.sleepTimer}
              </Text>
              <Text
                style={[
                  styles.toolSub,
                  {
                    color:
                      sleepRemainingSec !== null
                        ? palette.accent
                        : palette.textSecondary,
                  },
                ]}
                numberOfLines={1}
              >
                {sleepRemainingSec !== null
                  ? formatDuration(sleepRemainingSec)
                  : t.sleepTimerOff}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={onToggleRecord}
              style={[
                styles.toolTile,
                {
                  backgroundColor: isRecording
                    ? palette.crimsonSoft
                    : palette.surface,
                  borderColor: isRecording ? palette.crimson : palette.border,
                },
              ]}
            >
              <Ionicons
                name={isRecording ? 'stop-circle' : 'radio-button-on'}
                size={20}
                color={isRecording ? palette.crimson : palette.textPrimary}
              />
              <Text
                style={[
                  styles.toolTitle,
                  { color: isRecording ? palette.crimson : palette.textPrimary },
                ]}
                numberOfLines={1}
              >
                {isRecording ? t.recordStop : t.recordStart}
              </Text>
              <Text
                style={[styles.toolSub, { color: palette.textSecondary }]}
                numberOfLines={1}
              >
                {isRecording ? formatDuration(recordingSec) : station.codec}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={onOpenFavoriteFolder}
              style={[
                styles.toolTile,
                {
                  backgroundColor: isFavorite
                    ? palette.accentSoft
                    : palette.surface,
                  borderColor: isFavorite ? palette.accent : palette.border,
                },
              ]}
            >
              <Ionicons
                name="folder-outline"
                size={20}
                color={isFavorite ? palette.accent : palette.textPrimary}
              />
              <Text
                style={[styles.toolTitle, { color: palette.textPrimary }]}
                numberOfLines={1}
              >
                {t.folderAction}
              </Text>
              <Text
                style={[styles.toolSub, { color: palette.textSecondary }]}
                numberOfLines={1}
              >
                {favoriteFolder || t.favorite}
              </Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </SafeAreaView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  safe: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
  },
  roundBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  topCenter: {
    alignItems: 'center',
    gap: 4,
  },
  livePill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: 999,
    borderWidth: 1,
    gap: 6,
  },
  led: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  livePillText: {
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.9,
  },
  recChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 999,
    gap: 5,
  },
  recChipText: {
    fontSize: 10,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  scrollContent: {
    padding: 16,
    gap: 14,
    paddingBottom: 32,
  },
  identityCard: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 14,
    borderRadius: 18,
    borderWidth: 1,
    gap: 14,
  },
  identityInfo: {
    flex: 1,
    gap: 5,
  },
  stationName: {
    fontSize: 19,
    fontWeight: '800',
    letterSpacing: -0.2,
  },
  stationTags: {
    fontSize: 12.5,
  },
  specRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 2,
  },
  specBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  specText: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 0.4,
    fontVariant: ['tabular-nums'],
  },
  warningBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 9,
    borderRadius: 12,
    borderWidth: 1,
    gap: 8,
  },
  warningText: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
  },
  transportDeck: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    gap: 16,
  },
  transportRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 4,
  },
  sideTransportBtn: {
    width: 42,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stepTransportBtn: {
    width: 52,
    height: 52,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroPlayBtn: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: 'center',
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.4,
    shadowRadius: 14,
    elevation: 10,
  },
  volumeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  volumeLabel: {
    fontSize: 10,
    fontWeight: '800',
    letterSpacing: 0.7,
    minWidth: 76,
  },
  volumeSteps: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 24,
    gap: 4,
  },
  volumeTapZone: {
    flex: 1,
    height: 28,
    justifyContent: 'flex-end',
    paddingBottom: 2,
  },
  volumeSegment: {
    width: '100%',
    borderRadius: 3,
  },
  volumePct: {
    width: 38,
    textAlign: 'right',
    fontSize: 12,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  toolsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  toolTile: {
    width: '48.2%',
    borderRadius: 16,
    borderWidth: 1,
    padding: 13,
    gap: 4,
  },
  toolTitle: {
    fontSize: 13.5,
    fontWeight: '700',
    marginTop: 2,
  },
  toolSub: {
    fontSize: 11.5,
    fontVariant: ['tabular-nums'],
  },
});
