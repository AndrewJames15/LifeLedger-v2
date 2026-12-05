import React from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useMobileDesign } from '../v2/design/ThemeProvider';

export function HeaderAction({ icon, label, onPress, disabled = false, count = 0, showLabel = false }) {
  const { colors, spacing, radii, typography, sizing } = useMobileDesign();
  const { width, fontScale } = useWindowDimensions();
  const visibleLabel = showLabel && width >= 420 && fontScale < 1.25;
  const badge = count > 99 ? '99+' : String(count);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={count > 0 ? `${label}, ${count} unread` : label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => ({
        minHeight: sizing.mobileTouchTarget, minWidth: sizing.mobileTouchTarget,
        flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
        paddingHorizontal: spacing.sm, gap: spacing.xs, borderRadius: radii.md,
        backgroundColor: colors.surfaceAlt, opacity: disabled ? 0.55 : pressed ? 0.75 : 1,
      })}
    >
      <Ionicons name={icon} size={21} color={colors.brand} />
      {visibleLabel ? <Text style={[typography.label, { color: colors.text }]}>{label}</Text> : null}
      {count > 0 ? (
        <View style={{
          minWidth: 18, minHeight: 18, paddingHorizontal: spacing.xs, borderRadius: radii.pill,
          backgroundColor: colors.status.danger.background, alignItems: 'center', justifyContent: 'center',
          ...(!visibleLabel && { position: 'absolute', top: 2, right: 1 }),
        }}>
          <Text style={{ fontSize: 10, lineHeight: 14, fontWeight: '700', color: colors.status.danger.text }}>{badge}</Text>
        </View>
      ) : null}
    </Pressable>
  );
}

export function AppHeader({ title, subtitle, onBack, right, icon = 'home-outline' }) {
  const { colors, spacing, radii, typography, sizing } = useMobileDesign();
  return (
    <View style={{
      minHeight: sizing.headerHeight, flexDirection: 'row', alignItems: 'center',
      gap: spacing.md, paddingVertical: spacing.sm,
    }}>
      {onBack ? <HeaderAction icon="arrow-back" label="Back" onPress={onBack} /> : (
        <View style={{
          width: 44, height: 44, borderRadius: radii.md, backgroundColor: colors.surfaceAlt,
          alignItems: 'center', justifyContent: 'center',
        }}>
          <Ionicons name={icon} size={22} color={colors.brand} />
        </View>
      )}
      <View style={{ flex: 1, minWidth: 0, gap: spacing.xs }}>
        <Text accessibilityRole="header" numberOfLines={2} style={[typography.pageTitle, { color: colors.text }]}>
          {title}
        </Text>
        {subtitle ? (
          <Text numberOfLines={2} style={[typography.caption, { color: colors.textSecondary }]}>{subtitle}</Text>
        ) : null}
      </View>
      {right}
    </View>
  );
}
