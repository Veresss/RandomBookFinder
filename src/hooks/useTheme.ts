import AsyncStorage from '@react-native-async-storage/async-storage';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useColorScheme } from 'react-native';

export type ThemePreference = 'system' | 'light' | 'dark';

export interface ThemePalette {
  isDark: boolean;
  paper: string;
  folio: string;
  linen: string;
  linenBorder: string;
  ink: string;
  mutedInk: string;
  cloth: string;
  clothPressed: string;
  onCloth: string;
  clothTint: string;
  bookmark: string;
  bookmarkTint: string;
  scrim: string;
  cardShadow: string;
  translucentBar: string;
}

const LIGHT_PALETTE: ThemePalette = {
  isDark: false,
  paper: '#F6F4EE',
  folio: '#FFFFFF',
  linen: '#EAE6DC',
  linenBorder: '#D8D2C5',
  ink: '#1B1E1D',
  mutedInk: '#59605C',
  cloth: '#1E4D3B',
  clothPressed: '#163B2D',
  onCloth: '#F6F4EE',
  clothTint: 'rgba(30, 77, 59, 0.11)',
  bookmark: '#8F2D36',
  bookmarkTint: 'rgba(143, 45, 54, 0.11)',
  scrim: 'rgba(20, 23, 22, 0.46)',
  cardShadow: 'rgba(27, 30, 29, 0.09)',
  translucentBar: 'rgba(246, 244, 238, 0.90)',
};

const DARK_PALETTE: ThemePalette = {
  isDark: true,
  paper: '#151817',
  folio: '#1E2220',
  linen: '#282D2A',
  linenBorder: '#373F3B',
  ink: '#F2EFE9',
  mutedInk: '#A3ABA6',
  cloth: '#3F9A78',
  clothPressed: '#348365',
  onCloth: '#0E1411',
  clothTint: 'rgba(63, 154, 120, 0.18)',
  bookmark: '#DC6A75',
  bookmarkTint: 'rgba(220, 106, 117, 0.18)',
  scrim: 'rgba(5, 7, 6, 0.68)',
  cardShadow: 'rgba(0, 0, 0, 0.36)',
  translucentBar: 'rgba(21, 24, 23, 0.90)',
};

const STORAGE_KEY = 'folio.theme.v1';

export function useTheme() {
  const systemScheme = useColorScheme();
  const [preference, setPreference] = useState<ThemePreference>('system');

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((stored) => {
        if (!active) return;
        if (stored === 'light' || stored === 'dark' || stored === 'system') {
          setPreference(stored);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const isDark =
    preference === 'system' ? systemScheme === 'dark' : preference === 'dark';

  const palette = useMemo(
    () => (isDark ? DARK_PALETTE : LIGHT_PALETTE),
    [isDark],
  );

  const toggleTheme = useCallback(() => {
    const next: ThemePreference = isDark ? 'light' : 'dark';
    setPreference(next);
    AsyncStorage.setItem(STORAGE_KEY, next).catch(() => {});
  }, [isDark]);

  return { palette, isDark, preference, toggleTheme };
}
