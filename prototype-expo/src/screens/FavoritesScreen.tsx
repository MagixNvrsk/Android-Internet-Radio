import React, { useMemo, useState } from 'react';
import {
  FlatList,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { FavoriteRecord, PlaybackStatus, RadioStation } from '../types/radio';
import { HiFiPalette } from '../theme/tokens';
import { Translations } from '../i18n/strings';
import { StationArtwork } from '../components/StationArtwork';

interface FavoritesScreenProps {
  favorites: FavoriteRecord[];
  folders: string[];
  currentStation: RadioStation | null;
  playbackStatus: PlaybackStatus;
  palette: HiFiPalette;
  t: Translations;
  onSelectStation: (station: RadioStation) => void;
  onManageFolder: (station: RadioStation) => void;
  onCreateFolder: (name: string) => void;
  onGoToCatalog: () => void;
}

export const FavoritesScreen: React.FC<FavoritesScreenProps> = ({
  favorites,
  folders,
  currentStation,
  playbackStatus,
  palette,
  t,
  onSelectStation,
  onManageFolder,
  onCreateFolder,
  onGoToCatalog,
}) => {
  const [selectedFolder, setSelectedFolder] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [folderInput, setFolderInput] = useState('');

  const visibleFavorites = useMemo(() => {
    if (!selectedFolder) return favorites;
    return favorites.filter((f) => f.folder === selectedFolder);
  }, [favorites, selectedFolder]);

  const handleCreate = () => {
    const trimmed = folderInput.trim();
    if (trimmed) {
      onCreateFolder(trimmed);
      setSelectedFolder(trimmed);
    }
    setFolderInput('');
    setCreating(false);
  };

  return (
    <View style={styles.root}>
      <View style={styles.topHeader}>
        <View>
          <Text style={[styles.title, { color: palette.textPrimary }]}>
            {t.favoritesTitle}
          </Text>
          <Text style={[styles.subtitle, { color: palette.textMuted }]}>
            {favorites.length} · {folders.length}
          </Text>
        </View>
        <TouchableOpacity
          onPress={() => setCreating((v) => !v)}
          style={[
            styles.newFolderBtn,
            {
              backgroundColor: palette.surface,
              borderColor: palette.borderStrong,
            },
          ]}
        >
          <Ionicons name="folder-open-outline" size={16} color={palette.accent} />
          <Text style={[styles.newFolderText, { color: palette.textPrimary }]}>
            {t.createFolder}
          </Text>
        </TouchableOpacity>
      </View>

      {creating && (
        <View style={styles.createBar}>
          <TextInput
            value={folderInput}
            onChangeText={setFolderInput}
            placeholder={t.folderNamePlaceholder}
            placeholderTextColor={palette.textMuted}
            returnKeyType="done"
            onSubmitEditing={handleCreate}
            style={[
              styles.input,
              {
                backgroundColor: palette.surface,
                borderColor: palette.borderStrong,
                color: palette.textPrimary,
              },
            ]}
          />
          <TouchableOpacity
            onPress={handleCreate}
            style={[styles.saveBtn, { backgroundColor: palette.accent }]}
          >
            <Text style={[styles.saveBtnText, { color: palette.accentText }]}>
              {t.save}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Folder Filter Chips */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.folderScroll}
        contentContainerStyle={styles.folderRow}
      >
        <TouchableOpacity
          onPress={() => setSelectedFolder(null)}
          style={[
            styles.folderChip,
            {
              backgroundColor:
                selectedFolder === null ? palette.accent : palette.surface,
              borderColor:
                selectedFolder === null ? palette.accent : palette.border,
            },
          ]}
        >
          <Text
            style={[
              styles.folderChipText,
              {
                color:
                  selectedFolder === null
                    ? palette.accentText
                    : palette.textSecondary,
              },
            ]}
          >
            {t.allFolders} ({favorites.length})
          </Text>
        </TouchableOpacity>

        {folders.map((folder) => {
          const active = selectedFolder === folder;
          const count = favorites.filter((f) => f.folder === folder).length;
          return (
            <TouchableOpacity
              key={folder}
              onPress={() => setSelectedFolder(folder)}
              style={[
                styles.folderChip,
                {
                  backgroundColor: active ? palette.accent : palette.surface,
                  borderColor: active ? palette.accent : palette.border,
                },
              ]}
            >
              <Text
                style={[
                  styles.folderChipText,
                  {
                    color: active ? palette.accentText : palette.textSecondary,
                  },
                ]}
              >
                {folder} ({count})
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <FlatList
        data={visibleFavorites}
        keyExtractor={(item) => item.stationuuid}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        renderItem={({ item }) => {
          const station = item.stationSnapshot;
          const isCurrent = currentStation?.stationuuid === station.stationuuid;
          const isPlaying = isCurrent && playbackStatus === 'playing';
          return (
            <TouchableOpacity
              activeOpacity={0.82}
              onPress={() => onSelectStation(station)}
              style={[
                styles.card,
                {
                  backgroundColor: isCurrent
                    ? palette.surfaceElevated
                    : palette.surface,
                  borderColor: isCurrent ? palette.accent : palette.border,
                },
              ]}
            >
              <StationArtwork
                station={station}
                size={48}
                palette={palette}
                isPlaying={isPlaying}
              />
              <View style={styles.cardInfo}>
                <Text
                  style={[
                    styles.cardTitle,
                    { color: isCurrent ? palette.accent : palette.textPrimary },
                  ]}
                  numberOfLines={1}
                >
                  {station.name}
                </Text>
                <View style={styles.cardMetaRow}>
                  <View
                    style={[
                      styles.folderBadge,
                      { backgroundColor: palette.accentSoft },
                    ]}
                  >
                    <Text
                      style={[styles.folderBadgeText, { color: palette.accent }]}
                    >
                      {item.folder}
                    </Text>
                  </View>
                  <Text style={[styles.techText, { color: palette.textMuted }]}>
                    {station.codec} · {station.bitrate} {t.kbps}
                  </Text>
                </View>
              </View>
              <TouchableOpacity
                onPress={() => onManageFolder(station)}
                style={styles.moreBtn}
              >
                <Ionicons
                  name="ellipsis-horizontal"
                  size={20}
                  color={palette.textSecondary}
                />
              </TouchableOpacity>
            </TouchableOpacity>
          );
        }}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Ionicons name="star-outline" size={44} color={palette.textMuted} />
            <Text style={[styles.emptyTitle, { color: palette.textPrimary }]}>
              {t.favoritesEmpty}
            </Text>
            <Text style={[styles.emptySub, { color: palette.textSecondary }]}>
              {t.favoritesEmptySub}
            </Text>
            <TouchableOpacity
              onPress={onGoToCatalog}
              style={[styles.ctaBtn, { backgroundColor: palette.accent }]}
            >
              <Text style={[styles.ctaText, { color: palette.accentText }]}>
                {t.browseStations}
              </Text>
            </TouchableOpacity>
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
  topHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    marginBottom: 10,
  },
  title: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.3,
  },
  subtitle: {
    fontSize: 11.5,
    fontWeight: '600',
    marginTop: 2,
  },
  newFolderBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 11,
    borderWidth: 1,
    gap: 6,
  },
  newFolderText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  createBar: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    marginBottom: 10,
    gap: 8,
  },
  input: {
    flex: 1,
    height: 42,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 13.5,
  },
  saveBtn: {
    paddingHorizontal: 16,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveBtnText: {
    fontSize: 13,
    fontWeight: '800',
  },
  folderScroll: {
    flexGrow: 0,
    marginBottom: 10,
  },
  folderRow: {
    paddingHorizontal: 16,
    gap: 8,
  },
  folderChip: {
    paddingHorizontal: 13,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  folderChipText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  listContent: {
    paddingHorizontal: 14,
    paddingBottom: 110,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 11,
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 9,
    gap: 12,
  },
  cardInfo: {
    flex: 1,
    gap: 4,
  },
  cardTitle: {
    fontSize: 15,
    fontWeight: '700',
  },
  cardMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  folderBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
  },
  folderBadgeText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  techText: {
    fontSize: 11,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  moreBtn: {
    padding: 8,
  },
  emptyBox: {
    alignItems: 'center',
    paddingVertical: 64,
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
  ctaBtn: {
    marginTop: 8,
    paddingHorizontal: 20,
    paddingVertical: 11,
    borderRadius: 12,
  },
  ctaText: {
    fontSize: 13.5,
    fontWeight: '800',
  },
});
