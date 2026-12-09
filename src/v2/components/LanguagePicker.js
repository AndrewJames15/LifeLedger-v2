import React, { useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { LANGUAGES, translate, useLanguage } from '../../language';
import { useV2Theme } from '../design/ThemeProvider';

export function LanguagePicker() {
  const choice = useLanguage(state => state.choice);
  const select = useLanguage(state => state.select);
  const { colors, typography, spacing, radii, sizing } = useV2Theme();
  const saveRevision = useRef(0);
  const [saveFailed, setSaveFailed] = useState(false);

  async function changeLanguage(code) {
    const revision = ++saveRevision.current;
    setSaveFailed(false);
    try {
      await select(code);
    } catch {
      if (revision === saveRevision.current) setSaveFailed(true);
    }
  }

  return (
    <View style={{ gap: spacing.sm, paddingVertical: spacing.sm }}>
      <Text style={[typography.label, { color: colors.text }]}>{translate('Language')}</Text>
      <View accessibilityRole="radiogroup" accessibilityLabel={translate('Language')}
        style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        {LANGUAGES.map(([code, label]) => {
          const selected = choice === code;
          return (
            <Pressable key={code} accessibilityRole="radio" accessibilityState={{ checked: selected }}
              accessibilityLabel={label} onPress={() => changeLanguage(code)}
              style={({ pressed }) => ({
                minHeight: sizing.mobileTouchTarget, minWidth: sizing.mobileTouchTarget,
                maxWidth: '100%', justifyContent: 'center', paddingHorizontal: spacing.md,
                paddingVertical: spacing.xs, borderWidth: 1, borderRadius: radii.md,
                opacity: pressed ? 0.8 : 1,
                borderColor: selected ? colors.primaryButton : colors.border,
                backgroundColor: selected ? colors.primaryButton : colors.surface,
              })}>
              <Text style={[typography.button, { color: selected ? colors.primaryButtonText : colors.text }]}>{label}</Text>
            </Pressable>
          );
        })}
      </View>
      {saveFailed ? (
        <Text accessibilityRole="alert" accessibilityLiveRegion="polite"
          style={[typography.caption, { color: colors.danger }]}>
          {translate('Language changed for this visit. Your device could not save it.')}
        </Text>
      ) : null}
    </View>
  );
}
