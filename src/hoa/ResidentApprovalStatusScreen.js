/**
 * HOA resident membership status screen (mobile-only UI).
 *
 * Every status comes from existing RLS-protected hoa_memberships data.
 * This screen does not approve membership, persist HOA information locally,
 * or bypass the server-side HOA permission checks.
 */
import { translate } from '../language';
import React, { useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet, Text, View } from 'react-native';
import { Screen } from '../v2/components/Screen';
import { AppHeader } from '../components/AppHeader';
import { COMMUNITY_NAME } from './community';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../auth';
import { C, RADII, SPACE, TYPE, liveStyleSheet } from '../theme';
import { ResidentCommunityRequests } from '../v2/screens/ResidentCommunity';

const RESIDENCY_DOCUMENTS = [
  {
    key: 'photo-id',
    title: 'Photo ID',
    hint: 'Attach a clear photo or scan of a valid ID.',
    action: 'Upload photo ID',
  },
  {
    key: 'residency-proof',
    title: 'Proof of residency',
    hint: 'Attach a lease, ownership document, or other HOA-approved proof showing your address.',
    action: 'Upload proof of residency',
  },
];

const STATUS_DETAILS = {
  documentsNeeded: {
    icon: 'document-attach-outline',
    title: 'Complete your residency documents',
    label: 'Documents needed',
    body: 'Upload a photo ID and proof of residency for HOA review.',
    hint: 'You can return later to upload a missing document.',
  },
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
  document: { marginTop: SPACE.lg },
  proofRow: { flexDirection: 'row', alignItems: 'flex-start', gap: SPACE.sm, paddingVertical: SPACE.xs },
  proofText: { color: C.ink, fontSize: TYPE.xs, flex: 1 },
  button: { minHeight: 48, borderRadius: RADII.md, justifyContent: 'center', alignItems: 'center',
    paddingVertical: SPACE.md, paddingHorizontal: SPACE.lg, marginTop: SPACE.md, flexDirection: 'row', gap: SPACE.sm },
  buttonPrimary: { backgroundColor: C.primary },
  buttonSecondary: { borderWidth: 1, borderColor: C.line, backgroundColor: C.card },
  buttonLabelPrimary: { color: C.onPrimary, fontSize: TYPE.sm, fontWeight: '700', flexShrink: 1, textAlign: 'center' },
  buttonLabelSecondary: { color: C.primary, fontSize: TYPE.sm, fontWeight: '700', flexShrink: 1, textAlign: 'center' },
  disabled: { opacity: 0.5 },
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

function UploadedFiles({ files }) {
  return files.map(file => <View key={file.id} style={s.proofRow}>
    <Ionicons name="checkmark-circle-outline" color={C.primary} size={17}/>
    <Text style={s.proofText} numberOfLines={2}>{file.display_name || translate("Uploaded document")}</Text>
  </View>);
}

export function ResidentApprovalStatusScreen({
  membership, attachments = [], working,
  onUploadEvidence, onCommunityUpload, onRefresh,
  header = <AppHeader title="HOA account" subtitle={COMMUNITY_NAME} icon="business-outline" />,
}) {
  const signOut = useAuth(state => state.signOut);
  const [busy, setBusy] = useState('');
  const actionInProgress = useRef(false);
  const isPending = membership?.status === 'pending';
  const canUpload = isPending || membership?.status === 'rejected';
  const tint = isPending ? C.gold : C.danger;
  const tone = isPending ? C.goldDim : C.dangerDim;
  const disabled = !!busy || !!working;
  const proofs = attachments
    .filter(item => item.kind === 'residency' && item.reference_id === membership?.id)
    .map(file => {
      const filename = file.object_path?.split('/').pop();
      const type = RESIDENCY_DOCUMENTS.find(document => filename?.startsWith(`${document.key}-`));
      return { file, type };
    });
  const documents = RESIDENCY_DOCUMENTS.map(document => ({
    ...document,
    files: proofs.filter(proof => proof.type === document).map(proof => proof.file),
  }));
  const previousFiles = proofs.filter(proof => !proof.type).map(proof => proof.file);
  const needsDocuments = isPending && documents.some(document => !document.files.length);
  const status = needsDocuments ? STATUS_DETAILS.documentsNeeded : STATUS_DETAILS[membership?.status] || STATUS_DETAILS.pending;

  async function handle(name, action) {
    if (disabled || actionInProgress.current) return;
    actionInProgress.current = true;
    setBusy(name);
    try { await action(); }
    catch (error) {
      Alert.alert(translate("Action could not finish"), error?.message || translate("Check your connection and try again."));
    }
    finally {
      actionInProgress.current = false;
      setBusy('');
    }
  }

  async function returnToLogin() {
    await handle('logout', async () => {
      // End the session so Root renders the Resident login screen again.
      // useAuth.signOut also unregisters this device's HOA push token if present.
      const result = await signOut();
      if (result?.pushCleanupFailed) {
        Alert.alert(translate("Signed out"), 'Push notifications could not be unregistered. Disable LifeLedger notifications in your device settings if needed.');
      }
    });
  }

  return <Screen header={header} maxWidth={480} onRefresh={() => handle('refresh', onRefresh)} refreshDisabled={disabled}>
    <View style={s.card}>
      <View style={[s.iconPanel, { backgroundColor: tone }]}>
        <Ionicons name={status.icon} size={34} color={tint} />
      </View>
      <Text style={[s.status, { color: tint }]}>{translate(status.label)}</Text>
      <Text style={s.title}>{translate(status.title)}</Text>
      <Text style={s.description}>{translate(status.body)}</Text>
      <Text style={s.hint}>{translate(status.hint)}</Text>
      {membership?.full_name ? <>
        <View style={s.divider} />
        <Text style={s.label}>{translate("Application name")}</Text>
        <Text style={s.detail}>{membership.full_name}</Text>
      </> : null}
      <View style={s.divider} />
      <Text style={s.label}>{translate("Residency documents")}</Text>
      {canUpload ? <Text style={s.detail}>{translate("Use a JPG, PNG, or PDF file up to 10 MB for each document. Only you and authorized HOA reviewers can access your files.")}</Text> : null}
      {documents.map(({ files, ...document }) => (
        canUpload || files.length ? <View key={document.key} style={s.document}>
          <Text style={s.label}>{translate(document.title)}</Text>
          {files.length ? <UploadedFiles files={files} /> : <Text style={s.detail}>{translate(document.hint)}</Text>}
          {canUpload ? <Action title={translate(document.action)} icon="cloud-upload-outline"
            disabled={disabled} loading={busy === document.key}
            onPress={() => handle(document.key, () => onUploadEvidence(document))} /> : null}
        </View> : null
      ))}
      {previousFiles.length ? <View style={s.document}>
        <Text style={s.label}>{translate("Previously uploaded files")}</Text>
        <UploadedFiles files={previousFiles} />
      </View> : null}
      <Action title={translate("Check verification status")} icon="refresh-outline"
        disabled={disabled} loading={busy === 'refresh'} onPress={() => handle('refresh', onRefresh)} />
      <Action title={translate("Return to Login")} icon="log-out-outline" primary
        disabled={disabled} loading={busy === 'logout'} onPress={returnToLogin} />
      <Text style={s.hint}>{translate("Account approval is handled by authorized HOA staff, not by the app.")}</Text>
    </View>
    {isPending?<ResidentCommunityRequests membership={membership} onUpload={onCommunityUpload}/>:null}
  </Screen>;
}
