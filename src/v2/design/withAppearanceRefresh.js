import React from 'react';
import { useColorScheme } from 'react-native';
import { useAppearance } from '../../appearance';
import { useLanguage } from '../../language';

/**
 * React Navigation may keep a legacy screen mounted while the theme context changes.
 * Legacy screens read colors through C/liveStyleSheet but do not all subscribe to
 * appearance. This stable wrapper subscribes for them and renders the SAME screen
 * component type, preserving its hooks, form state, route, and scroll position.
 *
 * Create wrappers only at module scope, never inside a navigator's render.
 */
export function withAppearanceRefresh(ScreenComponent) {
  function AppearanceAwareScreen(props) {
    useAppearance(state => state.choice);
    useLanguage(state => state.choice);
    useColorScheme(); // also react to device theme while the internal choice is 'system'
    return <ScreenComponent {...props} />;
  }
  AppearanceAwareScreen.displayName = `AppearanceAware(${ScreenComponent.displayName || ScreenComponent.name || 'Screen'})`;
  return AppearanceAwareScreen;
}
