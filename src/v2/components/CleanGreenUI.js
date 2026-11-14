/**
 * Clean Green shared presentation primitives for Resident, Field Staff,
 * and React Native Web. Opt-in during the screen-by-screen migration.
 * No API, navigation, storage, permissions, or business-logic changes.
 */
import React, { useState } from 'react';
import {
  ActivityIndicator, Modal, Pressable, Text, View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useV2Theme } from '../design/ThemeProvider';
import { useAsyncAction } from '../hooks/useAsyncAction';
import { useToast } from './Toast';
import { CLEAN_GREEN } from '../design/cleanGreenDesign';

const S = CLEAN_GREEN.spacing;
const R = CLEAN_GREEN.radius;
const F = CLEAN_GREEN.font;

export function CleanConfirmationDialog({
  visible, title, message, confirmLabel = 'Confirm', onCancel, onConfirm,
}) {
  const { colors } = useV2Theme();
  return <Modal visible={!!visible} transparent animationType="fade"
    onRequestClose={onCancel} accessibilityViewIsModal>
    <View style={{ flex: 1, justifyContent: 'center', padding: S.md, backgroundColor: 'rgba(0,0,0,0.48)' }}>
      <View style={{ backgroundColor: colors.surface, borderRadius: R.card, padding: S.lg, gap: S.md, maxWidth: 440, width: '100%', alignSelf: 'center' }}>
        <Text accessibilityRole="header" style={[F.sectionTitle, { color: colors.text }]}>{title}</Text>
        <Text style={[F.body, { color: colors.textSecondary }]}>{message}</Text>
        <View style={{ flexDirection: 'row', gap: S.sm, justifyContent: 'flex-end', flexWrap: 'wrap' }}>
          <CleanButton variant="text" title="Cancel" onPress={onCancel} />
          <CleanButton variant="danger" title={confirmLabel} onPress={onConfirm} confirmationHandled />
        </View>
      </View>
    </View>
  </Modal>;
}

export function CleanButton({
  title, onPress, variant = 'primary', disabled = false, disabledReason,
  loading = false, style, icon, confirmationHandled = false,
  confirmationTitle = 'Confirm Action', confirmationMessage = 'Are you sure?',
}) {
  const { colors } = useV2Theme();
  const toast = useToast();
  const [confirmOpen, setConfirmOpen] = useState(false);
  const { run, loading: actionLoading } = useAsyncAction(onPress, error =>
    toast.show(error?.message || 'Unable to finish. Try again.', 'error'));
  const busy = loading || actionLoading;
  const blocked = disabled || busy || !onPress;
  const kind = ['primary', 'secondary', 'text', 'icon', 'danger'].includes(variant)
    ? variant : 'secondary';
  const destructive = kind === 'danger';
  const background = kind === 'primary' ? colors.primaryButton
    : kind === 'secondary' ? colors.secondaryButton
    : destructive ? colors.status.danger.background : 'transparent';
  const foreground = kind === 'primary' ? colors.primaryButtonText
    : kind === 'secondary' ? colors.secondaryButtonText
    : destructive ? colors.status.danger.text : colors.brand;
  const press = () => {
    if (blocked) return;
    if (destructive && !confirmationHandled) setConfirmOpen(true);
    else run();
  };
  const label = String(title || (kind === 'icon' ? 'Action' : 'Continue'));
  return <>
    <Pressable accessibilityRole="button" accessibilityLabel={label}
      accessibilityHint={blocked ? (disabledReason || 'Action currently unavailable') : undefined}
      accessibilityState={{ disabled: blocked, busy }}
      disabled={blocked} onPress={press}
      style={({ pressed }) => [{
        minHeight: CLEAN_GREEN.size.touch,
        minWidth: kind === 'icon' ? CLEAN_GREEN.size.touch : undefined,
        paddingHorizontal: kind === 'icon' ? 0 : S.md,
        paddingVertical: kind === 'text' ? S.xs : S.xs,
        borderRadius: R.input,
        backgroundColor: background,
        borderColor: kind === 'secondary' ? colors.border : background,
        borderWidth: kind === 'secondary' ? 1 : 0,
        justifyContent: 'center', alignItems: 'center',
        flexDirection: 'row', gap: S.xs,
        opacity: blocked ? 0.55 : pressed ? 0.82 : 1,
      }, style]}>
      {busy ? <ActivityIndicator color={foreground}/> : <>
        {icon ? <Ionicons name={icon} size={CLEAN_GREEN.size.icon} color={foreground} /> : null}
        {kind !== 'icon' ? <Text allowFontScaling style={[F.button, {
          color: foreground, flexShrink: 1, textAlign: 'center',
        }]}>{label}</Text> : null}
      </>}
    </Pressable>
    {destructive && !confirmationHandled ? <CleanConfirmationDialog
      visible={confirmOpen} title={confirmationTitle}
      message={confirmationMessage} confirmLabel={label}
      onCancel={() => setConfirmOpen(false)}
      onConfirm={() => { setConfirmOpen(false); run(); }}
    /> : null}
  </>;
}

export function CleanIconButton({ title, icon, onPress, ...props }) {
  if (!title) throw new Error('CleanIconButton requires an accessible title');
  return <CleanButton {...props} variant="icon" title={title} icon={icon} onPress={onPress}/>;
}

export function CleanCard({ children, style }) {
  const { colors } = useV2Theme();
  return <View style={[{
    backgroundColor: colors.surface, borderRadius: R.card,
    padding: S.md, borderColor: colors.border, borderWidth: 1,
  }, style]}>{children}</View>;
}

export function CleanListRow({
  title, subtitle, meta, icon, unread = false, onPress, trailing,
}) {
  const { colors } = useV2Theme();
  return <Pressable accessibilityRole={onPress ? 'button' : undefined}
    accessibilityLabel={String(title) + (subtitle ? ', ' + subtitle : '')}
    disabled={!onPress} onPress={onPress}
    style={({pressed}) => ({
      flexDirection: 'row', alignItems: 'center', minHeight: 56,
      gap: S.sm, paddingVertical: S.sm, paddingHorizontal: S.xs,
      opacity: pressed ? 0.78 : 1,
    })}>
    {icon ? <View style={{ width: 40, height: 40, borderRadius: R.input,
      justifyContent: 'center', alignItems: 'center', backgroundColor: colors.surfaceAlt }}>
      <Ionicons name={icon} size={20} color={colors.brand}/>
    </View> : null}
    <View style={{ flex: 1, minWidth: 0, gap: 2 }}>
      <Text style={[F.body, { color: colors.text, fontWeight: unread ? '700' : '600' }]}>{title}</Text>
      {subtitle ? <Text numberOfLines={2} style={[F.secondary, { color: colors.textSecondary }]}>{subtitle}</Text> : null}
    </View>
    {meta ? <Text style={[F.secondary, { color: colors.textSecondary }]}>{meta}</Text> : null}
    {trailing || (onPress ? <Ionicons name="chevron-forward" color={colors.textSecondary} size={20}/> : null)}
    {unread ? <View accessibilityLabel="Unread" style={{
      width: 7, height: 7, borderRadius: 4, backgroundColor: colors.brand,
    }}/> : null}
  </Pressable>;
}

export function CleanStatusChip({ label, tone = 'info' }) {
  const { colors } = useV2Theme();
  const status = colors.status?.[tone] || colors.status?.info;
  return <View style={{ alignSelf: 'flex-start', backgroundColor: status?.background || colors.surfaceAlt,
    borderRadius: R.pill, paddingHorizontal: S.sm, paddingVertical: S.xs }}>
    <Text style={[F.secondary, { fontWeight: '600', color: status?.text || colors.text }]}>{label}</Text>
  </View>;
}
