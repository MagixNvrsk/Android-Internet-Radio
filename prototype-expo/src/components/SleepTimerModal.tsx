import React from 'react';
import { Modal, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { HiFiPalette } from '../theme/tokens';
import { Translations } from '../i18n/strings';

interface SleepTimerModalProps {
  visible: boolean;
  remainingSec: number | null;
  palette: HiFiPalette;
  t: Translations;
  onSelectMinutes: (minutes: number) => void;
  onClose: () => void;
}

const OPTIONS = [0, 15, 30, 45, 60, 90];

export const SleepTimerModal: React.FC<SleepTimerModalProps> = ({
  visible,
  remainingSec,
  palette,
  t,
  onSelectMinutes,
  onClose,
}) => {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
    >
      <View style={[styles.backdrop, { backgroundColor: palette.overlay }]}>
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
            <View style={styles.headerLeft}>
              <Ionicons name="moon" size={20} color={palette.accent} />
              <Text style={[styles.title, { color: palette.textPrimary }]}>
                {t.sleepTimer}
              </Text>
            </View>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={22} color={palette.textSecondary} />
            </TouchableOpacity>
          </View>

          <Text style={[styles.note, { color: palette.textSecondary }]}>
            {t.sleepTimerFadeNote}
          </Text>

          <View style={styles.grid}>
            {OPTIONS.map((min) => {
              const isOff = min === 0;
              const isActive =
                (isOff && remainingSec === null) ||
                (!isOff &&
                  remainingSec !== null &&
                  Math.ceil(remainingSec / 60) === min);
              return (
                <TouchableOpacity
                  key={min}
                  onPress={() => {
                    onSelectMinutes(min);
                    onClose();
                  }}
                  style={[
                    styles.optionBtn,
                    {
                      backgroundColor: isActive
                        ? palette.accent
                        : palette.surfaceElevated,
                      borderColor: isActive ? palette.accent : palette.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.optionText,
                      {
                        color: isActive
                          ? palette.accentText
                          : palette.textPrimary,
                      },
                    ]}
                  >
                    {isOff ? t.sleepTimerOff : t.sleepTimerMinutes(min)}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        </View>
      </View>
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
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
  },
  note: {
    fontSize: 12.5,
    lineHeight: 18,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  optionBtn: {
    width: '30.5%',
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
  },
  optionText: {
    fontSize: 13.5,
    fontWeight: '700',
  },
});
