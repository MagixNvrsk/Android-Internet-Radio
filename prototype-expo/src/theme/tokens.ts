export interface HiFiPalette {
  isDark: boolean;
  bg: string;
  surface: string;
  surfaceElevated: string;
  surfaceInset: string;
  oledBg: string;
  border: string;
  borderStrong: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  accent: string;
  accentSoft: string;
  accentText: string;
  signal: string;
  signalSoft: string;
  crimson: string;
  crimsonSoft: string;
  warning: string;
  warningSoft: string;
  tabBarBg: string;
  miniPlayerBg: string;
  overlay: string;
}

export const DARK_PALETTE: HiFiPalette = {
  isDark: true,
  bg: '#0B0D11',
  surface: '#12161F',
  surfaceElevated: '#1A202D',
  surfaceInset: '#080A0E',
  oledBg: '#06080C',
  border: 'rgba(255, 255, 255, 0.08)',
  borderStrong: 'rgba(255, 255, 255, 0.16)',
  textPrimary: '#F3F5F8',
  textSecondary: '#A0AAB8',
  textMuted: '#687385',
  accent: '#F5A623',
  accentSoft: 'rgba(245, 166, 35, 0.16)',
  accentText: '#0B0D11',
  signal: '#2EE59D',
  signalSoft: 'rgba(46, 229, 157, 0.14)',
  crimson: '#FF4D5E',
  crimsonSoft: 'rgba(255, 77, 94, 0.16)',
  warning: '#FFB020',
  warningSoft: 'rgba(255, 176, 32, 0.14)',
  tabBarBg: '#0E121A',
  miniPlayerBg: '#161C28',
  overlay: 'rgba(4, 6, 10, 0.78)',
};

export const LIGHT_PALETTE: HiFiPalette = {
  isDark: false,
  bg: '#EFF2F6',
  surface: '#FFFFFF',
  surfaceElevated: '#F7F9FC',
  surfaceInset: '#E3E8F0',
  oledBg: '#0B0E14',
  border: 'rgba(15, 23, 42, 0.09)',
  borderStrong: 'rgba(15, 23, 42, 0.18)',
  textPrimary: '#111622',
  textSecondary: '#4B5568',
  textMuted: '#7C8698',
  accent: '#D97706',
  accentSoft: 'rgba(217, 119, 6, 0.13)',
  accentText: '#FFFFFF',
  signal: '#059669',
  signalSoft: 'rgba(5, 150, 105, 0.13)',
  crimson: '#E11D48',
  crimsonSoft: 'rgba(225, 29, 72, 0.13)',
  warning: '#D97706',
  warningSoft: 'rgba(217, 119, 6, 0.12)',
  tabBarBg: '#FFFFFF',
  miniPlayerBg: '#FFFFFF',
  overlay: 'rgba(15, 23, 42, 0.52)',
};

export const EQ_BAND_LABELS = ['60Hz', '230Hz', '910Hz', '3.6k', '14k'] as const;

export const EQ_PRESETS: Record<
  'normal' | 'classical' | 'dance' | 'hiphop' | 'jazz' | 'pop' | 'rock',
  [number, number, number, number, number]
> = {
  normal: [0, 0, 0, 0, 0],
  classical: [4, 2, -1, 3, 5],
  dance: [7, 4, 0, 3, 5],
  hiphop: [8, 5, 1, -1, 3],
  jazz: [3, 2, 4, 2, 4],
  pop: [-1, 3, 5, 3, -1],
  rock: [6, 3, -2, 4, 6],
};
