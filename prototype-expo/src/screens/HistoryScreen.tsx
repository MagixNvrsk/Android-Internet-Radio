import React from 'react';
import {
  FlatList,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { HistoryEntry, PlaybackStatus, RadioStation } from '../types/radio';
import { HiFiPalette } from '../theme/tokens';
import { Translations } from '../i18n/strings';
import { StationArtwork } from '../components/StationArtwork';

interface HistoryScreenProps {
  history: HistoryEntry[];
  currentStation: RadioStation | null;
  playbackStatus: PlaybackStatus;
  palette: HiFiPalette;
  t: Translations;
  onSelectStation: (station: RadioStation) => void;
  onClearHistory: () => void;
}

function formatRelativeTime(timestamp: number, t: Translations): string {
  const diffMin = Math.floor((Date.now() - timestamp) / 60000);
  if (diffMin < 1) return t.justNow;
  if (diffMin < 60) return t.minutesAgo(diffMin);
  const diffHrs = Math.floor(diffMin / 60);
  if (diffHrs < 24) return t.hoursAgo(diffHrs);
  const d = new Date(timestamp);
  return `${String(d.getDate()).padStart(2, '0')}.${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export const HistoryScreen: React.FC<HistoryScreenProps> = ({
  history,
  currentStation,
  playbackStatus,
  palette,
  t,
  onSelectStation,
  onClearHistory,
}) => {
  return (
    <View style={styles.root}>
      <View style={styles.header}>
        <View>
          <Text style={[styles.title, { color: palette.textPrimary }]}>
            {t.historyTitle}
          </Text>
          <Text style={[styles.sub, { color: palette.textMuted }]}>
            {history.length} / 50
          </Text>
        </View>
        {history.length > 0 && (
          <TouchableOpacity
            onPress={onClearHistory}
            style={[
              styles.clearBtn,
              {
                backgroundColor: palette.crimsonSoft,
                borderColor: `${palette.crimson}44`,
              },
            ]}
          >
            <Ionicons name="trash-outline" size={14} color={palette.crimson} />
            <Text style={[styles.clearText, { color: palette.crimson }]}>
              {t.clearHistory}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      <FlatList
        data={history}
        keyExtractor={(item) => `${item.stationuuid}-${item.playedAt}`}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => {
          const isCurrent =
            currentStation?.stationuuid === item.station.stationuuid;
          const isPlaying = isCurrent && playbackStatus === 'playing';
          return (
            <TouchableOpacity
              activeOpacity={0.82}
              onPress={() => onSelectStation(item.station)}
              style={[
                styles.row,
                {
                  backgroundColor: isCurrent
                    ? palette.surfaceElevated
                    : palette.surface,
                  borderColor: isCurrent ? palette.accent : palette.border,
                },
              ]}
            >
              <StationArtwork
                station={item.station}
                size={46}
                palette={palette}
                isPlaying={isPlaying}
              />
              <View style={styles.info}>
                <Text
                  style={[
                    styles.name,
                    { color: isCurrent ? palette.accent : palette.textPrimary },
                  ]}
                  numberOfLines={1}
                >
                  {item.station.name}
                </Text>
                <Text
                  style={[styles.meta, { color: palette.textSecondary }]}
                  numberOfLines={1}
                >
                  {formatRelativeTime(item.playedAt, t)} ·{' '}
                  {t.playsCount(item.playCount)} · {item.station.bitrate}{' '}
                  {t.kbps}
                </Text>
              </View>
              <Ionicons
                name={isPlaying ? 'volume-high' : 'play-circle-outline'}
                size={24}
                color={isPlaying ? palette.signal : palette.textMuted}
              />
            </TouchableOpacity>
          );
        }}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Ionicons name="time-outline" size={44} color={palette.textMuted} />
            <Text style={[styles.emptyTitle, { color: palette.textPrimary }]}>
              {t.historyEmpty}
            </Text>
            <Text style={[styles.emptySub, { color: palette.textSecondary }]}>
              {t.historyEmptySub}
            </Text>
          </View>
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
    paddingTop: 10,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginBottom: 12,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  sub: {
    fontSize: 11.5,
    fontWeight: '600',
    marginTop: 2,
    fontVariant: ['tabular-nums'],
  },
  clearBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    gap: 5,
  },
  clearText: {
    fontSize: 12,
    fontWeight: '700',
  },
  listContent: {
    paddingHorizontal: 14,
    paddingBottom: 110,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 11,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 9,
    gap: 12,
  },
  info: {
    flex: 1,
    gap: 3,
  },
  name: {
    fontSize: 15,
    fontWeight: '700',
  },
  meta: {
    fontSize: 12,
    fontVariant: ['tabular-nums'],
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 72,
    paddingHorizontal: 28,
    gap: 10,
  },
  emptyTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  emptySub: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
});
