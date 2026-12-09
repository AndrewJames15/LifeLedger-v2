import { translate } from '../language';
import React, { forwardRef, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, Text, TextInput, View, useWindowDimensions } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { AdminAuthHeader } from './AdminAuthChrome';
import { AuthPressable } from '../v2/components/AuthPressable';
import { useV2Theme } from '../v2/design/ThemeProvider';
import { LanguagePicker } from '../v2/components/LanguagePicker';

export function AuthFormLayout({ title, description, subtitle, footer, onBack, children }) {
  const { colors, spacing, radii, sizing, typography, cardShadow } = useV2Theme();
  const { width, fontScale } = useWindowDimensions();
  const compact = width < sizing.compactWidth || fontScale >= sizing.largeFontScale;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: colors.background }}>
      <AdminAuthHeader subtitle={subtitle} onBack={onBack} />
      <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <ScrollView keyboardShouldPersistTaps="handled" keyboardDismissMode="on-drag"
          contentContainerStyle={{
            flexGrow: 1, justifyContent: compact ? 'flex-start' : 'center', alignItems: 'center',
            paddingHorizontal: compact ? spacing.md : sizing.mobileSideGutter,
            paddingTop: spacing.lg, paddingBottom: spacing.xl,
          }}>
          <View style={{ width: '100%', maxWidth: sizing.loginCardMaxWidth, gap: spacing.md }}>
            <View style={{
              borderWidth: sizing.borderWidth, borderColor: colors.border, borderRadius: radii.lg,
              backgroundColor: colors.surface, padding: compact ? spacing.lg : sizing.loginCardPadding,
              gap: spacing.lg, ...cardShadow,
            }}>
              <View style={{ gap: spacing.xs }}>
                <Text accessibilityRole="header" style={[typography.pageTitle, { color: colors.text }]}>{title}</Text>
                {description ? <Text style={[typography.body, { color: colors.textSecondary }]}>{description}</Text> : null}
              </View>
              {children}
            </View>
            {footer}
            <LanguagePicker />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export const AuthField = forwardRef(function AuthField({
  label, hint, trailing, editable = true, onFocus, onBlur, ...inputProps
}, ref) {
  const { colors, spacing, radii, sizing, typography } = useV2Theme();
  const [focused, setFocused] = useState(false);
  return (
    <View style={{ gap: spacing.xs }}>
      <Text style={[typography.label, { color: colors.text }]}>{label}</Text>
      <View style={{
        flexDirection: 'row', alignItems: 'center', borderWidth: sizing.borderWidth, borderRadius: radii.md,
        borderColor: focused ? colors.focus : colors.inputBorder, backgroundColor: colors.inputBackground,
      }}>
        <TextInput ref={ref} accessibilityLabel={label} editable={editable}
          autoCapitalize="none" autoCorrect={false} placeholderTextColor={colors.textSecondary}
          selectionColor={colors.focus}
          onFocus={event => { setFocused(true); onFocus?.(event); }}
          onBlur={event => { setFocused(false); onBlur?.(event); }}
          style={[typography.input, {
            flex: 1, minWidth: 0, minHeight: sizing.loginInputHeight,
            paddingHorizontal: spacing.md, paddingVertical: spacing.sm, color: colors.text,
          }]}
          {...inputProps} />
        {trailing}
      </View>
      {hint ? <Text style={[typography.caption, { color: colors.textSecondary }]}>{hint}</Text> : null}
    </View>
  );
});

export const AuthPasswordField = forwardRef(function AuthPasswordField({ label, editable = true, ...inputProps }, ref) {
  const { colors, sizing } = useV2Theme();
  const [visible, setVisible] = useState(false);
  return (
    <AuthField ref={ref} {...inputProps} label={label} editable={editable} secureTextEntry={!visible}
      trailing={
        <AuthPressable action={`${visible ? 'Hide' : 'Show'} ${label.toLowerCase()}`}
          disabled={!editable} onPress={() => setVisible(value => !value)} hitSlop={0}
          style={{ minWidth: sizing.mobileTouchTarget, minHeight: sizing.mobileTouchTarget, alignItems: 'center', justifyContent: 'center' }}>
          <Ionicons name={visible ? 'eye-off-outline' : 'eye-outline'} size={20} color={colors.textSecondary} />
        </AuthPressable>
      } />
  );
});

export function AuthFeedback({ message, success = false }) {
  const { colors, spacing, radii, typography } = useV2Theme();
  if (!message) return null;
  const tone = success ? colors.notice : colors.noticeError;
  return (
    <View style={{
      flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm,
      backgroundColor: tone.background, borderColor: tone.border, borderWidth: 1,
      borderRadius: radii.md, padding: spacing.md,
    }}>
      <Ionicons name={success ? 'mail-outline' : 'alert-circle-outline'} size={18} color={tone.text} />
      <Text accessibilityRole={success ? undefined : 'alert'} accessibilityLiveRegion="polite"
        style={[typography.body, { color: tone.text, flex: 1 }]}>{message}</Text>
    </View>
  );
}

export function AuthDivider() {
  const { colors, spacing, typography } = useV2Theme();
  const line = { height: 1, flex: 1, backgroundColor: colors.border };
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
      <View style={line} />
      <Text style={[typography.caption, { color: colors.textSecondary }]}>{translate("or")}</Text>
      <View style={line} />
    </View>
  );
}
