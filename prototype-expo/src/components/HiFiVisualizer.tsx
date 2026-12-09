import React, { useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { HiFiPalette } from '../theme/tokens';
import { Translations } from '../i18n/strings';
import { VisualizerStyle } from '../types/radio';

interface HiFiVisualizerProps {
  styleMode: VisualizerStyle;
  onChangeMode: (mode: VisualizerStyle) => void;
  isPlaying: boolean;
  isBuffering: boolean;
  volume: number;
  volumeBoost: boolean;
  eqBands: [number, number, number, number, number];
  palette: HiFiPalette;
  t: Translations;
}

const BAR_COUNT = 22;
const WAVE_POINTS = 28;
const PARTICLE_COUNT = 18;
const RADIAL_SPOKES = 24;

const MODES: VisualizerStyle[] = ['spectrum', 'wave', 'radial', 'particles'];

export const HiFiVisualizer: React.FC<HiFiVisualizerProps> = ({
  styleMode,
  onChangeMode,
  isPlaying,
  isBuffering,
  volume,
  volumeBoost,
  eqBands,
  palette,
  t,
}) => {
  const [bars, setBars] = useState<number[]>(() => Array(BAR_COUNT).fill(0.08));
  const [peaks, setPeaks] = useState<number[]>(() => Array(BAR_COUNT).fill(0.12));
  const [wave, setWave] = useState<number[]>(() => Array(WAVE_POINTS).fill(0));
  const [vuLevel, setVuLevel] = useState<{ left: number; right: number }>({
    left: 0.08,
    right: 0.08,
  });
  const phaseRef = useRef(0);
  const peaksRef = useRef<number[]>(Array(BAR_COUNT).fill(0.12));

  useEffect(() => {
    let rafId = 0;
    let lastTime = 0;

    const tick = (now: number) => {
      if (now - lastTime >= 50) {
        lastTime = now;
        const boostFactor = volumeBoost ? 1.18 : 1;
        const energy = isPlaying
          ? Math.max(0.28, volume) * boostFactor
          : isBuffering
            ? 0.25
            : 0.05;

        phaseRef.current += isPlaying ? 0.22 : isBuffering ? 0.14 : 0.04;
        const p = phaseRef.current;

        const nextBars: number[] = [];
        const nextPeaks: number[] = [];

        for (let i = 0; i < BAR_COUNT; i++) {
          // Map bar index to 5-band EQ influence
          const eqIdx = Math.min(4, Math.floor((i / BAR_COUNT) * 5));
          const eqGain = 1 + (eqBands[eqIdx] || 0) * 0.035;

          const base =
            0.22 +
            Math.abs(Math.sin(p * 1.15 + i * 0.42)) * 0.44 +
            Math.abs(Math.cos(p * 0.63 + i * 0.79)) * 0.26;
          const jitter = isPlaying ? ((Math.sin(p * 3.7 + i * 1.9) + 1) * 0.08) : 0;
          const val = Math.min(1, Math.max(0.05, (base + jitter) * energy * eqGain));
          nextBars.push(val);

          const prevPeak = peaksRef.current[i] ?? 0.1;
          const updatedPeak = val > prevPeak ? val : Math.max(val, prevPeak - 0.032);
          nextPeaks.push(updatedPeak);
        }

        peaksRef.current = nextPeaks;
        setBars(nextBars);
        setPeaks(nextPeaks);

        const nextWave: number[] = [];
        for (let i = 0; i < WAVE_POINTS; i++) {
          const sample =
            Math.sin(p * 1.6 + i * 0.38) * 0.6 +
            Math.sin(p * 2.9 + i * 0.19) * 0.32;
          nextWave.push(sample * energy);
        }
        setWave(nextWave);

        const avgL =
          nextBars.slice(0, 11).reduce((a, b) => a + b, 0) / 11;
        const avgR =
          nextBars.slice(11).reduce((a, b) => a + b, 0) / (BAR_COUNT - 11);
        setVuLevel({
          left: Math.min(1, avgL * 1.15),
          right: Math.min(1, avgR * 1.15),
        });
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [isPlaying, isBuffering, volume, volumeBoost, eqBands]);

  return (
    <View style={styles.container}>
      {/* Recessed OLED Display Bezel */}
      <View
        style={[
          styles.oledFrame,
          {
            backgroundColor: palette.oledBg,
            borderColor: palette.borderStrong,
          },
        ]}
      >
        {/* Top Display Telemetry Row */}
        <View style={styles.oledHeader}>
          <View style={styles.oledHeaderLeft}>
            <View
              style={[
                styles.statusLed,
                {
                  backgroundColor: isPlaying
                    ? palette.signal
                    : isBuffering
                      ? palette.accent
                      : '#475569',
                },
              ]}
            />
            <Text style={styles.oledMetaText}>
              {t.stereo}
            </Text>
          </View>
          <View style={styles.dspBadge}>
            <Text style={styles.dspBadgeText}>
              {isPlaying ? t.visualizerLiveBadge : t.visualizerDemoBadge}
            </Text>
          </View>
        </View>

        {/* Visualizer Canvas Stage */}
        <View style={styles.stage}>
          {/* Subtle oscilloscope background grid lines */}
          <View style={styles.gridLineH1} />
          <View style={styles.gridLineH2} />

          {styleMode === 'spectrum' && (
            <View style={styles.spectrumRow}>
              {bars.map((value, idx) => {
                const barHeight = Math.max(5, Math.round(value * 102));
                const peakBottom = Math.min(102, Math.max(6, Math.round(peaks[idx] * 102)));
                const isHigh = value > 0.78;
                const isMid = value > 0.48;
                const barColor = isHigh
                  ? '#FF5D6C'
                  : isMid
                    ? '#F5A623'
                    : '#2EE59D';
                return (
                  <View key={idx} style={styles.barColumn}>
                    <View
                      style={[
                        styles.peakCap,
                        {
                          bottom: peakBottom,
                          backgroundColor: isHigh ? '#FF5D6C' : '#F8FAFC',
                        },
                      ]}
                    />
                    <View
                      style={[
                        styles.barFill,
                        {
                          height: barHeight,
                          backgroundColor: barColor,
                        },
                      ]}
                    />
                  </View>
                );
              })}
            </View>
          )}

          {styleMode === 'wave' && (
            <View style={styles.waveRow}>
              {wave.map((sample, idx) => {
                const offset = Math.round(sample * 40);
                const dotSize = idx % 3 === 0 ? 6 : 5;
                return (
                  <View key={idx} style={styles.waveCol}>
                    <View
                      style={[
                        styles.waveStem,
                        {
                          height: Math.max(2, Math.abs(offset)),
                          bottom: offset >= 0 ? 52 : 52 - Math.abs(offset),
                          backgroundColor: 'rgba(46, 229, 157, 0.28)',
                        },
                      ]}
                    />
                    <View
                      style={[
                        styles.waveDot,
                        {
                          width: dotSize,
                          height: dotSize,
                          borderRadius: dotSize / 2,
                          bottom: 52 + offset - dotSize / 2,
                          backgroundColor: Math.abs(sample) > 0.65 ? '#F5A623' : '#2EE59D',
                        },
                      ]}
                    />
                  </View>
                );
              })}
            </View>
          )}

          {styleMode === 'radial' && (
            <View style={styles.radialStage}>
              <View
                style={[
                  styles.radialOuterRing,
                  {
                    transform: [{ scale: 0.92 + vuLevel.left * 0.16 }],
                    borderColor: 'rgba(245, 166, 35, 0.32)',
                  },
                ]}
              />
              <View
                style={[
                  styles.radialMidRing,
                  {
                    transform: [{ scale: 0.88 + vuLevel.right * 0.2 }],
                    borderColor: 'rgba(46, 229, 157, 0.45)',
                  },
                ]}
              />
              {Array.from({ length: RADIAL_SPOKES }).map((_, i) => {
                const angle = (i / RADIAL_SPOKES) * 360;
                const mag = bars[i % bars.length] ?? 0.2;
                const spokeH = 12 + Math.round(mag * 28);
                return (
                  <View
                    key={i}
                    style={[
                      styles.radialSpokeWrap,
                      { transform: [{ rotate: `${angle}deg` }] },
                    ]}
                  >
                    <View
                      style={[
                        styles.radialSpoke,
                        {
                          height: spokeH,
                          backgroundColor: mag > 0.7 ? '#F5A623' : '#2EE59D',
                        },
                      ]}
                    />
                  </View>
                );
              })}
              <View style={styles.radialCore}>
                <Text style={styles.radialCoreText}>
                  {isPlaying ? 'HI-FI' : 'IDLE'}
                </Text>
              </View>
            </View>
          )}

          {styleMode === 'particles' && (
            <View style={styles.particlesStage}>
              {Array.from({ length: PARTICLE_COUNT }).map((_, i) => {
                const mag = bars[i % bars.length] ?? 0.15;
                const xPct = ((i + 0.5) / PARTICLE_COUNT) * 92 + 4;
                const yPos = 12 + Math.round(mag * 78);
                const size = 6 + Math.round(mag * 11);
                const color =
                  i % 3 === 0 ? '#F5A623' : i % 3 === 1 ? '#2EE59D' : '#38BDF8';
                return (
                  <View
                    key={i}
                    style={[
                      styles.particleOrb,
                      {
                        left: `${xPct}%`,
                        bottom: yPos,
                        width: size,
                        height: size,
                        borderRadius: size / 2,
                        backgroundColor: color,
                        opacity: 0.45 + mag * 0.55,
                      },
                    ]}
                  />
                );
              })}
            </View>
          )}
        </View>

        {/* Precision Stereo VU Meter Strip */}
        <View style={styles.vuSection}>
          {(['L', 'R'] as const).map((ch) => {
            const lvl = ch === 'L' ? vuLevel.left : vuLevel.right;
            const segments = 16;
            const lit = Math.round(lvl * segments);
            return (
              <View key={ch} style={styles.vuRow}>
                <Text style={styles.vuLabel}>{ch}</Text>
                <View style={styles.vuBarTrack}>
                  {Array.from({ length: segments }).map((_, idx) => {
                    const active = idx < lit;
                    const segColor =
                      idx >= 13
                        ? '#FF4D5E'
                        : idx >= 10
                          ? '#F5A623'
                          : '#2EE59D';
                    return (
                      <View
                        key={idx}
                        style={[
                          styles.vuSeg,
                          {
                            backgroundColor: active
                              ? segColor
                              : 'rgba(255,255,255,0.08)',
                          },
                        ]}
                      />
                    );
                  })}
                </View>
              </View>
            );
          })}
        </View>
      </View>

      {/* Visualizer Mode Switcher Pills */}
      <View style={styles.modeRow}>
        {MODES.map((mode) => {
          const active = styleMode === mode;
          return (
            <TouchableOpacity
              key={mode}
              onPress={() => onChangeMode(mode)}
              activeOpacity={0.75}
              style={[
                styles.modePill,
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
                  styles.modePillText,
                  { color: active ? palette.accent : palette.textSecondary },
                ]}
              >
                {t.visualizerModes[mode]}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    width: '100%',
    gap: 10,
  },
  oledFrame: {
    borderRadius: 18,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: 12,
    overflow: 'hidden',
  },
  oledHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  oledHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  statusLed: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  oledMetaText: {
    color: '#94A3B8',
    fontSize: 10,
    fontWeight: '700',
    letterSpacing: 1.1,
    fontVariant: ['tabular-nums'],
  },
  dspBadge: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 6,
    backgroundColor: 'rgba(245, 166, 35, 0.14)',
    borderWidth: 1,
    borderColor: 'rgba(245, 166, 35, 0.35)',
  },
  dspBadgeText: {
    color: '#F5A623',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 0.9,
  },
  stage: {
    height: 112,
    width: '100%',
    justifyContent: 'flex-end',
    position: 'relative',
    overflow: 'hidden',
  },
  gridLineH1: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: '33%',
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  gridLineH2: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: '66%',
    height: 1,
    backgroundColor: 'rgba(255,255,255,0.04)',
  },
  spectrumRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    height: 106,
    width: '100%',
    gap: 3,
  },
  barColumn: {
    flex: 1,
    height: 106,
    justifyContent: 'flex-end',
    alignItems: 'center',
    position: 'relative',
  },
  barFill: {
    width: '100%',
    borderRadius: 3,
  },
  peakCap: {
    position: 'absolute',
    width: '100%',
    height: 2.5,
    borderRadius: 1,
  },
  waveRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 106,
    width: '100%',
  },
  waveCol: {
    flex: 1,
    height: 106,
    alignItems: 'center',
    position: 'relative',
  },
  waveStem: {
    position: 'absolute',
    width: 2,
    borderRadius: 1,
  },
  waveDot: {
    position: 'absolute',
  },
  radialStage: {
    height: 108,
    width: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  radialOuterRing: {
    position: 'absolute',
    width: 96,
    height: 96,
    borderRadius: 48,
    borderWidth: 1.5,
  },
  radialMidRing: {
    position: 'absolute',
    width: 68,
    height: 68,
    borderRadius: 34,
    borderWidth: 1.5,
  },
  radialSpokeWrap: {
    position: 'absolute',
    width: 4,
    height: 96,
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  radialSpoke: {
    width: 3,
    borderRadius: 2,
  },
  radialCore: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#0F141E',
    borderWidth: 1,
    borderColor: 'rgba(245, 166, 35, 0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  radialCoreText: {
    color: '#F5A623',
    fontSize: 9,
    fontWeight: '800',
    letterSpacing: 1,
  },
  particlesStage: {
    height: 108,
    width: '100%',
    position: 'relative',
  },
  particleOrb: {
    position: 'absolute',
  },
  vuSection: {
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: 'rgba(255,255,255,0.06)',
    gap: 5,
  },
  vuRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  vuLabel: {
    color: '#64748B',
    fontSize: 10,
    fontWeight: '800',
    width: 12,
  },
  vuBarTrack: {
    flex: 1,
    flexDirection: 'row',
    gap: 3,
    height: 5,
  },
  vuSeg: {
    flex: 1,
    borderRadius: 2,
  },
  modeRow: {
    flexDirection: 'row',
    gap: 6,
  },
  modePill: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 10,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modePillText: {
    fontSize: 11,
    fontWeight: '700',
  },
});
