// LifeLedger UI polish (presentation-only), patch 2026-11-09
import { RADII } from './theme';
import { SPACE, TYPE } from './theme';
import { liveStyleSheet } from './theme';
import React, { useState } from 'react';
import {
  View, Text, ScrollView, Pressable, Modal, TextInput, StyleSheet,
  KeyboardAvoidingView, Platform, Switch, useWindowDimensions, ActivityIndicator,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { ReliablePressable } from './components/ReliableActionButton';
import { Ionicons } from '@expo/vector-icons';
import { C, R, LAYOUT, ELEVATION } from './theme';

// A soft, barely-there lift instead of a hard border — reads as "placed on
// the page" rather than "boxed in", which is most of what makes a UI feel
// hand-built instead of templated.
const LIFT = Platform.select({
  ios: ELEVATION.card,
  android: { elevation: 1.5 },
  default: {},
});

export const Screen = ({ title, subtitle, children, scrollRef, maxWidth = LAYOUT.contentMaxWidth }) => {
  const screenInsets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const gutter = width < 480 ? LAYOUT.mobileGutter : width < 900 ? LAYOUT.tabletGutter : LAYOUT.desktopGutter;
  return (
  <SafeAreaView style={s.screen} edges={['top']}>
    <ScrollView ref={scrollRef} contentContainerStyle={{ width:'100%', maxWidth, alignSelf:'center', paddingHorizontal:gutter, paddingTop: SPACE.lg, paddingBottom: (SPACE['3xl'] + screenInsets.bottom + SPACE.xl) }} keyboardShouldPersistTaps="handled">
      {title ? <Text style={s.h1}>{title}</Text> : null}
      {subtitle ? <Text style={s.sub}>{subtitle}</Text> : null}
      {children}
    </ScrollView>
  </SafeAreaView>
  );
};

export const SectionTitle = ({ children, action, onAction }) => (
  <View style={s.secRow}>
    <Text style={s.secTitle}>{children}</Text>
    {action ? <Pressable accessibilityRole="button" accessibilityLabel={action}
      onPress={onAction} hitSlop={8} style={({pressed})=>[s.secTap,pressed&&s.pressed]}>
      <Text style={s.secAction}>{action}</Text>
    </Pressable> : null}
  </View>
);

export const Row = ({ title, meta, amount, tone, right, onPress, onLongPress, progress, progressColor, style }) => (
  <Pressable
    onPress={onPress}
    onLongPress={onLongPress}
    accessibilityRole={onPress || onLongPress ? 'button' : undefined}
    accessibilityLabel={[title, meta, amount].filter(x=>typeof x==='string'||typeof x==='number').join(', ')}
    style={({pressed})=>[s.row, { flexDirection: 'column', alignItems: 'stretch', gap: 0 },
      tone === 'overdue' && s.rowOverdue, tone === 'paid' && { opacity: 0.55 },
      pressed && (onPress||onLongPress) && s.pressed, style]}
  >
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACE.sm }}>
      <View style={{ flex: 1 }}>
        <Text style={s.rowTitle}>{title}</Text>
        {meta ? <Text style={s.rowMeta}>{meta}</Text> : null}
      </View>
      {right}
      {amount != null ? <Text style={s.rowAmt}>{amount}</Text> : null}
    </View>
    {progress != null ? <Progress pct={progress} color={progressColor} /> : null}
  </Pressable>
);

export const Stat = ({ label, value, color }) => (
  <View style={s.stat}>
    <Text style={s.statLabel}>{label}</Text>
    <Text style={[s.statVal, color && { color }]}>{value}</Text>
  </View>
);

export const StatGrid = ({ children }) => <View style={s.grid}>{children}</View>;

export const Pill = ({ text, tone = 'ok' }) => (
  <View style={[s.pill, tone === 'warn' && { backgroundColor: C.goldDim }, tone === 'bad' && { backgroundColor: C.dangerDim }]}>
    <Text style={[s.pillText, tone === 'warn' && { color: C.gold }, tone === 'bad' && { color: C.danger }]}>{text}</Text>
  </View>
);

export const Progress = ({ pct, color = C.primary, track = C.line }) => (
  <View style={[s.track, { backgroundColor: track }]}>
    <View style={{ width: `${Math.min(100, Math.max(0, pct))}%`, height: '100%', backgroundColor: color, borderRadius: RADII.pill }} />
  </View>
);

export const Btn = ({ label, onPress, ghost, small, disabled = false, loading = false, accessibilityLabel }) => (
  <ReliablePressable loading={loading} onPress={onPress} disabled={disabled || loading} accessibilityRole="button"
    accessibilityLabel={accessibilityLabel || label}
    accessibilityState={{ disabled: !!(disabled || loading), busy: !!loading }}
    style={({ pressed }) => [s.btn, ghost && s.btnGhost,
      small && { paddingHorizontal: SPACE.md }, (disabled || loading) && s.btnDisabled,
      pressed && !(disabled || loading) && s.pressed]}>
    <Text numberOfLines={2} style={[s.btnText, ghost && { color: C.ink },
      small && { fontSize: TYPE.xs }, loading && { opacity: 0 }]}>{label}</Text>
    {loading ? <ActivityIndicator color={ghost ? C.primary : C.onPrimary}
      style={s.btnSpinner} accessibilityLabel="Loading" /> : null}
  </ReliablePressable>
);

export const BtnRow = ({ children }) => (
  <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: SPACE.md }} contentContainerStyle={{ gap: SPACE.sm, paddingVertical: SPACE.xs }}>
    {children}
  </ScrollView>
);

export const Empty = ({ text, title, icon = 'file-tray-outline', actionLabel, onAction }) => (
  <View style={s.emptyCard}>
    <Ionicons name={icon} color={C.muted} size={25} accessibilityElementsHidden />
    {title ? <Text style={s.emptyTitle}>{title}</Text> : null}
    <Text style={s.empty}>{text}</Text>
    {actionLabel && onAction ? <Btn ghost small label={actionLabel} onPress={onAction} /> : null}
  </View>
);

/**
 * A grouped settings-style list: one rounded card, hairline dividers between
 * rows, no gap between items. This is the "real app settings" look (iOS
 * Settings, Android system settings) rather than a stack of separate boxes.
 */
export const Group = ({ children, footer }) => {
  const rows = React.Children.toArray(children).filter(Boolean);
  return (
    <View style={{ marginBottom: SPACE.xl }}>
      <View style={s.group}>
        {rows.map((child, i) => (
          <View key={i} style={i < rows.length - 1 ? s.groupDivider : undefined}>{child}</View>
        ))}
      </View>
      {footer ? <Text style={s.groupFooter}>{footer}</Text> : null}
    </View>
  );
};

export const GroupRow = ({ icon, tint = C.primary, title, subtitle, value, right, onPress, onLongPress, destructive }) => (
  <Pressable onPress={onPress} onLongPress={onLongPress} disabled={!onPress && !onLongPress}
    accessibilityRole={onPress||onLongPress?'button':undefined} accessibilityLabel={title}
    style={({pressed})=>[s.gRow,pressed&&(onPress||onLongPress)&&s.pressed]}>
    {icon ? (
      <View style={[s.gIcon, { backgroundColor: destructive ? C.dangerDim : tint + '1A' }]}>
        <Ionicons name={icon} size={16} color={destructive ? C.danger : tint} />
      </View>
    ) : null}
    <View style={{ flex: 1 }}>
      <Text style={[s.gTitle, destructive && { color: C.danger }]}>{title}</Text>
      {subtitle ? <Text style={s.gSub}>{subtitle}</Text> : null}
    </View>
    {value ? <Text style={s.gValue}>{value}</Text> : null}
    {right}
    {onPress && !right && !value ? <Ionicons name="chevron-forward" size={16} color={C.line} /> : null}
  </Pressable>
);

export const GroupSwitch = (props) => {
  const { value, onValueChange, ...rest } = props;
  return <GroupRow {...rest} right={<Switch value={value} onValueChange={onValueChange} trackColor={{ true: C.primary, false: C.line }} thumbColor="#fff" />} />;
};

/** Bottom-sheet form. fields: [{key,label,numeric,placeholder,default,options}] */
export const FormSheet = ({ visible, title, fields, submitLabel = 'Save', onSubmit, onClose }) => {
  const [vals, setVals] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [validationError, setValidationError] = useState('');
  const lock = React.useRef(false);
  React.useEffect(() => {
    if (visible) {
      setVals(Object.fromEntries(fields.map((f) => [f.key, f.default != null ? String(f.default) : ''])));
      setValidationError('');
    }
  }, [visible]);
  const close = () => { if (!lock.current) onClose?.(); };
  const submit = async () => {
    if (lock.current) return;
    const out = {};
    for (const f of fields) {
      const v = vals[f.key];
      if (f.required !== false && (v == null || !String(v).trim())) {
        setValidationError(`Complete the ${f.label || f.key} field.`);
        return;
      }
      if (f.numeric && v != null && String(v).trim() && !Number.isFinite(Number(v))) {
        setValidationError(`Enter a valid number for ${f.label || f.key}.`);
        return;
      }
      out[f.key] = f.numeric && v != null && String(v).trim() ? Number(v) : v;
    }
    lock.current = true;
    setSubmitting(true);
    setValidationError('');
    try {
      const result = await onSubmit(out);
      if (result === false) throw new Error('The action was not saved. Please review your details and retry.');
      onClose?.();
    } catch (e) {
      // Preserve typed values and keep the form visible if saving fails.
      setValidationError(e?.message || 'Could not save your changes. Please try again.');
    } finally {
      lock.current = false;
      setSubmitting(false);
    }
  };
  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={close}>
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={s.backdrop}>
        <Pressable style={{ flex: 1 }} disabled={submitting} onPress={close} />
        <View style={s.sheet}>
          <View style={s.sheetHead}>
            <Text style={s.sheetTitle}>{title}</Text>
            <Pressable onPress={close} disabled={submitting} accessibilityRole="button" accessibilityLabel="Close form"
              style={s.sheetClose} hitSlop={8}><Ionicons name="close" size={23} color={C.muted} /></Pressable>
          </View>
          <ScrollView style={s.sheetScroll} keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ paddingBottom: SPACE.sm }}>
          {fields.map((f) => (
            <View key={f.key} style={{ marginBottom: SPACE.sm }}>
              <Text style={s.label}>{f.label}</Text>
              {f.options ? (
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: SPACE.sm }}>
                  {f.options.map((o) => (
                    <Pressable key={o.value} disabled={submitting} accessibilityRole="button"
                      accessibilityLabel={o.label} accessibilityState={{ selected: vals[f.key] === o.value }}
                      onPress={() => setVals(old => ({ ...old, [f.key]: o.value }))}
                      style={[s.opt, vals[f.key] === o.value && s.optOn]}>
                      <Text style={[s.optText, vals[f.key] === o.value && { color: C.onPrimary }]}>{o.label}</Text>
                    </Pressable>
                  ))}
                </View>
              ) : (
                <TextInput
                  style={s.input}
                  value={vals[f.key]}
                  editable={!submitting}
                  placeholder={f.placeholder || `Enter ${String(f.label || f.key).toLowerCase()}`}
                  placeholderTextColor={C.muted}
                  accessibilityLabel={f.label || f.key}
                  keyboardType={f.numeric ? 'numeric' : 'default'}
                  onChangeText={(t) => setVals(old => ({ ...old, [f.key]: t }))}
                />
              )}
              {f.help ? <Text style={s.fieldHint}>{f.help}</Text> : null}
            </View>
          ))}
          {validationError ? <Text accessibilityRole="alert" style={{ color: C.danger, marginBottom: SPACE.md }}>{validationError}</Text> : null}
          <Btn label={submitLabel} onPress={submit} disabled={submitting} loading={submitting} />
          </ScrollView>
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
};

const s = liveStyleSheet(() => StyleSheet.create({
  screen: { flex: 1, backgroundColor: C.bg },
  h1: { fontSize: TYPE.xl, lineHeight: 32, fontWeight: '700', color: C.ink, marginTop: SPACE.xs },
  sub: { fontSize: TYPE.sm, lineHeight: 20, color: C.muted, marginTop: SPACE.xs, marginBottom: SPACE.md },
  secRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: SPACE.sm, marginTop: SPACE.xl, marginBottom: SPACE.sm },
  secTap: { minHeight: 44, justifyContent: 'center', paddingHorizontal: SPACE.sm },
  pressed: { opacity: 0.78 },
  secTitle: { fontSize: TYPE.md, lineHeight: 24, fontWeight: '700', color: C.ink },
  secAction: { fontSize: TYPE.xs, fontWeight: '600', color: C.primary },
  row: {
    minHeight: LAYOUT.touchMinHeight, backgroundColor: C.card, borderWidth: StyleSheet.hairlineWidth, borderColor: C.line, borderRadius: R,
    paddingVertical: SPACE.md, paddingHorizontal: SPACE.md, flexDirection: 'row', alignItems: 'center', gap: SPACE.sm, marginBottom: SPACE.sm,
    ...LIFT,
  },
  rowOverdue: { borderColor: C.danger, backgroundColor: C.dangerDim },
  rowTitle: { fontSize: TYPE.sm, lineHeight: 20, fontWeight: '600', color: C.ink },
  rowMeta: { fontSize: TYPE.xs, lineHeight: 18, color: C.muted, marginTop: SPACE.xs },
  rowAmt: { fontSize: TYPE.sm, fontWeight: '700', color: C.ink },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACE.sm, marginBottom: SPACE.lg },
  stat: { minWidth: 140, flexBasis: '44%', backgroundColor: C.card, borderWidth: StyleSheet.hairlineWidth, borderColor: C.line, borderRadius: R, padding: SPACE.md, flexGrow: 1, ...LIFT },
  statLabel: { fontSize: TYPE.xs, color: C.muted, marginBottom: SPACE.xs },
  statVal: { fontSize: TYPE.lg, fontWeight: '700', color: C.ink },
  pill: { backgroundColor: C.primaryDim, paddingHorizontal: SPACE.sm, paddingVertical: SPACE.xs, borderRadius: RADII.pill },
  pillText: { fontSize: TYPE.xs, fontWeight: '700', color: C.primary },
  track: { height: 7, borderRadius: RADII.pill, overflow: 'hidden', marginTop: SPACE.sm },
  btn: { minHeight: LAYOUT.touchMinHeight, justifyContent: 'center', backgroundColor: C.primary,
    paddingVertical: SPACE.sm, paddingHorizontal: SPACE.lg, borderRadius: RADII.md,
    alignItems: 'center', borderWidth: 1, borderColor: C.primary },
  btnGhost: { backgroundColor: C.card, borderColor: C.line },
  btnDisabled: { opacity: 0.46 },
  btnText: { color: C.onPrimary, fontWeight: '700', fontSize: TYPE.sm, lineHeight: 20, textAlign: 'center' },
  btnSpinner: { position: 'absolute', alignSelf: 'center' },
  emptyCard: { alignItems: 'center', justifyContent: 'center', borderRadius: RADII.lg,
    borderWidth: StyleSheet.hairlineWidth, borderColor: C.line,
    backgroundColor: C.bg, paddingVertical: SPACE.lg, paddingHorizontal: SPACE.md, gap: SPACE.sm },
  emptyTitle: { color: C.ink, fontWeight: '700', fontSize: TYPE.sm, textAlign: 'center' },
  empty: { textAlign: 'center', color: C.muted, fontSize: TYPE.sm, lineHeight: 20 },
  group: { backgroundColor: C.card, borderRadius: R, borderWidth: StyleSheet.hairlineWidth, borderColor: C.line, overflow: 'hidden', ...LIFT },
  groupDivider: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.line },
  groupFooter: { fontSize: TYPE.xs, color: C.muted, marginTop: SPACE.sm, marginHorizontal: SPACE.xs, lineHeight: 17 },
  gRow: { flexDirection: 'row', alignItems: 'center', gap: SPACE.md, paddingVertical: SPACE.md, paddingHorizontal: SPACE.md, minHeight: LAYOUT.touchMinHeight },
  gIcon: { width: 28, height: 28, borderRadius: RADII.sm, alignItems: 'center', justifyContent: 'center' },
  gTitle: { fontSize: TYPE.sm, lineHeight: 20, fontWeight: '500', color: C.ink },
  gSub: { fontSize: TYPE.xs, lineHeight: 18, color: C.muted, marginTop: SPACE.xs },
  gValue: { fontSize: TYPE.sm, color: C.muted },
  backdrop: { flex: 1, backgroundColor: 'rgba(20,25,22,0.45)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: C.card, borderTopLeftRadius: RADII.xl,
    borderTopRightRadius: RADII.xl, padding: SPACE.lg, paddingBottom: SPACE['2xl'], maxHeight: '82%' },
  sheetClose: { minHeight: LAYOUT.touchMinHeight, minWidth: LAYOUT.touchMinHeight, alignItems: 'center', justifyContent: 'center' },
  fieldHint: { color: C.muted, fontSize: TYPE.xs, lineHeight: 18, marginTop: SPACE.xs },
  sheetScroll: { flexShrink: 1 },
  sheetHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACE.md },
  sheetTitle: { fontSize: TYPE.md, fontWeight: '700', color: C.ink },
  label: { fontSize: TYPE.xs, color: C.muted, marginBottom: SPACE.xs },
  input: { minHeight: LAYOUT.inputMinHeight, borderWidth: 1, borderColor: C.line, borderRadius: RADII.md, paddingHorizontal: SPACE.md, paddingVertical: SPACE.sm, fontSize: TYPE.md, color: C.ink, backgroundColor: C.bg },
  opt: { borderWidth: 1, borderColor: C.line, borderRadius: RADII.pill, paddingHorizontal: SPACE.md, paddingVertical: SPACE.sm },
  optOn: { backgroundColor: C.primary, borderColor: C.primary },
  optText: { fontSize: TYPE.xs, fontWeight: '600', color: C.ink },
}));
