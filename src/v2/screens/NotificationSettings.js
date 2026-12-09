import { translate } from '../../language';
import React, { useEffect, useState } from 'react';
import { Alert, AppState, Linking, Platform, Switch, Text, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { supabase } from '../../lib/supabase';
import { HOAButton as Button } from '../../components/HOAAdminPrimitives';
import { Badge, Card } from '../components/Primitives';
import { CardAction } from '../components/CommunityCards';
import { useMobileDesign } from '../design/ThemeProvider';
import { useMembership } from '../services/MembershipProvider';

const PREFERENCES = [
  ['announcement_enabled', 'Announcements'],
  ['collection_enabled', 'Garbage collection'],
  ['payment_enabled', 'HOA dues and charges'],
];
const DEFAULT_PREFERENCES = {
  announcement_enabled: true, collection_enabled: true, payment_enabled: true,
};
const projectId = Constants.easConfig?.projectId || Constants.expoConfig?.extra?.eas?.projectId;
const legacyGuardKey = 'hoaPush:guard:';

async function getDeviceTokens(userId, guard) {
  const key = 'hoaPush:' + userId;
  const token = await AsyncStorage.getItem(key);
  const oldKeys = guard ? (await AsyncStorage.getAllKeys()).filter(item => item.startsWith(legacyGuardKey)) : [];
  const candidates = [...new Set([token, ...oldKeys.map(item => item.slice(legacyGuardKey.length))].filter(Boolean))];
  if (!candidates.length) return [];
  const { data, error } = await supabase.from('hoa_push_tokens').select('token').eq('user_id', userId).in('token', candidates);
  if (error) throw error;
  const tokens = (data || []).map(row => row.token);
  if (!token && tokens.length) await AsyncStorage.setItem(key, tokens[0]);
  return tokens;
}

async function openPhoneSettings() {
  const packageName = Constants.expoConfig?.android?.package;
  try {
    if (Platform.OS === 'android' && packageName && typeof Linking.sendIntent === 'function') {
      await Linking.sendIntent('android.settings.APP_NOTIFICATION_SETTINGS', [
        { key: 'android.provider.extra.APP_PACKAGE', value: packageName },
      ]);
      return;
    }
  } catch {
    // Some Android devices expose notification controls through app settings.
  }
  await Linking.openSettings();
}

export function NotificationSettings() {
  const { colors, spacing, typography } = useMobileDesign();
  const { active, allowed } = useMembership();
  const [permissions, setPermissions] = useState(null);
  const [tokens, setTokens] = useState([]);
  const [preferences, setPreferences] = useState(DEFAULT_PREFERENCES);
  const [busy, setBusy] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const [errorText, setErrorText] = useState('');
  const [reload, setReload] = useState(0);
  const guard = active?.role === 'guard';
  const userId = active?.user_id;
  const subdivisionId = active?.subdivision_id;

  useEffect(() => {
    let mounted = true;
    async function updatePermission() {
      const result = await Notifications.getPermissionsAsync().catch(() => null);
      if (mounted) setPermissions(result);
    }
    updatePermission();
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') updatePermission();
    });
    return () => { mounted = false; subscription.remove(); };
  }, []);

  useEffect(() => {
    let mounted = true;
    setLoaded(false);
    setErrorText('');
    if (!allowed || !userId) return undefined;
    Promise.all([
      getDeviceTokens(userId, guard),
      guard ? null : supabase.from('hoa_notification_preferences')
        .select('announcement_enabled,collection_enabled,payment_enabled')
        .eq('subdivision_id', subdivisionId).eq('user_id', userId).maybeSingle(),
    ]).then(([registered, result]) => {
      if (result?.error) throw result.error;
      if (!mounted) return;
      setTokens(registered);
      setPreferences(result?.data || DEFAULT_PREFERENCES);
      setLoaded(true);
    }).catch(error => {
      if (mounted) setErrorText(error?.message || 'Could not load your notification settings.');
    });
    return () => { mounted = false; };
  }, [allowed, guard, subdivisionId, userId, reload]);

  async function save(operation) {
    if (busy || !allowed || !loaded) return;
    setBusy(true);
    setErrorText('');
    try { await operation(); }
    catch (error) {
      setErrorText(error?.message || 'Could not update your notification settings.');
      setReload(value => value + 1);
      Alert.alert(translate("Could not update phone notifications"), error?.message);
    } finally { setBusy(false); }
  }

  async function togglePhoneAlerts() {
    await save(async () => {
      const key = 'hoaPush:' + userId;
      if (tokens.length) {
        for (const token of tokens) {
          const { error } = await supabase.rpc('hoa_unregister_push_token', { p_token: token });
          if (error) throw error;
          if (guard) await AsyncStorage.removeItem(legacyGuardKey + token);
        }
        await AsyncStorage.removeItem(key);
        setTokens([]);
        return;
      }

      if (Platform.OS === 'android') {
        await Notifications.setNotificationChannelAsync(guard ? 'hoa-shuttle' : 'hoa-alerts', {
          name: guard ? 'Shuttle requests' : 'HOA announcements & collection',
          importance: guard ? Notifications.AndroidImportance.HIGH : Notifications.AndroidImportance.DEFAULT,
        });
      }
      let permission = await Notifications.getPermissionsAsync();
      if (!permission.granted && permission.canAskAgain) permission = await Notifications.requestPermissionsAsync();
      setPermissions(permission);
      if (!permission.granted) throw new Error('Allow LifeLedger notifications in your phone settings to receive alerts.');

      const { data: token } = await Notifications.getExpoPushTokenAsync({ projectId });
      await AsyncStorage.setItem(key, token);
      const { error } = await supabase.rpc('hoa_register_push_token', { p_token: token, p_platform: Platform.OS });
      if (error) throw error;
      setTokens([token]);
    });
  }

  async function setPreference(name, value) {
    await save(async () => {
      const next = { ...preferences, [name]: value };
      const { error } = await supabase.rpc('hoa_set_notification_preferences', {
        p_subdivision: subdivisionId, p_announcements: next.announcement_enabled,
        p_collection: next.collection_enabled, p_payments: next.payment_enabled,
      });
      if (error) throw error;
      setPreferences(next);
    });
  }

  const registered = tokens.length > 0;
  const blocked = permissions && !permissions.granted && !permissions.canAskAgain;
  const enabled = registered && permissions?.granted;
  const status = enabled ? 'On' : blocked ? 'Permission off' : registered ? 'Registered' : 'Off';
  const setupRequired = !registered && !projectId;
  return (
    <Card style={{ gap: spacing.md, marginBottom: spacing.lg }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', flexWrap: 'wrap', gap: spacing.sm }}>
        <Text accessibilityRole="header" style={[typography.sectionTitle, { color: colors.text }]}>{translate("Phone Notifications")}</Text>
        {allowed && loaded ? <Badge label={status} tone={enabled ? 'success' : blocked ? 'pending' : 'neutral'} /> : null}
      </View>
      <Text style={[typography.body, { color: colors.textSecondary }]}>
        {!allowed ? translate("An active HOA membership and internet connection are needed to change HOA alerts.")
          : !loaded ? translate("Loading your alert preferences…")
          : setupRequired ? translate("This build needs a notification service configuration to deliver phone alerts.")
          : blocked ? translate("Allow notifications in your phone settings to receive alerts.")
          : guard ? translate("Receive alerts when a resident requests a tricycle.")
          : translate("Choose which HOA updates can alert your phone.")}
      </Text>
      {errorText ? <Text accessibilityRole="alert" style={[typography.body, { color: colors.status.danger.text }]}>{errorText}</Text> : null}
      {allowed && !loaded && errorText ? <Button title={translate("Try again")} onPress={() => setReload(value => value + 1)} /> : null}
      {allowed && loaded && (registered || (!setupRequired && !blocked)) ? (
        <Button title={registered ? translate("Turn off phone alerts") : translate("Turn on phone alerts")} onPress={togglePhoneAlerts} disabled={busy} />
      ) : null}
      <CardAction label={translate("Phone alert and sound settings")} icon="settings-outline"
        onPress={() => openPhoneSettings().catch(() => Alert.alert(translate("Could not open phone settings")))} />
      {allowed && loaded && !guard ? PREFERENCES.map(([name, label]) => (
        <View key={name} style={{
          minHeight: 48, flexDirection: 'row', alignItems: 'center', gap: spacing.md,
          borderTopWidth: 1, borderTopColor: colors.border,
        }}>
          <Text style={[typography.body, { flex: 1, color: colors.text }]}>{label}</Text>
          <Switch accessibilityLabel={label} value={Boolean(preferences[name])} disabled={busy}
            onValueChange={value => setPreference(name, value)}
            trackColor={{ false: colors.inputBorder, true: colors.primaryButton }} />
        </View>
      )) : null}
    </Card>
  );
}
