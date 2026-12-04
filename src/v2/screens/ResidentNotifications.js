import React, { useEffect, useState } from 'react';
import { Alert, AppState, Linking, Switch, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import * as Notifications from 'expo-notifications';
import { HOAButton as Button } from '../../components/HOAAdminPrimitives';
import { useMobileDesign } from '../design/ThemeProvider';
import { Badge, Card, EmptyState } from '../components/Primitives';
import { CardAction, formatCommunityDate } from '../components/CommunityCards';

const PREFERENCES = [
  ['announcement_enabled', 'Announcements'],
  ['collection_enabled', 'Garbage collection'],
  ['payment_enabled', 'New HOA charges'],
];
const NOTICE_TYPES = {
  announcement: ['Announcement', 'megaphone-outline'],
  collection: ['Garbage collection', 'trash-outline'],
  payment: ['Payment', 'card-outline'],
  document: ['Document', 'document-text-outline'],
  service: ['Service request', 'construct-outline'],
  booking: ['Booking', 'calendar-outline'],
};

function PhoneNotifications({ preferences, busy, registered, projectId, onPreference, onTogglePush }) {
  const { colors, spacing, typography } = useMobileDesign();
  const [permissions, setPermissions] = useState(null);

  useEffect(() => {
    let mounted = true;
    async function updatePermission() {
      try {
        const result = await Notifications.getPermissionsAsync();
        if (mounted) setPermissions(result);
      } catch {
        if (mounted) setPermissions(null);
      }
    }
    updatePermission();
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') updatePermission();
    });
    return () => {
      mounted = false;
      subscription.remove();
    };
  }, [registered]);

  const blocked = permissions && !permissions.granted && !permissions.canAskAgain;
  const setupRequired = !registered && !projectId;
  const enabled = registered && permissions?.granted;
  const status = setupRequired ? 'Setup required' : blocked ? 'Permission off' : enabled ? 'On' : registered ? 'Registered' : 'Off';

  return (
    <Card style={{ gap: spacing.md }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: spacing.sm }}>
        <Text accessibilityRole="header" style={[typography.sectionTitle, { color: colors.text }]}>Phone notifications</Text>
        <Badge label={status} tone={enabled ? 'success' : setupRequired || blocked ? 'pending' : 'neutral'} />
      </View>
      <Text style={[typography.body, { color: colors.textSecondary }]}>
        {setupRequired
          ? 'Push setup is required for this build. You can still read HOA notices here.'
          : blocked ? 'Allow LifeLedger notifications in your phone settings to receive alerts.'
          : 'Choose which optional HOA updates can alert your phone.'}
      </Text>
      {registered || (!setupRequired && !blocked) ? (
        <Button title={registered ? 'Turn off phone alerts' : 'Turn on phone alerts'}
          onPress={onTogglePush} disabled={busy} />
      ) : null}
      {blocked && !setupRequired ? (
        <CardAction label="Open phone settings" icon="settings-outline"
          onPress={() => Linking.openSettings().catch(() => Alert.alert('Could not open phone settings'))} />
      ) : null}
      {PREFERENCES.map(([name, label]) => {
        const value = Boolean(preferences[name]);
        return (
          <View key={name} style={{
            minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between',
            gap: spacing.md, borderTopWidth: 1, borderTopColor: colors.border,
          }}>
            <Text style={[typography.body, { flex: 1, color: colors.text }]}>{label}</Text>
            <Switch accessibilityLabel={label} value={value} disabled={busy}
              onValueChange={() => onPreference(name)}
              trackColor={{ false: colors.inputBorder, true: colors.primaryButton }} />
          </View>
        );
      })}
    </Card>
  );
}

export function ResidentNotifications({
  inbox, preferences, registered, projectId, busy, timeZone, onMarkRead, onPreference, onTogglePush,
}) {
  const { colors, spacing, radii, typography } = useMobileDesign();
  const unread = inbox.filter(notice => !notice.read_at).length;

  return (
    <>
      <PhoneNotifications preferences={preferences} busy={busy} registered={registered}
        projectId={projectId} onTogglePush={onTogglePush} onPreference={onPreference} />
      <View style={{ minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: spacing.sm }}>
        <Text accessibilityRole="header" style={[typography.sectionTitle, { color: colors.text }]}>Recent notices</Text>
        {unread ? <Badge label={`${unread} unread`} tone="info" /> : null}
      </View>
      {inbox.length ? inbox.map(notice => {
        const [category, icon] = NOTICE_TYPES[notice.category] || ['HOA update', 'notifications-outline'];
        return (
          <Card key={notice.id} style={{ gap: spacing.sm, ...(!notice.read_at && { borderColor: colors.brand }) }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
              <View style={{
                width: 40, height: 40, borderRadius: radii.md, backgroundColor: colors.surfaceAlt,
                alignItems: 'center', justifyContent: 'center',
              }}>
                <Ionicons name={icon} size={20} color={colors.brand} />
              </View>
              <View style={{ flex: 1, gap: spacing.xs }}>
                <Text style={[typography.label, { color: colors.brand }]}>{category}</Text>
                <Text style={[typography.caption, { color: colors.textSecondary }]}>{formatCommunityDate(notice.created_at, timeZone)}</Text>
              </View>
              {!notice.read_at ? <Badge label="Unread" tone="info" /> : null}
            </View>
            <Text style={[typography.sectionTitle, { color: colors.text }]}>{notice.title}</Text>
            <Text style={[typography.body, { color: colors.textSecondary }]}>{notice.body}</Text>
            {!notice.read_at ? (
              <CardAction label="Mark as read" onPress={() => onMarkRead(notice)} disabled={busy} icon="checkmark-outline" />
            ) : null}
          </Card>
        );
      }) : <EmptyState icon="notifications-outline" title="No notices yet" />}
    </>
  );
}
