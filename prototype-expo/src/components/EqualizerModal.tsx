import React from 'react';
import {
  Modal,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import { EqPresetKey } from '../types/radio';
import { EQ_BAND_LABELS, EQ_PRESETS, HiFiPalette } from '../theme/tokens';
import { Translations } from '../i18n/strings';

interface EqualizerModalProps {
  visible: boolean;
  preset: EqPresetKey;
  bands: [number, number, number, number, number];
  volumeBoost: boolean;
  palette: HiFiPalette;
  t: Translations;
  onSelectPreset: (preset: EqPresetKey) => void;
  onAdjustBand: (index: number, delta: number) => void;
  onToggleBoost: (value: boolean) => void;
  onClose: () => void;
}

const PRESET_KEYS: EqPresetKey[] = [
  'normal',
  'classical',
  'dance',
  'hiphop',
  'jazz',
  'pop',
  'rock',
];

export const EqualizerModal: React.FC<EqualizerModalProps> = ({
  visible,
  preset,
  bands,
  volumeBoost,
  palette,
  t,
  onSelectPreset,
  onAdjustBand,
  onToggleBoost,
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
              <Ionicons name="options" size={20} color={palette.accent} />
              <Text style={[styles.title, { color: palette.textPrimary }]}>
                {t.equalizer}
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <Ionicons name="close" size={22} color={palette.textSecondary} />
            </TouchableOpacity>
          </View>

          {/* Preset Pills */}
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.presetRow}
          >
            {PRESET_KEYS.map((key) => {
              const active = preset === key;
              return (
                <TouchableOpacity
                  key={key}
                  onPress={() => onSelectPreset(key)}
                  style={[
                    styles.presetChip,
                    {
                      backgroundColor: active
                        ? palette.accent
                        : palette.surfaceElevated,
                      borderColor: active ? palette.accent : palette.border,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.presetText,
                      {
                        color: active
                          ? palette.accentText
                          : palette.textSecondary,
                      },
                    ]}
                  >
                    {t.eqPresets[key]}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </ScrollView>

          {/* 5-Band Hardware Faders */}
          <View
            style={[
              styles.faderDeck,
              {
                backgroundColor: palette.oledBg,
                borderColor: palette.borderStrong,
              },
            ]}
          >
            {EQ_BAND_LABELS.map((label, idx) => {
              const val = bands[idx] ?? 0;
              const pct = ((val + 12) / 24) * 100;
              return (
                <View key={label} style={styles.bandCol}>
                  <TouchableOpacity
                    onPress={() => onAdjustBand(idx, 2)}
                    style={styles.nudgeBtn}
                  >
                    <Ionicons name="add" size={16} color="#CBD5E1" />
                  </TouchableOpacity>

                  <View style={styles.track}>
                    <View style={styles.centerLine} />
                    <View
                      style={[
                        styles.fill,
                        {
                          height: `${pct}%`,
                          backgroundColor:
                            val > 5
                              ? '#F5A623'
                              : val < -4
                                ? '#38BDF8'
                                : '#2EE59D',
                        },
                      ]}
                    />
                  </View>

                  <TouchableOpacity
                    onPress={() => onAdjustBand(idx, -2)}
                    style={styles.nudgeBtn}
                  >
                    <Ionicons name="remove" size={16} color="#CBD5E1" />
                  </TouchableOpacity>

                  <Text style={styles.dbText}>
                    {val > 0 ? `+${val}` : val}dB
                  </Text>
                  <Text style={styles.freqText}>{label}</Text>
                </View>
              );
            })}
          </View>

          {/* Loudness / Volume Boost */}
          <View
            style={[
              styles.boostRow,
              {
                backgroundColor: palette.surfaceElevated,
                borderColor: palette.border,
              },
            ]}
          >
            <View style={{ flex: 1 }}>
              <Text style={[styles.boostTitle, { color: palette.textPrimary }]}>
                {t.volumeBoost}
              </Text>
              <Text style={[styles.boostSub, { color: palette.textSecondary }]}>
                {t.volumeBoostDesc}
              </Text>
            </View>
            <Switch
              value={volumeBoost}
              onValueChange={onToggleBoost}
              trackColor={{ false: palette.borderStrong, true: palette.accent }}
              thumbColor="#FFFFFF"
            />
          </View>

          <TouchableOpacity
            onPress={() => onSelectPreset('normal')}
            style={styles.resetLink}
          >
            <Text style={[styles.resetText, { color: palette.textMuted }]}>
              {EQ_PRESETS.normal.every((v, i) => v === bands[i])
                ? 'Flat 0 dB'
                : 'Reset to Flat (0 dB)'}
            </Text>
          </TouchableOpacity>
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
  closeBtn: {
    padding: 4,
  },
  presetRow: {
    gap: 8,
    paddingVertical: 2,
  },
  presetChip: {
    paddingHorizontal: 13,
    paddingVertical: 8,
    borderRadius: 10,
    borderWidth: 1,
  },
  presetText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  faderDeck: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 12,
    paddingVertical: 14,
    borderRadius: 16,
    borderWidth: 1,
  },
  bandCol: {
    alignItems: 'center',
    flex: 1,
    gap: 6,
  },
  nudgeBtn: {
    width: 30,
    height: 26,
    borderRadius: 8,
    backgroundColor: 'rgba(255,255,255,0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  track: {
    width: 14,
    height: 100,
    borderRadius: 7,
    backgroundColor: 'rgba(255,255,255,0.09)',
    justifyContent: 'flex-end',
    overflow: 'hidden',
    position: 'relative',
  },
  centerLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: '50%',
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.25)',
    zIndex: 2,
  },
  fill: {
    width: '100%',
    borderRadius: 7,
  },
  dbText: {
    color: '#F8FAFC',
    fontSize: 10.5,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  freqText: {
    color: '#94A3B8',
    fontSize: 10,
    fontWeight: '600',
  },
  boostRow: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 13,
    borderRadius: 14,
    borderWidth: 1,
    gap: 12,
  },
  boostTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  boostSub: {
    fontSize: 11.5,
    marginTop: 2,
  },
  resetLink: {
    alignItems: 'center',
    paddingVertical: 4,
  },
  resetText: {
    fontSize: 12,
    fontWeight: '600',
  },
});
