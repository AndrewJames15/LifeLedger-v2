/** Presentation-only components. No HOA records, payments or navigation state are stored here. */
import React, { useEffect, useState } from 'react';
import { Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from './auth';
import { C, SPACE, TYPE, RADII, ELEVATION, liveStyleSheet } from './theme';

/** Tap the question-mark icon to view a brief explanation; works on phones without hover. */
export function HelpTip({ label = 'More information', message }) {
  if (!message) return null;
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={`Help: ${label}`}
      hitSlop={10} onPress={() => Alert.alert(label, message)}
      style={({ pressed }) => [s.help, pressed && s.pressed]}>
      <Ionicons name="help-circle-outline" color={C.primary} size={20} />
    </Pressable>
  );
}

/** Clear non-blocking guidance; the acknowledgement only affects local UI. */
export function QuickStartCard({ context, title, steps = [], actionLabel, onAction }) {
  const accountId = useAuth(x => x.user?.id);
  const key = `lifeledger:ui-guide:v1:${accountId || 'visitor'}:${context}`;
  const [visible, setVisible] = useState(false);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let active = true;
    setReady(false);
    AsyncStorage.getItem(key)
      .then(value => { if (active) setVisible(value !== 'dismissed'); })
      .catch(() => { if (active) setVisible(true); })
      .finally(() => { if (active) setReady(true); });
    return () => { active = false; };
  }, [key]);
  const dismiss = () => {
    setVisible(false);
    AsyncStorage.setItem(key, 'dismissed').catch(() => {
      // Not essential to the workflow: the card will reappear on a future launch.
    });
  };
  if (!ready || !visible) return null;
  return (
    <View style={s.card} accessibilityLabel={`${title}. Quick start guide`}>
      <View style={s.header}>
        <View style={s.headingRow}>
          <Ionicons name="sparkles-outline" size={19} color={C.primary} />
          <Text accessibilityRole="header" style={s.title}>{title}</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Dismiss quick start guide"
          onPress={dismiss} hitSlop={10} style={({ pressed }) => [s.close, pressed && s.pressed]}>
          <Ionicons name="close" size={20} color={C.muted} />
        </Pressable>
      </View>
      <Text style={s.intro}>A quick way to get started:</Text>
      {steps.map((step, index) => (
        <View key={`${index}-${step}`} style={s.step}>
          <View style={s.number}><Text style={s.numberText}>{index + 1}</Text></View>
          <Text style={s.stepText}>{step}</Text>
        </View>
      ))}
      {actionLabel && onAction ? (
        <Pressable accessibilityRole="button" accessibilityLabel={actionLabel} onPress={onAction}
          style={({ pressed }) => [s.action, pressed && s.pressed]}>
          <Text style={s.actionText}>{actionLabel}</Text>
          <Ionicons name="arrow-forward-outline" size={16} color={C.onPrimary} />
        </Pressable>
      ) : null}
    </View>
  );
}

/** Optional inline error or completion notice; caller controls when it appears. */
export function StatusNotice({ tone = 'info', title, message, onRetry }) {
  const danger = tone === 'error';
  const success = tone === 'success';
  const color = danger ? C.danger : success ? C.primary : C.gold;
  const background = danger ? C.dangerDim : success ? C.primaryDim : C.goldDim;
  return (
    <View style={[s.notice, { backgroundColor: background }]} accessibilityRole="alert">
      <Ionicons name={danger ? 'alert-circle-outline' : success ? 'checkmark-circle-outline' : 'information-circle-outline'}
        color={color} size={20} />
      <View style={{ flex: 1, gap: SPACE.xs }}>
        {title ? <Text style={[s.noticeTitle, { color }]}>{title}</Text> : null}
        {message ? <Text style={s.noticeText}>{message}</Text> : null}
        {onRetry ? <Pressable accessibilityRole="button" accessibilityLabel="Try again" onPress={onRetry}
          style={s.retry}><Text style={[s.retryText, { color }]}>Try again</Text></Pressable> : null}
      </View>
    </View>
  );
}

const s = liveStyleSheet(() => StyleSheet.create({
  card: { backgroundColor: C.card, borderRadius: RADII.lg, borderWidth: 1,
    borderColor: C.line, padding: SPACE.lg, marginBottom: SPACE.lg, ...ELEVATION.card },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: SPACE.sm, marginBottom: SPACE.sm },
  headingRow: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: SPACE.sm },
  title: { flexShrink: 1, fontSize: TYPE.md, fontWeight: '700', color: C.ink },
  close: { minWidth: 48, minHeight: 48, alignItems: 'center', justifyContent: 'center', borderRadius: RADII.md },
  intro: { fontSize: TYPE.sm, color: C.muted, marginBottom: SPACE.sm, lineHeight: 20 },
  step: { flexDirection: 'row', alignItems: 'flex-start', gap: SPACE.sm, marginBottom: SPACE.sm },
  number: { width: 24, height: 24, borderRadius: RADII.pill, alignItems: 'center', justifyContent: 'center', backgroundColor: C.primary },
  numberText: { fontSize: TYPE.xs, fontWeight: '800', color: C.onPrimary },
  stepText: { flex: 1, fontSize: TYPE.sm, color: C.ink, lineHeight: 21 },
  action: { minHeight: 48, marginTop: SPACE.sm, backgroundColor: C.primary, borderRadius: RADII.md,
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: SPACE.sm,
    paddingVertical: SPACE.sm, paddingHorizontal: SPACE.lg },
  actionText: { fontSize: TYPE.sm, fontWeight: '700', color: C.onPrimary },
  pressed: { opacity: 0.75 },
  help: { minHeight: 48, minWidth: 48, alignItems: 'center', justifyContent: 'center', borderRadius: RADII.md },
  notice: { padding: SPACE.md, borderRadius: RADII.md, flexDirection: 'row', gap: SPACE.sm, marginVertical: SPACE.sm },
  noticeTitle: { fontWeight: '700', fontSize: TYPE.sm },
  noticeText: { color: C.ink, fontSize: TYPE.sm, lineHeight: 20 },
  retry: { minHeight: 48, justifyContent: 'center', alignSelf: 'flex-start', paddingHorizontal: SPACE.sm },
  retryText: { fontSize: TYPE.sm, fontWeight: '700' },
}));
