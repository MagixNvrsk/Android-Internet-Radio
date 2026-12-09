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
import { HiFiPalette } from '../theme/tokens';
import { Translations } from '../i18n/strings';
import { SAMPLE_M3U_PLAYLIST } from '../data/stations';

interface ImportM3uModalProps {
  visible: boolean;
  palette: HiFiPalette;
  t: Translations;
  onImport: (rawText: string) => number;
  onClose: () => void;
}

export const ImportM3uModal: React.FC<ImportM3uModalProps> = ({
  visible,
  palette,
  t,
  onImport,
  onClose,
}) => {
  const [text, setText] = useState('');
  const [feedback, setFeedback] = useState<string | null>(null);

  const handleImport = () => {
    const count = onImport(text);
    if (count > 0) {
      setFeedback(t.importSuccess(count));
      setText('');
      setTimeout(() => {
        setFeedback(null);
        onClose();
      }, 900);
    } else {
      setFeedback(t.importEmpty);
    }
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
            <View style={styles.headerLeft}>
              <Ionicons name="document-text" size={20} color={palette.accent} />
              <Text style={[styles.title, { color: palette.textPrimary }]}>
                {t.importM3uTitle}
              </Text>
            </View>
            <TouchableOpacity onPress={onClose}>
              <Ionicons name="close" size={22} color={palette.textSecondary} />
            </TouchableOpacity>
          </View>

          <Text style={[styles.desc, { color: palette.textSecondary }]}>
            {t.importM3uDesc}
          </Text>

          <TextInput
            value={text}
            onChangeText={(v) => {
              setText(v);
              setFeedback(null);
            }}
            placeholder={t.importM3uPlaceholder}
            placeholderTextColor={palette.textMuted}
            multiline
            numberOfLines={6}
            textAlignVertical="top"
            style={[
              styles.textarea,
              {
                backgroundColor: palette.surfaceInset,
                borderColor: palette.border,
                color: palette.textPrimary,
              },
            ]}
          />

          {feedback && (
            <Text
              style={[
                styles.feedback,
                {
                  color:
                    feedback === t.importEmpty ? palette.crimson : palette.signal,
                },
              ]}
            >
              {feedback}
            </Text>
          )}

          <View style={styles.actions}>
            <TouchableOpacity
              onPress={() => {
                setText(SAMPLE_M3U_PLAYLIST);
                setFeedback(null);
              }}
              style={[
                styles.secondaryBtn,
                {
                  backgroundColor: palette.surfaceElevated,
                  borderColor: palette.border,
                },
              ]}
            >
              <Text
                style={[styles.secondaryText, { color: palette.textPrimary }]}
              >
                {t.loadSampleM3u}
              </Text>
            </TouchableOpacity>

            <TouchableOpacity
              onPress={handleImport}
              style={[styles.primaryBtn, { backgroundColor: palette.accent }]}
            >
              <Text
                style={[styles.primaryText, { color: palette.accentText }]}
              >
                {t.importNow}
              </Text>
            </TouchableOpacity>
          </View>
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
    gap: 12,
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
  desc: {
    fontSize: 12.5,
    lineHeight: 18,
  },
  textarea: {
    minHeight: 126,
    borderRadius: 14,
    borderWidth: 1,
    padding: 12,
    fontSize: 12,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  feedback: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  actions: {
    flexDirection: 'row',
    gap: 10,
  },
  secondaryBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  secondaryText: {
    fontSize: 13,
    fontWeight: '700',
  },
  primaryBtn: {
    flex: 1,
    paddingVertical: 13,
    borderRadius: 12,
    alignItems: 'center',
  },
  primaryText: {
    fontSize: 13,
    fontWeight: '800',
  },
});
