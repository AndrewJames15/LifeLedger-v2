import { translate } from '../../language';
import React from 'react';
import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../../auth';
import { useV2Theme } from '../design/ThemeProvider';
import { usePortalMode } from '../../hoa/portalState';
import { SignOutControl } from '../../components/SignOutControl';
import { ThemeToggle } from '../components/ThemeToggle';
import { LanguagePicker } from '../components/LanguagePicker';
import { Screen, Header, Card, SectionHeader, ListItem, Badge } from '../components';

const ROLES = { resident: 'Resident', guard: 'Security guard', personal: 'LifeLedger account' };

export function ProfileHub({ navigation, mode = 'personal', membership, allowed, online, onRefresh }) {
  const user = useAuth(s => s.user);
  const switchPortal = usePortalMode(s => s.switchPortal);
  const { colors, typography, spacing, radii } = useV2Theme();
  const route = key => navigation.navigate(key);
  const name = [membership?.full_name, user?.user_metadata?.full_name, user?.user_metadata?.name,
    user?.email?.split('@')[0]].find(value => typeof value === 'string' && value.trim())?.trim();
  const initials = name?.split(/\s+/).slice(0, 2).map(word => [...word][0]).join('').toUpperCase();
  const membershipStatus = online === false ? 'Offline' :
    ({ active: 'HOA approved', pending: 'Approval pending', rejected: 'Application rejected', suspended: 'Access suspended' })[membership?.status] || 'HOA not verified';

  return (
    <Screen header={<Header title="Profile" icon="person-outline" />} onRefresh={onRefresh}>
      <Card style={{ gap: spacing.lg }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.lg }}>
          <View style={{
            width: 68, height: 68, borderRadius: radii.xl, backgroundColor: colors.surfaceAlt,
            alignItems: 'center', justifyContent: 'center',
          }}>
            {initials ? (
              <Text accessible={false} maxFontSizeMultiplier={1.3} style={[typography.sectionTitle, { color: colors.brand }]}>{initials}</Text>
            ) : <Ionicons name="person-outline" size={30} color={colors.brand} />}
          </View>
          <View style={{ flex: 1, gap: spacing.xs }}>
            <Text style={[typography.label, { color: colors.brand }]}>{translate(ROLES[mode] || 'Profile')}</Text>
            <Text accessibilityRole="header" style={[typography.pageTitle, { color: colors.text }]}>{name || translate("LifeLedger user")}</Text>
            {user?.email ? <Text style={[typography.body, { color: colors.textSecondary }]}>{user.email}</Text> : null}
            {user?.phone ? <Text style={[typography.caption, { color: colors.textSecondary }]}>{user.phone}</Text> : null}
          </View>
        </View>
        <View style={{
          flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm,
          borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.md,
        }}>
          {mode !== 'personal' ? (
            <Badge label={translate(membershipStatus)} tone={allowed ? 'success' : membership?.status === 'pending' ? 'pending' : 'neutral'} />
          ) : null}
          {user?.email ? (
            <Badge label={user.email_confirmed_at ? translate("Email verified") : translate("Email unconfirmed")} tone={user.email_confirmed_at ? 'success' : 'pending'} />
          ) : null}
        </View>
      </Card>
      <View style={{gap:spacing.md}}>
        <SectionHeader title={translate("Preferences")} />
        <Card>
          <ThemeToggle />
          <LanguagePicker />
          <ListItem title={translate("Settings")} icon="settings-outline" onPress={() => route('Settings')} />
          <ListItem title={translate("Account security")} icon="shield-checkmark-outline" onPress={() => route('AccountSecurity')} divider={mode==='resident'} />
          {mode === 'resident' && allowed ? <ListItem title={translate("Profile and address corrections")} icon="create-outline"
            onPress={() => navigation.navigate('HOAService',{section:'communityRequests'})} /> : null}
          {mode === 'resident' ? <ListItem title={translate("HOA account status")} icon="business-outline" onPress={() => route('HOA')} divider={false} /> : null}
        </Card>
      </View>
      <View style={{gap:spacing.md}}>
        <SectionHeader title={translate("Support")} />
        <Card>
          <ListItem title={translate("Help & tutorials")} icon="help-circle-outline" onPress={() => route('Help')} />
          <ListItem title={translate("About LifeLedger")} icon="information-circle-outline" onPress={() => route('About')} />
          <ListItem title={translate("Choose a different portal")} icon="swap-horizontal-outline" onPress={() => switchPortal()} divider={false} />
        </Card>
      </View>
      <SignOutControl />
    </Screen>
  );
}
