import { useColorScheme } from 'react-native';

export const palettes = {
  light: {
    background: '#F6F5FA',
    surface: '#FFFFFF',
    surfaceAlt: '#EFEDF5',
    text: '#1C1B22',
    muted: '#6B6878',
    line: '#E7E5ED',
    primary: '#6750A4',
    primaryStrong: '#51378F',
    header: '#51378F',
    headerAccent: '#4967A8',
    onPrimary: '#FFFFFF',
    primarySoft: '#E9E2F7',
    blue: '#4967A8',
    blueSoft: '#E4EBF8',
    green: '#3F7358',
    greenSoft: '#E3F1E9',
    orange: '#89542F',
    orangeSoft: '#F8EBDD',
    red: '#944451',
    redSoft: '#F8E6E8',
    tab: '#6B6878',
    overlay: 'rgba(30, 26, 40, 0.48)',
  },
  dark: {
    background: '#1A1425',
    surface: '#241D33',
    surfaceAlt: '#302741',
    text: '#F2F0F8',
    muted: '#AAA6B5',
    line: '#40334F',
    primary: '#C2B3F2',
    primaryStrong: '#A995E6',
    header: '#493967',
    headerAccent: '#5674BE',
    onPrimary: '#2B2145',
    primarySoft: '#3D3052',
    blue: '#A9BCEC',
    blueSoft: '#2D344D',
    green: '#A3D0B4',
    greenSoft: '#293B37',
    orange: '#E7B88E',
    orangeSoft: '#463248',
    red: '#E9A9B2',
    redSoft: '#482B3C',
    tab: '#AAA6B5',
    overlay: 'rgba(0, 0, 0, 0.62)',
  },
} as const;

export type Theme = (typeof palettes)[keyof typeof palettes];
export type ThemeMode = 'light' | 'dark' | 'system';

export function useTheme(mode: ThemeMode = 'system'): Theme {
  const system = useColorScheme();
  return palettes[mode === 'system' ? system === 'dark' ? 'dark' : 'light' : mode];
}
