import React from 'react';
import {
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import Ionicons from '@expo/vector-icons/Ionicons';
import {
  AppSettings,
  LanguageCode,
  RadioMirror,
  RecordingEntry,
  ThemeMode,
  VisualizerStyle,
} from '../types/radio';
import { HiFiPalette } from '../theme/tokens';
import { Translations } from '../i18n/strings';

interface SettingsScreenProps {
  settings: AppSettings;
  recordings: RecordingEntry[];
  catalogSource: string;
  palette: HiFiPalette;
  t: Translations;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onRefreshCatalog: () => void;
  onOpenImportM3u: () => void;
  onOpenEq: () => void;
  onDeleteRecording: (id: string) => void;
}

const THEMES: ThemeMode[] = ['system', 'dark', 'light'];
const LANGS: LanguageCode[] = ['ru', 'en'];
const VIS_MODES: VisualizerStyle[] = ['spectrum', 'wave', 'radial', 'particles'];
const MIRRORS: RadioMirror[] = ['de1', 'nl1', 'at1'];

function formatDur(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  settings,
  recordings,
  catalogSource,
  palette,
  t,
  onUpdateSettings,
  onRefreshCatalog,
  onOpenImportM3u,
  onOpenEq,
  onDeleteRecording,
}) => {
  const themeLabel = (mode: ThemeMode) =>
    mode === 'system'
      ? t.themeSystem
      : mode === 'dark'
        ? t.themeDark
        : t.themeLight;

  return (
    <ScrollView
      style={styles.root}
      contentContainerStyle={styles.content}
      showsVerticalScrollIndicator={false}
    >
      <Text style={[styles.screenTitle, { color: palette.textPrimary }]}>
        {t.settingsTitle}
      </Text>

      {/* Appearance & Language */}
      <Text style={[styles.sectionTitle, { color: palette.textMuted }]}>
        {t.appearanceSection.toUpperCase()}
      </Text>
      <View
        style={[
          styles.card,
          { backgroundColor: palette.surface, borderColor: palette.border },
        ]}
      >
        <Text style={[styles.rowLabel, { color: palette.textPrimary }]}>
          {t.themeLabel}
        </Text>
        <View style={styles.segmentRow}>
          {THEMES.map((mode) => {
            const active = settings.theme === mode;
            return (
              <TouchableOpacity
                key={mode}
                onPress={() => onUpdateSettings({ theme: mode })}
                style={[
                  styles.segmentBtn,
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
                    styles.segmentText,
                    {
                      color: active
                        ? palette.accentText
                        : palette.textSecondary,
                    },
                  ]}
                >
                  {themeLabel(mode)}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={[styles.divider, { backgroundColor: palette.border }]} />

        <Text style={[styles.rowLabel, { color: palette.textPrimary }]}>
          {t.languageLabel}
        </Text>
        <View style={styles.segmentRow}>
          {LANGS.map((code) => {
            const active = settings.language === code;
            return (
              <TouchableOpacity
                key={code}
                onPress={() => onUpdateSettings({ language: code })}
                style={[
                  styles.segmentBtn,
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
                    styles.segmentText,
                    {
                      color: active
                        ? palette.accentText
                        : palette.textSecondary,
                    },
                  ]}
                >
                  {code === 'ru' ? 'Русский' : 'English'}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {/* Audio & Visualizer */}
      <Text style={[styles.sectionTitle, { color: palette.textMuted }]}>
        {t.audioSection.toUpperCase()}
      </Text>
      <View
        style={[
          styles.card,
          { backgroundColor: palette.surface, borderColor: palette.border },
        ]}
      >
        <Text style={[styles.rowLabel, { color: palette.textPrimary }]}>
          {t.visualizerLabel}
        </Text>
        <View style={styles.segmentWrap}>
          {VIS_MODES.map((mode) => {
            const active = settings.visualizerStyle === mode;
            return (
              <TouchableOpacity
                key={mode}
                onPress={() => onUpdateSettings({ visualizerStyle: mode })}
                style={[
                  styles.visChip,
                  {
                    backgroundColor: active
                      ? palette.accentSoft
                      : palette.surfaceElevated,
                    borderColor: active ? palette.accent : palette.border,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.segmentText,
                    { color: active ? palette.accent : palette.textSecondary },
                  ]}
                >
                  {t.visualizerModes[mode]}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={[styles.divider, { backgroundColor: palette.border }]} />

        <TouchableOpacity onPress={onOpenEq} style={styles.actionRow}>
          <View style={styles.actionLeft}>
            <Ionicons name="options" size={18} color={palette.accent} />
            <View>
              <Text style={[styles.rowLabel, { color: palette.textPrimary }]}>
                {t.equalizer}
              </Text>
              <Text style={[styles.rowDesc, { color: palette.textSecondary }]}>
                {t.eqPresets[settings.eqPreset]}
                {settings.volumeBoost ? ` · ${t.volumeBoost}` : ''}
              </Text>
            </View>
          </View>
          <Ionicons
            name="chevron-forward"
            size={18}
            color={palette.textMuted}
          />
        </TouchableOpacity>

        <View style={[styles.divider, { backgroundColor: palette.border }]} />

        <View style={styles.switchRow}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.rowLabel, { color: palette.textPrimary }]}>
              {t.autoConnectLabel}
            </Text>
            <Text style={[styles.rowDesc, { color: palette.textSecondary }]}>
              {t.autoConnectDesc}
            </Text>
          </View>
          <Switch
            value={settings.autoConnect}
            onValueChange={(v) => onUpdateSettings({ autoConnect: v })}
            trackColor={{ false: palette.borderStrong, true: palette.accent }}
            thumbColor="#FFFFFF"
          />
        </View>
      </View>

      {/* Catalog & Mirrors */}
      <Text style={[styles.sectionTitle, { color: palette.textMuted }]}>
        {t.catalogSection.toUpperCase()}
      </Text>
      <View
        style={[
          styles.card,
          { backgroundColor: palette.surface, borderColor: palette.border },
        ]}
      >
        <Text style={[styles.rowLabel, { color: palette.textPrimary }]}>
          {t.mirrorLabel}
        </Text>
        <View style={styles.segmentRow}>
          {MIRRORS.map((m) => {
            const active = settings.mirror === m;
            return (
              <TouchableOpacity
                key={m}
                onPress={() => onUpdateSettings({ mirror: m })}
                style={[
                  styles.segmentBtn,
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
                    styles.segmentText,
                    {
                      color: active
                        ? palette.accentText
                        : palette.textSecondary,
                    },
                  ]}
                >
                  {m}.api
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={[styles.divider, { backgroundColor: palette.border }]} />

        <TouchableOpacity onPress={onRefreshCatalog} style={styles.actionRow}>
          <View style={styles.actionLeft}>
            <Ionicons name="refresh" size={18} color={palette.signal} />
            <View>
              <Text style={[styles.rowLabel, { color: palette.textPrimary }]}>
                {t.refreshCatalog}
              </Text>
              <Text style={[styles.rowDesc, { color: palette.textSecondary }]}>
                {catalogSource}
              </Text>
            </View>
          </View>
          <Ionicons
            name="chevron-forward"
            size={18}
            color={palette.textMuted}
          />
        </TouchableOpacity>

        <View style={[styles.divider, { backgroundColor: palette.border }]} />

        <TouchableOpacity onPress={onOpenImportM3u} style={styles.actionRow}>
          <View style={styles.actionLeft}>
            <Ionicons
              name="document-text-outline"
              size={18}
              color={palette.accent}
            />
            <Text style={[styles.rowLabel, { color: palette.textPrimary }]}>
              {t.importM3u}
            </Text>
          </View>
          <Ionicons
            name="chevron-forward"
            size={18}
            color={palette.textMuted}
          />
        </TouchableOpacity>
      </View>

      {/* Stream Recordings */}
      <Text style={[styles.sectionTitle, { color: palette.textMuted }]}>
        {t.recordingsSection.toUpperCase()} ({recordings.length})
      </Text>
      <View
        style={[
          styles.card,
          { backgroundColor: palette.surface, borderColor: palette.border },
        ]}
      >
        {recordings.length === 0 ? (
          <Text style={[styles.rowDesc, { color: palette.textSecondary }]}>
            {t.noRecordings}
          </Text>
        ) : (
          recordings.map((rec, idx) => (
            <View key={rec.id}>
              {idx > 0 && (
                <View
                  style={[styles.divider, { backgroundColor: palette.border }]}
                />
              )}
              <View style={styles.recRow}>
                <View
                  style={[
                    styles.recIcon,
                    { backgroundColor: palette.crimsonSoft },
                  ]}
                >
                  <Ionicons
                    name="musical-notes"
                    size={16}
                    color={palette.crimson}
                  />
                </View>
                <View style={{ flex: 1 }}>
                  <Text
                    style={[styles.rowLabel, { color: palette.textPrimary }]}
                    numberOfLines={1}
                  >
                    {rec.stationName}
                  </Text>
                  <Text style={[styles.rowDesc, { color: palette.textMuted }]}>
                    {formatDur(rec.durationSec)} · {rec.codec} · {rec.sizeKb} KB
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => onDeleteRecording(rec.id)}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Ionicons
                    name="trash-outline"
                    size={17}
                    color={palette.textMuted}
                  />
                </TouchableOpacity>
              </View>
            </View>
          ))
        )}
      </View>

      {/* About */}
      <Text style={[styles.sectionTitle, { color: palette.textMuted }]}>
        {t.aboutSection.toUpperCase()}
      </Text>
      <View
        style={[
          styles.card,
          { backgroundColor: palette.surface, borderColor: palette.border },
        ]}
      >
        <Text style={[styles.aboutTitle, { color: palette.textPrimary }]}>
          Magix Hi-Fi Internet Radio · v2.0
        </Text>
        <Text style={[styles.aboutBody, { color: palette.textSecondary }]}>
          {t.aboutDesc}
        </Text>
      </View>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 115,
    gap: 10,
  },
  screenTitle: {
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.3,
    marginBottom: 4,
    paddingHorizontal: 2,
  },
  sectionTitle: {
    fontSize: 10.5,
    fontWeight: '800',
    letterSpacing: 1,
    marginTop: 6,
    paddingHorizontal: 4,
  },
  card: {
    borderRadius: 18,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  rowLabel: {
    fontSize: 14,
    fontWeight: '700',
  },
  rowDesc: {
    fontSize: 12,
    marginTop: 2,
    lineHeight: 17,
  },
  divider: {
    height: 1,
    marginVertical: 2,
  },
  segmentRow: {
    flexDirection: 'row',
    gap: 8,
  },
  segmentBtn: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  segmentWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  visChip: {
    width: '48%',
    paddingVertical: 9,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
  },
  segmentText: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 2,
  },
  actionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  recRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 2,
  },
  recIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  aboutTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  aboutBody: {
    fontSize: 12.5,
    lineHeight: 19,
  },
});
