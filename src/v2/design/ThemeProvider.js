import React, { createContext, useContext, useMemo } from 'react';
import { useColorScheme } from 'react-native';
import { useAppearance, resolveAppearance } from '../../appearance';
import { getAdminMobileDesign } from '../../design/adminDesignTokens';
import { setActivePalette } from '../../theme';

const ThemeContext = createContext(null);
/** One theme source: reuse the existing persisted appearance store, not a second key. */
export function ThemeProvider({ children }) {
  const choice = useAppearance(s=>s.choice);
  const ready = useAppearance(s=>s.ready);
  const scheme = useColorScheme();
  const mode = resolveAppearance(choice, scheme);
  // Synchronize legacy C/liveStyleSheet colors before the navigation tree renders.
  setActivePalette(mode);
  const theme = useMemo(() => getAdminMobileDesign(mode), [mode]);
  const value = useMemo(() => ({
    ...theme, mode, ready,
    toggle: () => useAppearance.getState().select(mode === 'dark' ? 'light' : 'dark'),
    setMode: value => {
      if (value !== 'dark' && value !== 'light') throw new Error('Choose light or dark');
      return useAppearance.getState().select(value);
    },
  }), [theme, mode, ready]);
  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}
export function useV2Theme() {
  const value = useContext(ThemeContext);
  if (!value) throw new Error('useV2Theme requires ThemeProvider');
  return value;
}
