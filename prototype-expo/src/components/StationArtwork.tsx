import React, { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Image } from 'expo-image';
import { RadioStation } from '../types/radio';
import { HiFiPalette } from '../theme/tokens';

interface StationArtworkProps {
  station: RadioStation;
  size: number;
  palette: HiFiPalette;
  isPlaying?: boolean;
}

function getInitials(name: string): string {
  const words = name
    .replace(/[^a-zA-Zа-яА-Я0-9\s]/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return 'FM';
  if (words.length === 1) return words[0].slice(0, 2).toUpperCase();
  return (words[0][0] + words[1][0]).toUpperCase();
}

export const StationArtwork: React.FC<StationArtworkProps> = ({
  station,
  size,
  palette,
  isPlaying = false,
}) => {
  const [imgFailed, setImgFailed] = useState(false);
  const accent = station.accentColor || palette.accent;
  const radius = Math.max(10, Math.round(size * 0.24));
  const showImage = Boolean(station.favicon && !imgFailed);

  return (
    <View
      style={[
        styles.wrapper,
        {
          width: size,
          height: size,
          borderRadius: radius,
          backgroundColor: palette.isDark ? '#181E2B' : '#E6EBF3',
          borderColor: isPlaying ? palette.accent : palette.borderStrong,
          borderWidth: isPlaying ? 1.5 : 1,
        },
      ]}
    >
      {showImage ? (
        <Image
          source={{ uri: station.favicon }}
          style={{ width: size - 4, height: size - 4, borderRadius: radius - 2 }}
          contentFit="cover"
          transition={200}
          onError={() => setImgFailed(true)}
        />
      ) : (
        <View
          style={[
            styles.monogramContainer,
            {
              width: size - 4,
              height: size - 4,
              borderRadius: radius - 2,
              backgroundColor: `${accent}1F`,
            },
          ]}
        >
          <View
            style={[
              styles.vinylRing,
              {
                width: size * 0.78,
                height: size * 0.78,
                borderRadius: size * 0.39,
                borderColor: `${accent}55`,
              },
            ]}
          />
          <Text
            style={[
              styles.monogramText,
              {
                color: accent,
                fontSize: Math.max(12, Math.round(size * 0.32)),
              },
            ]}
            numberOfLines={1}
          >
            {getInitials(station.name)}
          </Text>
        </View>
      )}

      {isPlaying && (
        <View
          style={[
            styles.liveDot,
            {
              backgroundColor: palette.signal,
              borderColor: palette.surface,
            },
          ]}
        />
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  wrapper: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'visible',
    position: 'relative',
  },
  monogramContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  vinylRing: {
    position: 'absolute',
    borderWidth: 1,
  },
  monogramText: {
    fontWeight: '800',
    letterSpacing: 0.6,
  },
  liveDot: {
    position: 'absolute',
    right: -3,
    bottom: -3,
    width: 11,
    height: 11,
    borderRadius: 6,
    borderWidth: 2,
  },
});
