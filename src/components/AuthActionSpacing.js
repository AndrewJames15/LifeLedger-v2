/**
 * Consistent, accessible auth links and contextual guidance.
 * Uses the existing Admin token/theme system and the working AuthPressable
 * handler. No auth, navigation, storage or Supabase logic lives here.
 */
import React from 'react';
import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AuthPressable } from '../v2/components/AuthPressable';
import { useV2Theme } from '../v2/design/ThemeProvider';
import { adminRadii, adminSpacing, adminTypography } from '../design/adminDesignTokens';

/** 48dp text action; link groups keep an 8dp gap and a 16dp section margin. */
export function AuthTextAction({ action, onPress, label, prefix, align = 'center', style, disabled = false }) {
  const { colors } = useV2Theme();
  return (
    <AuthPressable
      action={action}
      onPress={onPress}
      disabled={disabled}
      accessibilityLabel={`${prefix || ''} ${label}`.trim()}
      style={[{
        minHeight: 48,
        paddingVertical: adminSpacing.sm,
        paddingHorizontal: adminSpacing.sm,
        justifyContent: 'center',
        alignItems: align === 'right' ? 'flex-end' : align === 'left' ? 'flex-start' : 'center',
        opacity: disabled ? 0.55 : 1,
      }, style]}
    >
      <Text style={{ ...adminTypography.button, color: colors.brand, textAlign: align === 'right' ? 'right' : align === 'left' ? 'left' : 'center' }}>
        {prefix ? <Text style={{ color: colors.textSecondary, fontWeight: '400' }}>{prefix}</Text> : null}
        {label}
      </Text>
    </AuthPressable>
  );
}

export function AuthLinkGroup({ children, style }) {
  return (
    <View style={[{ marginTop: adminSpacing.lg, gap: adminSpacing.sm }, style]}>
      {children}
    </View>
  );
}

/** One concise explanation per auth screen; visually distinct from action links. */
export function AuthInfoNote({ children, style }) {
  const { colors } = useV2Theme();
  return (
    <View
      accessibilityRole="text"
      style={[{
        flexDirection: 'row', alignItems: 'flex-start', gap: adminSpacing.sm,
        marginTop: adminSpacing.xl, padding: adminSpacing.md,
        borderWidth: 1, borderRadius: adminRadii.md,
        backgroundColor: colors.notice.background,
        borderColor: colors.notice.border,
      }, style]}
    >
      <Ionicons name="information-circle-outline" size={20} color={colors.notice.text} />
      <Text style={{ ...adminTypography.caption, color: colors.notice.text, flex: 1 }}>
        {children}
      </Text>
    </View>
  );
}
