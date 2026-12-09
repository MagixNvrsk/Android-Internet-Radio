import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { RadioStation } from '../types/radio';
import { HiFiPalette } from '../theme/tokens';
import { Translations } from '../i18n/strings';

interface FavoriteFolderModalProps {
  visible: boolean;
  station: RadioStation | null;
  folders: string[];
  currentFolder?: string;
  palette: HiFiPalette;
  t: Translations;
  onAssignFolder: (station: RadioStation, folder: string) => void;
  onRemoveFavorite: (stationuuid: string) => void;
  onCreateFolder: (name: string) => void;
  onClose: () => void;
}

export const FavoriteFolderModal: React.FC<FavoriteFolderModalProps> = ({
  visible,
  station,
  folders,
  currentFolder,
  palette,
  t,
  onAssignFolder,
  onRemoveFavorite,
  onCreateFolder,
  onClose,
}) => {
  const [newFolder, setNewFolder] = useState('');

  if (!station) return null;

  const handleAddFolder = () => {
    const trimmed = newFolder.trim();
    if (!trimmed) return;
    onCreateFolder(trimmed);
    onAssignFolder(station, trimmed);
    setNewFolder('');
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={[styles.backdrop, { backgroundColor: palette.overlay }]}
      >
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: palette.surface,
              borderColor: palette.borderStrong,
            },
          ]}
        >
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={[styles.title, { color: palette.textPrimary }]}>
                {t.chooseFolder}
              </Text>
              <Text
                style={[styles.sub, { color: palette.textSecondary }]}
                numberOfLines={1}
              >
                {station.name}
              </Text>
            </View>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={22} color={palette.textSecondary} />
            </TouchableOpacity>
          </View>

          <View style={styles.list}>
            {folders.map((folder) => {
              const active = currentFolder === folder;
              return (
                <TouchableOpacity
                  key={folder}
                  onPress={() => {
                    onAssignFolder(station, folder);
                    onClose();
                  }}
                  style={[
                    styles.folderRow,
                    {
                      backgroundColor: active
                        ? palette.accentSoft
                        : palette.surfaceElevated,
                      borderColor: active ? palette.accent : palette.border,
                    },
                  ]}
                >
                  <Ionicons
                    name={active ? 'folder-open' : 'folder-outline'}
                    size={18}
                    color={active ? palette.accent : palette.textSecondary}
                  />
                  <Text
                    style={[
                      styles.folderName,
                      { color: palette.textPrimary },
                    ]}
                  >
                    {folder}
                  </Text>
                  {active && (
                    <Ionicons
                      name="checkmark-circle"
                      size={18}
                      color={palette.accent}
                    />
                  )}
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Create New Folder Inline */}
          <View style={styles.newRow}>
            <TextInput
              value={newFolder}
              onChangeText={setNewFolder}
              placeholder={t.folderNamePlaceholder}
              placeholderTextColor={palette.textMuted}
              returnKeyType="done"
              onSubmitEditing={handleAddFolder}
              style={[
                styles.input,
                {
                  backgroundColor: palette.surfaceInset,
                  borderColor: palette.border,
                  color: palette.textPrimary,
                },
              ]}
            />
            <TouchableOpacity
              onPress={handleAddFolder}
              style={[
                styles.addBtn,
                { backgroundColor: palette.accent },
              ]}
            >
              <Ionicons name="add" size={20} color={palette.accentText} />
            </TouchableOpacity>
          </View>

          {currentFolder && (
            <TouchableOpacity
              onPress={() => {
                onRemoveFavorite(station.stationuuid);
                onClose();
              }}
              style={[
                styles.removeBtn,
                {
                  backgroundColor: palette.crimsonSoft,
                  borderColor: `${palette.crimson}44`,
                },
              ]}
            >
              <Ionicons
                name="trash-outline"
                size={16}
                color={palette.crimson}
              />
              <Text style={[styles.removeText, { color: palette.crimson }]}>
                {t.remove}
              </Text>
            </TouchableOpacity>
          )}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    justifyContent: 'flex-end',
    padding: 14,
  },
  sheet: {
    borderRadius: 24,
    borderWidth: 1,
    padding: 18,
    gap: 14,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
  },
  sub: {
    fontSize: 12.5,
    marginTop: 2,
  },
  list: {
    gap: 8,
  },
  folderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 10,
  },
  folderName: {
    flex: 1,
    fontSize: 14,
    fontWeight: '700',
  },
  newRow: {
    flexDirection: 'row',
    gap: 8,
  },
  input: {
    flex: 1,
    height: 44,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 12,
    fontSize: 13.5,
  },
  addBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 12,
    borderRadius: 12,
    borderWidth: 1,
    gap: 6,
  },
  removeText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
});
