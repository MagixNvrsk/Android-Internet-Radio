import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { PlaybackStatus, RadioStation } from '../types/radio';
import { HiFiPalette } from '../theme/tokens';
import { Translations } from '../i18n/strings';
import { StationArtwork } from './StationArtwork';

interface MiniPlayerBarProps {
  station: RadioStation;
  status: PlaybackStatus;
  isRecording: boolean;
  sleepRemainingSec: number | null;
  palette: HiFiPalette;
  t: Translations;
  onExpand: () => void;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
}

export const MiniPlayerBar: React.FC<MiniPlayerBarProps> = ({
  station,
  status,
  isRecording,
  sleepRemainingSec,
  palette,
  t,
  onExpand,
  onTogglePlay,
  onPrev,
  onNext,
}) => {
  const isPlaying = status === 'playing';
  const isBuffering = status === 'buffering';

  const statusText = isBuffering
    ? t.buffering
    : isPlaying
      ? `${t.liveOnAir} · ${station.codec} ${station.bitrate} ${t.kbps}`
      : status === 'error'
        ? t.streamError
        : t.paused;

  return (
    <TouchableOpacity
      activeOpacity={0.9}
      onPress={onExpand}
      style={[
        styles.container,
        {
          backgroundColor: palette.miniPlayerBg,
          borderColor: isPlaying ? `${palette.accent}55` : palette.borderStrong,
        },
      ]}
    >
      <StationArtwork
        station={station}
        size={44}
        palette={palette}
        isPlaying={isPlaying}
      />

      <View style={styles.info}>
        <View style={styles.titleRow}>
          <Text
            style={[styles.title, { color: palette.textPrimary }]}
            numberOfLines={1}
          >
            {station.name}
          </Text>
          {isRecording && (
            <View style={[styles.recBadge, { backgroundColor: palette.crimsonSoft }]}>
              <View style={[styles.recDot, { backgroundColor: palette.crimson }]} />
              <Text style={[styles.recText, { color: palette.crimson }]}>REC</Text>
            </View>
          )}
          {sleepRemainingSec !== null && sleepRemainingSec > 0 && (
            <Ionicons
              name="moon"
              size={12}
              color={palette.accent}
              style={{ marginLeft: 4 }}
            />
          )}
        </View>
        <Text
          style={[
            styles.subtitle,
            {
              color: isPlaying
                ? palette.signal
                : status === 'error'
                  ? palette.crimson
                  : palette.textSecondary,
            },
          ]}
          numberOfLines={1}
        >
          {statusText}
        </Text>
      </View>

      <View style={styles.controls}>
        <TouchableOpacity
          onPress={onPrev}
          hitSlop={{ top: 10, bottom: 10, left: 6, right: 6 }}
          style={styles.iconBtn}
        >
          <Ionicons name="play-skip-back" size={18} color={palette.textSecondary} />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={onTogglePlay}
          activeOpacity={0.8}
          style={[
            styles.playBtn,
            {
              backgroundColor: palette.accent,
            },
          ]}
        >
          <Ionicons
            name={isPlaying || isBuffering ? 'pause' : 'play'}
            size={19}
            color={palette.accentText}
            style={!isPlaying && !isBuffering ? { marginLeft: 2 } : undefined}
          />
        </TouchableOpacity>

        <TouchableOpacity
          onPress={onNext}
          hitSlop={{ top: 10, bottom: 10, left: 6, right: 6 }}
          style={styles.iconBtn}
        >
          <Ionicons name="play-skip-forward" size={18} color={palette.textSecondary} />
        </TouchableOpacity>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    marginHorizontal: 12,
    marginBottom: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderRadius: 16,
    borderWidth: 1,
    gap: 11,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.28,
    shadowRadius: 12,
    elevation: 8,
  },
  info: {
    flex: 1,
    gap: 2,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
    flexShrink: 1,
  },
  subtitle: {
    fontSize: 11.5,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  recBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 5,
    gap: 3,
  },
  recDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
  },
  recText: {
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  controls: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  iconBtn: {
    width: 30,
    height: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playBtn: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
