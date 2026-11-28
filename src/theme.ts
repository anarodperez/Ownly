import { createContext, createElement, useContext, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

export const palettes = {
  light: {
    scheme: 'light',
    background: '#F3F0F9',
    surface: '#FFFFFF',
    surfaceAlt: '#EEE9F7',
    surfaceShadow: '0 4px 14px rgba(63, 43, 104, 0.09)',
    modalShadow: '0 -8px 24px rgba(37, 22, 66, 0.16)',
    text: '#1C1B22',
    muted: '#625B70',
    inputText: '#2B2830',
    inputMuted: '#6A6471',
    line: '#DED6EC',
    modalDivider: '#BFA6E4',
    primary: '#6849AA',
    primaryStrong: '#4E328C',
    header: '#51378F',
    headerAccent: '#4967A8',
    closeBackground: '#26242B',
    closeForeground: '#FFFFFF',
    onPrimary: '#FFFFFF',
    primarySoft: '#E8DFF6',
    blue: '#4967A8',
    blueSoft: '#E3EAF8',
    green: '#347257',
    greenSoft: '#E2F1E9',
    orange: '#89542F',
    orangeSoft: '#F8EBDD',
    red: '#944451',
    redSoft: '#F8E6E8',
    tab: '#625B70',
    pressOverlay: 'rgba(104, 73, 170, 0.18)',
    pressGlow: '0 0 16px rgba(104, 73, 170, 0.18)',
    overlay: 'rgba(29, 20, 48, 0.52)',
  },
  dark: {
    scheme: 'dark',
    background: '#171221',
    surface: '#221A31',
    surfaceAlt: '#302540',
    surfaceShadow: '0 5px 16px rgba(0, 0, 0, 0.22)',
    modalShadow: '0 -8px 24px rgba(0, 0, 0, 0.28)',
    text: '#F2F0F8',
    muted: '#C0B8CE',
    inputText: '#F0EDF5',
    inputMuted: '#BEB7C9',
    line: '#493B60',
    modalDivider: '#8B76B7',
    primary: '#AD91EF',
    primaryStrong: '#C4AFF7',
    header: '#493967',
    headerAccent: '#5674BE',
    closeBackground: '#F2A0A5',
    closeForeground: '#32191E',
    onPrimary: '#211533',
    primarySoft: '#3D3057',
    blue: '#9CB7F1',
    blueSoft: '#29344F',
    green: '#9BD3B3',
    greenSoft: '#263B36',
    orange: '#E7B88E',
    orangeSoft: '#463248',
    red: '#E9A9B2',
    redSoft: '#482B3C',
    tab: '#C0B8CE',
    pressOverlay: 'rgba(194, 179, 242, 0.20)',
    pressGlow: '0 0 18px rgba(194, 179, 242, 0.22)',
    overlay: 'rgba(8, 5, 15, 0.70)',
  },
} as const;

export type Theme = (typeof palettes)[keyof typeof palettes];
export type ThemeMode = 'light' | 'dark' | 'system';

const ThemeScopeContext = createContext<Theme | null>(null);

export function ThemeScope({ theme, children }: { theme: Theme; children: ReactNode }) {
  return createElement(ThemeScopeContext.Provider, { value: theme }, children);
}

export function modalTheme(theme: Theme): Theme {
  const dark = theme.scheme === 'dark';
  return {
    ...theme,
    background: dark ? '#17131F' : '#F8F6FB',
    surface: dark ? '#201A2A' : '#FFFFFF',
    surfaceAlt: dark ? '#2B2338' : '#F2EEF8',
    surfaceShadow: dark ? '0 8px 24px rgba(0, 0, 0, 0.28)' : '0 8px 24px rgba(63, 43, 104, 0.09)',
    modalShadow: dark ? '0 -10px 32px rgba(0, 0, 0, 0.38)' : '0 -10px 32px rgba(63, 43, 104, 0.14)',
    text: dark ? '#F4F0F8' : '#1C1B22',
    muted: dark ? '#C0B8CE' : '#625B70',
    inputText: dark ? '#F4F0F8' : '#2B2830',
    inputMuted: dark ? '#BEB7C9' : '#6A6471',
    line: dark ? '#443753' : '#E3DDED',
    modalDivider: dark ? '#362B43' : '#EAE5F1',
    primary: dark ? '#C2B3F2' : '#6849AA',
    primaryStrong: dark ? '#D8C9FF' : '#4E328C',
    header: dark ? '#1A1522' : '#F8F6FB',
    headerAccent: dark ? '#C2B3F2' : '#6849AA',
    onPrimary: dark ? '#241A33' : '#FFFFFF',
    primarySoft: dark ? '#362B49' : '#EEE7F8',
    blue: theme.blue,
    blueSoft: theme.blueSoft,
    green: dark ? '#82D6AE' : '#18794E',
    greenSoft: dark ? '#203A32' : '#E6F5ED',
    orange: dark ? '#F0BD83' : '#9A5A12',
    orangeSoft: dark ? '#3D3025' : '#FFF3E4',
    red: dark ? '#FF9E9A' : '#B42318',
    redSoft: dark ? '#432B30' : '#FDECEA',
    tab: dark ? '#C0B8CE' : '#625B70',
    overlay: dark ? 'rgba(8, 5, 15, 0.68)' : 'rgba(29, 20, 48, 0.48)',
  } as unknown as Theme;
}

export function useTheme(mode: ThemeMode = 'system'): Theme {
  const scopedTheme = useContext(ThemeScopeContext);
  const system = useColorScheme();
  return scopedTheme ?? palettes[mode === 'system' ? system === 'dark' ? 'dark' : 'light' : mode];
}
