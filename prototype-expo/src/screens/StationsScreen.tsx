import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { PlaybackStatus, RadioStation, SortMode } from '../types/radio';
import { HiFiPalette } from '../theme/tokens';
import { Translations } from '../i18n/strings';
import { StationArtwork } from '../components/StationArtwork';

interface StationsScreenProps {
  stations: RadioStation[];
  loading: boolean;
  catalogSource: string;
  currentStation: RadioStation | null;
  playbackStatus: PlaybackStatus;
  favoriteMap: Record<string, string>;
  palette: HiFiPalette;
  t: Translations;
  onRefresh: () => void;
  onSelectStation: (station: RadioStation) => void;
  onToggleFavorite: (station: RadioStation) => void;
  onOpenImportM3u: () => void;
}

type GenreKey =
  | 'all'
  | 'pop'
  | 'rock'
  | 'jazz'
  | 'electronic'
  | 'classical'
  | 'retro'
  | 'news';

const GENRE_KEYWORDS: Record<Exclude<GenreKey, 'all'>, string[]> = {
  pop: ['pop', 'hit', 'top 40', 'russian'],
  rock: ['rock', 'metal', 'indie', 'punk', 'alternative', 'grunge'],
  jazz: ['jazz', 'lounge', 'chill', 'acoustic', 'relax'],
  electronic: ['electronic', 'dance', 'club', 'house', 'chillout', 'ambient', 'deep'],
  classical: ['classical', 'classic', 'symphony', 'piano', 'opera', 'instrumental'],
  retro: ['retro', '80s', '90s', '70s', 'disco', 'golden', 'oldies'],
  news: ['news', 'talk', 'business', 'culture', 'analytics'],
};

const GENRE_KEYS: GenreKey[] = [
  'all',
  'pop',
  'rock',
  'jazz',
  'electronic',
  'classical',
  'retro',
  'news',
];

const SORT_KEYS: SortMode[] = ['popular', 'alphabet', 'genre'];

export const StationsScreen: React.FC<StationsScreenProps> = ({
  stations,
  loading,
  catalogSource,
  currentStation,
  playbackStatus,
  favoriteMap,
  palette,
  t,
  onRefresh,
  onSelectStation,
  onToggleFavorite,
  onOpenImportM3u,
}) => {
  const [query, setQuery] = useState('');
  const [genre, setGenre] = useState<GenreKey>('all');
  const [sortMode, setSortMode] = useState<SortMode>('popular');

  const hiFiPicks = useMemo(
    () =>
      stations
        .filter((s) => s.bitrate >= 192)
        .sort((a, b) => b.bitrate - a.bitrate || b.clickcount - a.clickcount)
        .slice(0, 6),
    [stations]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = stations.filter((s) => {
      const hay = `${s.name} ${s.tags} ${s.groupTitle || ''} ${s.codec}`.toLowerCase();
      if (q && !hay.includes(q)) return false;
      if (genre !== 'all') {
        const keywords = GENRE_KEYWORDS[genre];
        return keywords.some((kw) => hay.includes(kw));
      }
      return true;
    });

    if (sortMode === 'alphabet') {
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    if (sortMode === 'genre') {
      return [...list].sort((a, b) =>
        (a.groupTitle || a.tags).localeCompare(b.groupTitle || b.tags)
      );
    }
    return [...list].sort((a, b) => b.clickcount - a.clickcount);
  }, [stations, query, genre, sortMode]);

  const renderHeader = () => (
    <View style={styles.headerContainer}>
      {/* Brand Bar */}
      <View style={styles.brandRow}>
        <View style={styles.brandLeft}>
          <View
            style={[
              styles.brandBadge,
              { backgroundColor: palette.accentSoft, borderColor: `${palette.accent}55` },
            ]}
          >
            <Ionicons name="radio" size={18} color={palette.accent} />
          </View>
          <View>
            <Text style={[styles.brandTitle, { color: palette.textPrimary }]}>
              {t.appName}
            </Text>
            <Text style={[styles.brandSub, { color: palette.textMuted }]}>
              {t.brandSubtitle}
            </Text>
          </View>
        </View>

        <TouchableOpacity
          onPress={onOpenImportM3u}
          activeOpacity={0.8}
          style={[
            styles.importChip,
            {
              backgroundColor: palette.surface,
              borderColor: palette.borderStrong,
            },
          ]}
        >
          <Ionicons name="add-circle-outline" size={16} color={palette.accent} />
          <Text style={[styles.importChipText, { color: palette.textPrimary }]}>
            M3U
          </Text>
        </TouchableOpacity>
      </View>

      {/* Catalog Source Status */}
      <View style={styles.statusRow}>
        <View style={[styles.statusDot, { backgroundColor: palette.signal }]} />
        <Text style={[styles.statusText, { color: palette.textSecondary }]}>
          {loading
            ? t.loadingStations
            : t.catalogLoaded(stations.length, catalogSource)}
        </Text>
      </View>

      {/* Search Bar */}
      <View
        style={[
          styles.searchBox,
          {
            backgroundColor: palette.surface,
            borderColor: palette.borderStrong,
          },
        ]}
      >
        <Ionicons name="search" size={18} color={palette.textMuted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder={t.searchPlaceholder}
          placeholderTextColor={palette.textMuted}
          returnKeyType="search"
          style={[styles.searchInput, { color: palette.textPrimary }]}
        />
        {query.length > 0 && (
          <TouchableOpacity onPress={() => setQuery('')}>
            <Ionicons name="close-circle" size={18} color={palette.textMuted} />
          </TouchableOpacity>
        )}
      </View>

      {/* Genre Chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.genreRow}
      >
        {GENRE_KEYS.map((key) => {
          const active = genre === key;
          return (
            <TouchableOpacity
              key={key}
              onPress={() => setGenre(key)}
              style={[
                styles.genreChip,
                {
                  backgroundColor: active ? palette.accent : palette.surface,
                  borderColor: active ? palette.accent : palette.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.genreChipText,
                  {
                    color: active ? palette.accentText : palette.textSecondary,
                  },
                ]}
              >
                {t.genres[key]}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Hi-Fi High-Bitrate Featured Shelf (shown when no search query & genre is all) */}
      {query.length === 0 && genre === 'all' && hiFiPicks.length > 0 && (
        <View style={styles.featuredSection}>
          <Text style={[styles.sectionLabel, { color: palette.textMuted }]}>
            {t.featuredTitle.toUpperCase()}
          </Text>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.featuredRow}
          >
            {hiFiPicks.map((st) => {
              const isCurrent = currentStation?.stationuuid === st.stationuuid;
              const isPlaying = isCurrent && playbackStatus === 'playing';
              return (
                <TouchableOpacity
                  key={st.stationuuid}
                  activeOpacity={0.85}
                  onPress={() => onSelectStation(st)}
                  style={[
                    styles.featuredCard,
                    {
                      backgroundColor: palette.surface,
                      borderColor: isCurrent ? palette.accent : palette.border,
                    },
                  ]}
                >
                  <View style={styles.featuredTop}>
                    <StationArtwork
                      station={st}
                      size={44}
                      palette={palette}
                      isPlaying={isPlaying}
                    />
                    <View
                      style={[
                        styles.bitratePill,
                        { backgroundColor: palette.signalSoft },
                      ]}
                    >
                      <Text
                        style={[styles.bitratePillText, { color: palette.signal }]}
                      >
                        {st.bitrate}k
                      </Text>
                    </View>
                  </View>
                  <Text
                    style={[styles.featuredName, { color: palette.textPrimary }]}
                    numberOfLines={1}
                  >
                    {st.name}
                  </Text>
                  <Text
                    style={[styles.featuredSub, { color: palette.textMuted }]}
                    numberOfLines={1}
                  >
                    {st.codec} · {st.groupTitle || 'Hi-Fi'}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>
        </View>
      )}

      {/* Sort Bar & Count */}
      <View style={styles.sortHeader}>
        <Text style={[styles.sectionLabel, { color: palette.textMuted }]}>
          {t.allStationsTitle.toUpperCase()} ({filtered.length})
        </Text>
        <View style={styles.sortPills}>
          {SORT_KEYS.map((mode) => {
            const active = sortMode === mode;
            return (
              <TouchableOpacity
                key={mode}
                onPress={() => setSortMode(mode)}
                style={[
                  styles.sortPill,
                  {
                    backgroundColor: active
                      ? palette.accentSoft
                      : 'transparent',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.sortPillText,
                    { color: active ? palette.accent : palette.textMuted },
                  ]}
                >
                  {t.sortModes[mode]}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>
    </View>
  );

  const renderItem = ({ item }: { item: RadioStation }) => {
    const isCurrent = currentStation?.stationuuid === item.stationuuid;
    const isPlaying = isCurrent && playbackStatus === 'playing';
    const isFav = Boolean(favoriteMap[item.stationuuid]);
    const isHttp = item.streamUrl.toLowerCase().startsWith('http://');

    return (
      <TouchableOpacity
        activeOpacity={0.82}
        onPress={() => onSelectStation(item)}
        style={[
          styles.stationRow,
          {
            backgroundColor: isCurrent
              ? palette.surfaceElevated
              : palette.surface,
            borderColor: isCurrent ? `${palette.accent}88` : palette.border,
          },
        ]}
      >
        <StationArtwork
          station={item}
          size={48}
          palette={palette}
          isPlaying={isPlaying}
        />

        <View style={styles.stationInfo}>
          <View style={styles.stationNameRow}>
            <Text
              style={[
                styles.stationName,
                { color: isCurrent ? palette.accent : palette.textPrimary },
              ]}
              numberOfLines={1}
            >
              {item.name}
            </Text>
            {item.isImported && (
              <View
                style={[
                  styles.m3uTag,
                  { backgroundColor: palette.accentSoft },
                ]}
              >
                <Text style={[styles.m3uTagText, { color: palette.accent }]}>
                  M3U
                </Text>
              </View>
            )}
          </View>

          <Text
            style={[styles.stationTags, { color: palette.textSecondary }]}
            numberOfLines={1}
          >
            {item.tags || item.country}
          </Text>

          <View style={styles.metaStrip}>
            <Text style={[styles.metaTech, { color: palette.textMuted }]}>
              {item.codec} · {item.bitrate} {t.kbps}
            </Text>
            {isHttp && (
              <Ionicons
                name="warning-outline"
                size={12}
                color={palette.warning}
                style={{ marginLeft: 4 }}
              />
            )}
          </View>
        </View>

        <TouchableOpacity
          onPress={() => onToggleFavorite(item)}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          style={styles.favBtn}
        >
          <Ionicons
            name={isFav ? 'star' : 'star-outline'}
            size={20}
            color={isFav ? palette.accent : palette.textMuted}
          />
        </TouchableOpacity>
      </TouchableOpacity>
    );
  };

  return (
    <FlatList
      data={filtered}
      keyExtractor={(item) => item.stationuuid}
      renderItem={renderItem}
      ListHeaderComponent={renderHeader}
      contentContainerStyle={styles.listContent}
      showsVerticalScrollIndicator={false}
      refreshControl={
        <RefreshControl
          refreshing={loading}
          onRefresh={onRefresh}
          tintColor={palette.accent}
          colors={[palette.accent]}
        />
      }
      ListEmptyComponent={
        loading ? (
          <View style={styles.emptyBox}>
            <ActivityIndicator size="large" color={palette.accent} />
            <Text style={[styles.emptyTitle, { color: palette.textSecondary }]}>
              {t.loadingStations}
            </Text>
          </View>
        ) : (
          <View style={styles.emptyBox}>
            <Ionicons
              name="radio-outline"
              size={42}
              color={palette.textMuted}
            />
            <Text style={[styles.emptyTitle, { color: palette.textPrimary }]}>
              {t.emptyStations}
            </Text>
            <Text style={[styles.emptySub, { color: palette.textSecondary }]}>
              {t.emptyStationsSub}
            </Text>
            <TouchableOpacity
              onPress={() => {
                setQuery('');
                setGenre('all');
              }}
              style={[styles.resetBtn, { backgroundColor: palette.accent }]}
            >
              <Text style={[styles.resetBtnText, { color: palette.accentText }]}>
                {t.resetFilters}
              </Text>
            </TouchableOpacity>
          </View>
        )
      }
    />
  );
};

const styles = StyleSheet.create({
  listContent: {
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 110,
  },
  headerContainer: {
    gap: 12,
    marginBottom: 10,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brandLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  brandBadge: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandTitle: {
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  brandSub: {
    fontSize: 9.5,
    fontWeight: '700',
    letterSpacing: 1.2,
  },
  importChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 11,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    gap: 5,
  },
  importChipText: {
    fontSize: 12,
    fontWeight: '800',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusText: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  searchBox: {
    flexDirection: 'row',
    alignItems: 'center',
    height: 44,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 12,
    gap: 8,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    height: '100%',
  },
  genreRow: {
    gap: 7,
    paddingVertical: 2,
  },
  genreChip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  genreChipText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  featuredSection: {
    gap: 8,
    marginTop: 2,
  },
  sectionLabel: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 1,
  },
  featuredRow: {
    gap: 10,
    paddingVertical: 2,
  },
  featuredCard: {
    width: 148,
    borderRadius: 16,
    borderWidth: 1,
    padding: 11,
    gap: 8,
  },
  featuredTop: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  bitratePill: {
    paddingHorizontal: 6,
    paddingVertical: 2.5,
    borderRadius: 6,
  },
  bitratePillText: {
    fontSize: 10,
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  featuredName: {
    fontSize: 13.5,
    fontWeight: '700',
  },
  featuredSub: {
    fontSize: 11,
    fontWeight: '600',
  },
  sortHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
  },
  sortPills: {
    flexDirection: 'row',
    gap: 4,
  },
  sortPill: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  sortPillText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  stationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 11,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 9,
    gap: 12,
  },
  stationInfo: {
    flex: 1,
    gap: 2.5,
  },
  stationNameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  stationName: {
    fontSize: 15,
    fontWeight: '700',
    flexShrink: 1,
  },
  m3uTag: {
    paddingHorizontal: 5,
    paddingVertical: 1.5,
    borderRadius: 5,
  },
  m3uTagText: {
    fontSize: 9,
    fontWeight: '800',
  },
  stationTags: {
    fontSize: 12,
  },
  metaStrip: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 1,
  },
  metaTech: {
    fontSize: 10.5,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  favBtn: {
    padding: 6,
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 56,
    paddingHorizontal: 24,
    gap: 10,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  emptySub: {
    fontSize: 13,
    textAlign: 'center',
    lineHeight: 19,
  },
  resetBtn: {
    marginTop: 6,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 12,
  },
  resetBtnText: {
    fontSize: 13,
    fontWeight: '800',
  },
});
