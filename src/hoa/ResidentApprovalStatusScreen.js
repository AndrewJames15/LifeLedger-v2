/**
 * HOA resident membership status screen (mobile-only UI).
 *
 * Every status comes from existing RLS-protected hoa_memberships data.
 * This screen does not approve membership, persist HOA information locally,
 * or bypass the server-side HOA permission checks.
 */
import React, { useState } from 'react';
import { ActivityIndicator, Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../auth';
import { C, RADII, SPACE, TYPE, liveStyleSheet } from '../theme';

const STATUS_DETAILS = {
  pending: {
    icon: 'time-outline',
    title: 'Waiting for HOA verification',
    label: 'Under review',
    body: 'Your resident application was received. Please wait for your account to be verified by the HOA administrator or secretary.',
    hint: 'You can return later and check your status. HOA services unlock only after approval.',
  },
  rejected: {
    icon: 'information-circle-outline',
    title: 'Application not approved',
    label: 'Not approved',
    body: 'Your residency application was not approved. Contact the HOA office to confirm the reason and ask how to correct or reapply.',
    hint: 'Signing in again will not automatically approve the application.',
  },
  suspended: {
    icon: 'lock-closed-outline',
    title: 'Resident access unavailable',
    label: 'Access restricted',
    body: 'Access to HOA services is currently restricted. Contact your HOA administrator or secretary for assistance.',
    hint: 'Your existing account has not been deleted.',
  },
};

const s = liveStyleSheet(() => StyleSheet.create({
  page: { flex: 1, backgroundColor: C.bg },
  content: { flexGrow: 1, justifyContent: 'center', width: '100%', maxWidth: 480,
    alignSelf: 'center', paddingHorizontal: SPACE.lg, paddingVertical: SPACE.xl },
  card: { backgroundColor: C.card, borderWidth: 1, borderColor: C.line,
    borderRadius: RADII.lg, padding: SPACE.xl },
  iconPanel: { width: 66, height: 66, borderRadius: RADII.pill,
    justifyContent: 'center', alignItems: 'center', alignSelf: 'center', marginBottom: SPACE.lg },
  status: { fontSize: TYPE.xs, fontWeight: '700', textAlign: 'center', marginBottom: SPACE.sm },
  title: { fontSize: TYPE.xl, lineHeight: 30, fontWeight: '800', color: C.ink, textAlign: 'center', marginBottom: SPACE.md },
  description: { fontSize: TYPE.sm, lineHeight: 22, color: C.ink, textAlign: 'center' },
  hint: { fontSize: TYPE.xs, lineHeight: 19, color: C.muted, textAlign: 'center', marginTop: SPACE.md },
  divider: { borderTopWidth: 1, borderTopColor: C.line, marginVertical: SPACE.lg },
  label: { fontSize: TYPE.sm, fontWeight: '700', color: C.ink, marginBottom: SPACE.xs },
  detail: { fontSize: TYPE.sm, color: C.muted, lineHeight: 20 },
  proofRow: { flexDirection: 'row', alignItems: 'flex-start', gap: SPACE.sm, paddingVertical: SPACE.xs },
  proofText: { color: C.ink, fontSize: TYPE.xs, flex: 1 },
  button: { minHeight: 48, borderRadius: RADII.md, justifyContent: 'center', alignItems: 'center',
    paddingVertical: SPACE.md, paddingHorizontal: SPACE.lg, marginTop: SPACE.md, flexDirection: 'row', gap: SPACE.sm },
  buttonPrimary: { backgroundColor: C.primary },
  buttonSecondary: { borderWidth: 1, borderColor: C.line, backgroundColor: C.card },
  buttonLabelPrimary: { color: C.onPrimary, fontSize: TYPE.sm, fontWeight: '700' },
  buttonLabelSecondary: { color: C.primary, fontSize: TYPE.sm, fontWeight: '700' },
  disabled: { opacity: 0.5 },
  membership: { minHeight: 44, justifyContent: 'center', paddingHorizontal: SPACE.md,
    paddingVertical: SPACE.sm, marginTop: SPACE.sm, borderRadius: RADII.md,
    backgroundColor: C.primaryDim },
  membershipText: { color: C.ink, fontSize: TYPE.xs, fontWeight: '600' },
}));

function Action({ title, onPress, disabled, primary = false, loading = false, icon }) {
  return <Pressable
    accessibilityRole="button"
    accessibilityLabel={title}
    accessibilityState={{ disabled: !!disabled, busy: !!loading }}
    disabled={disabled}
    onPress={onPress}
    style={({ pressed }) => [s.button, primary ? s.buttonPrimary : s.buttonSecondary,
      disabled && s.disabled, pressed && !disabled && { opacity: 0.8 }]}
  >
    {loading ? <ActivityIndicator color={primary ? C.onPrimary : C.primary} /> :
      icon ? <Ionicons name={icon} size={19} color={primary ? C.onPrimary : C.primary} /> : null}
    <Text style={primary ? s.buttonLabelPrimary : s.buttonLabelSecondary}>{title}</Text>
  </Pressable>;
}

export function ResidentApprovalStatusScreen({
  membership, memberships = [], attachments = [], working,
  onUploadEvidence, onRefresh, onSelectMembership,
}) {
  const signOut = useAuth(state => state.signOut);
  const [busy, setBusy] = useState('');
  const status = STATUS_DETAILS[membership?.status] || STATUS_DETAILS.pending;
  const isPending = membership?.status === 'pending';
  const tint = isPending ? C.gold : C.danger;
  const tone = isPending ? C.goldDim : C.dangerDim;
  const disabled = !!busy || !!working;
  const proofs = attachments.filter(item => item.kind === 'residency' && item.reference_id === membership?.id);

  async function handle(name, action) {
    if (disabled) return;
    setBusy(name);
    try { await action(); }
    catch (error) {
      Alert.alert('Action could not finish', error?.message || 'Check your connection and try again.');
    }
    finally { setBusy(''); }
  }

  async function returnToLogin() {
    await handle('logout', async () => {
      // End the session so Root renders the Resident login screen again.
      // useAuth.signOut also unregisters this device's HOA push token if present.
      const result = await signOut();
      if (result?.pushCleanupFailed) {
        Alert.alert('Signed out', 'Push notifications could not be unregistered. Disable LifeLedger notifications in your device settings if needed.');
      }
    });
  }

  return <ScrollView style={s.page} contentContainerStyle={s.content} keyboardShouldPersistTaps="handled">
    <View style={s.card}>
      <View style={[s.iconPanel, { backgroundColor: tone }]}>
        <Ionicons name={status.icon} size={34} color={tint} />
      </View>
      <Text style={[s.status, { color: tint }]}>{status.label}</Text>
      <Text style={s.title}>{status.title}</Text>
      <Text style={s.description}>{status.body}</Text>
      <Text style={s.hint}>{status.hint}</Text>
      {membership?.full_name ? <>
        <View style={s.divider} />
        <Text style={s.label}>Application name</Text>
        <Text style={s.detail}>{membership.full_name}</Text>
      </> : null}
      <View style={s.divider} />
      <Text style={s.label}>Residency documents</Text>
      <Text style={s.detail}>Your HOA may request proof of ownership or tenancy. Avoid unnecessary personal ID numbers.</Text>
      {proofs.map(file => <View key={file.id} style={s.proofRow}>
        <Ionicons name="document-attach-outline" color={C.primary} size={17}/>
        <Text style={s.proofText} numberOfLines={2}>{file.display_name || 'Uploaded document'}</Text>
      </View>)}
      <Action title="Upload residency evidence" icon="cloud-upload-outline"
        disabled={disabled} loading={busy === 'upload'} onPress={() => handle('upload', onUploadEvidence)} />
      <Action title="Check verification status" icon="refresh-outline"
        disabled={disabled} loading={busy === 'refresh'} onPress={() => handle('refresh', onRefresh)} />
      <Action title="Return to Login" icon="log-out-outline" primary
        disabled={disabled} loading={busy === 'logout'} onPress={returnToLogin} />
      <Text style={s.hint}>Account approval is handled by authorized HOA staff, not by the app.</Text>
    </View>
    {memberships.length > 1 ? <View style={[s.card, { marginTop: SPACE.md }]}>
      <Text style={s.label}>Other HOA memberships</Text>
      <Text style={s.detail}>Choose another membership if you have more than one.</Text>
      {memberships.filter(m => m.id !== membership?.id).map(m =>
        <Pressable key={m.id} accessibilityRole="button" disabled={disabled}
          onPress={() => onSelectMembership(m.id)} style={s.membership}>
          <Text style={s.membershipText}>{m.full_name || 'Resident'} · {m.status}</Text>
        </Pressable>)}
    </View> : null}
  </ScrollView>;
}
