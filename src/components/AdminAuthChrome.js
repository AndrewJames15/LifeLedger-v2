/** LifeLedger HOA Admin-aligned mobile auth chrome — UI only. */
import { translate } from '../language';
import React from 'react';
import { Alert, Pressable, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { useAppearance } from '../appearance';
import { currentPalette } from '../theme';
import { adminColors } from '../design/adminDesignTokens';
import { useMobileDesign } from '../v2/design/ThemeProvider';
import { AppHeader } from './AppHeader';
import { Button as SharedButton } from '../v2/components/Button';
import { authTrace } from '../v2/debug/authTapTrace';

/** Non-hook palette accessor for LifeLedger's versioned liveStyleSheet factory. */
export function getAdminAuthColors() {
  return currentPalette().bg === adminColors.dark.background ? adminColors.dark : adminColors.light;
}

/** Only shows light/dark on auth surfaces; the saved device theme still hydrates as before. */
export function AdminAuthHeader({ subtitle = 'Subdivision management', onBack }) {
  const select = useAppearance(s => s.select);
  const { colors, mode, spacing, radii, sizing } = useMobileDesign();
  const dark = mode === 'dark';
  const toggle = () => {
    select(dark ? 'light' : 'dark').catch(e =>
      Alert.alert(translate("Could not change theme"), e?.message || translate("Try again.")));
  };
  const themeSwitch = (
    <Pressable accessibilityRole="switch" accessibilityLabel={translate("Dark appearance")}
      accessibilityState={{checked:dark}} onPress={toggle}
      style={{
        minWidth: sizing.themeSwitchWidth, minHeight: sizing.mobileTouchTarget,
        alignItems: 'center', justifyContent: 'center',
      }}>
      <View style={{
        width: sizing.themeSwitchWidth, height: sizing.themeSwitchHeight,
        borderRadius: radii.pill, backgroundColor: colors.surfaceAlt,
        flexDirection: 'row', alignItems: 'center', justifyContent: 'space-around',
      }}>
        <Ionicons name="sunny-outline" size={sizing.themeGlyph} color={colors.brand} />
        <Ionicons name="moon-outline" size={sizing.themeGlyph} color={colors.brand} />
        <View pointerEvents="none" style={{
          position: 'absolute', top: spacing.xs, left: dark ? sizing.themeThumbDarkLeft : spacing.xs,
          width: sizing.themeThumbSize, height: sizing.themeThumbSize, borderRadius: radii.pill,
          backgroundColor: colors.surface, borderWidth: 1, borderColor: colors.border,
        }} />
      </View>
    </Pressable>
  );
  return (
    <View style={{
      paddingHorizontal: spacing.lg, backgroundColor: colors.surface,
      borderBottomWidth: 1, borderBottomColor: colors.border,
    }}>
      <AppHeader title="LifeLedger HOA" subtitle={subtitle} onBack={onBack} right={themeSwitch} />
    </View>
  );
}

const googlePaths = Object.freeze([
  { fill:'#EA4335', d:'M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5Z' },
  { fill:'#4285F4', d:'M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6C44.4 38.03 46.98 31.88 46.98 24.55Z' },
  { fill:'#FBBC05', d:'M10.53 28.59A14.42 14.42 0 0 1 9.75 24c0-1.59.27-3.13.78-4.59l-7.98-6.2A23.82 23.82 0 0 0 0 24c0 3.87.93 7.52 2.55 10.79l7.98-6.2Z' },
  { fill:'#34A853', d:'M24 48c6.48 0 11.93-2.13 15.9-5.8l-7.73-6c-2.13 1.44-4.86 2.3-8.17 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.2C6.51 42.62 14.62 48 24 48Z' },
]);
export function AdminGoogleMark() {
  return <Svg width={20} height={20} viewBox="0 0 48 48" accessibilityElementsHidden>
    {googlePaths.map((p,i)=><Path key={i} fill={p.fill} d={p.d}/>)}
  </Svg>;
}

export function AdminAuthPrimaryButton({label,onPress,disabled=false,loading=false}) {
  return <SharedButton title={loading ? `${label}…` : label}
    onPress={() => { authTrace(label, 'onPress fired'); return onPress?.(); }}
    disabled={disabled} loading={loading} />;
}
