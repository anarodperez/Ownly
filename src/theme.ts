import { createContext, createElement, useContext, type ReactNode } from 'react';
import { useColorScheme } from 'react-native';

export const palettes = {
  light: {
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
    onPrimary: '#FFFFFF',
    primarySoft: '#E8DFF6',
    blue: '#3F5D99',
    blueSoft: '#E3EAF8',
    green: '#347257',
    greenSoft: '#E2F1E9',
    orange: '#89542F',
    orangeSoft: '#F8EBDD',
    red: '#944451',
    redSoft: '#F8E6E8',
    tab: '#625B70',
    overlay: 'rgba(29, 20, 48, 0.52)',
  },
  dark: {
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
  const dark = theme.background === palettes.dark.background;
  return {
    ...theme,
    background: theme.header,
    surface: theme.header,
    surfaceAlt: dark ? '#393541' : '#E8E5EF',
    text: '#FFFFFF',
    muted: dark ? '#E1D8F0' : '#F1EAF8',
    inputText: dark ? '#F0EDF5' : '#2B2830',
    inputMuted: dark ? '#BEB7C9' : '#6A6471',
    line: dark ? '#8B76B7' : '#BFA6E4',
    modalDivider: dark ? '#8B76B7' : '#D0B8ED',
    primary: dark ? '#D3C3FA' : '#E9DDFC',
    primaryStrong: dark ? '#E4D8FF' : '#FFFFFF',
    onPrimary: '#302244',
    primarySoft: dark ? '#5C4778' : '#685282',
    blue: dark ? '#C1D2FF' : '#DAE5FF',
    blueSoft: dark ? '#3D4F72' : '#405D85',
    green: dark ? '#B7E8CB' : '#D7F1E2',
    greenSoft: dark ? '#385B4B' : '#3D7055',
    red: dark ? '#FFC2CB' : '#FFE0E5',
    redSoft: dark ? '#704253' : '#754355',
    tab: '#F1EAF8',
  } as unknown as Theme;
}

export function useTheme(mode: ThemeMode = 'system'): Theme {
  const scopedTheme = useContext(ThemeScopeContext);
  const system = useColorScheme();
  return scopedTheme ?? palettes[mode === 'system' ? system === 'dark' ? 'dark' : 'light' : mode];
}
