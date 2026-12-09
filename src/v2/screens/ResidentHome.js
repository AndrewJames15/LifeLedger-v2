import { translate } from '../../language';
import React, { useCallback, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { supabase } from '../../lib/supabase';
import { QuickStartCard } from '../../uiPolish';
import { COMMUNITY_NAME } from '../../hoa/community';
import { formatResidentDate } from '../../hoa/residentDates';
import { useV2Theme } from '../design/ThemeProvider';
import { useMembership } from '../services/MembershipProvider';
import {
  Screen, Header, HeaderAction, Card, Badge, SectionHeader, QuickActionTile,
  Skeleton, EmptyState, ErrorState, OnlineOnlyNotice, Button,
} from '../components';
import { AnnouncementCard, CollectionCard, visibleAnnouncement, useAnnouncementClock } from '../components/CommunityCards';
import { ResidentPropertyLocation } from './ResidentCommunity';

const ACTIONS = [
  ['Pay Dues', 'card-outline', 'dues'], ['Visitor Pass', 'qr-code-outline', 'visitor'],
  ['Gate Pass', 'car-outline', 'delivery'], ['Book Facility', 'calendar-outline', 'bookings'],
  ['Service Request', 'construct-outline', 'requests'], ['Documents', 'document-text-outline', 'documents'],
];
const EMPTY = { scope: null, data: null, error: null };

async function loadHome(userId, subdivisionId, propertyId) {
  const [charges, unread, address, subdivision] = await Promise.all([
    supabase.from('hoa_charges').select('id,amount,due_date,status').eq('property_id', propertyId).limit(50),
    supabase.from('hoa_notification_inbox').select('id', { head: true, count: 'exact' })
      .eq('user_id', userId).eq('subdivision_id', subdivisionId).is('read_at', null),
    supabase.from('hoa_properties').select('block,lot,phase_id').eq('id', propertyId).maybeSingle(),
    supabase.from('hoa_subdivisions').select('timezone').eq('id', subdivisionId).maybeSingle(),
  ]);
  const initialFailure = [charges, unread, address, subdivision].find(row => row.error);
  if (initialFailure) throw initialFailure.error;

  const phaseId = address.data?.phase_id;
  const announcementQuery = supabase.from('hoa_announcements').select('id,title,body,published_at,expires_at,pinned,priority,hoa_announcement_reads(read_at)')
    .eq('subdivision_id', subdivisionId).eq('status', 'published')
    .is('archived_at', null).order('pinned', { ascending: false }).order('published_at', { ascending: false }).limit(1);
  const [announcement, schedules, events] = await Promise.all([
    phaseId ? announcementQuery.or(`phase_id.is.null,phase_id.eq.${phaseId}`) : announcementQuery.is('phase_id', null),
    phaseId && supabase.from('hoa_collection_schedules').select('id,phase_id,day_of_week,scheduled_time')
      .eq('subdivision_id', subdivisionId).eq('phase_id', phaseId).eq('active', true),
    phaseId && supabase.from('hoa_collection_alerts').select('id,phase_id,event_type,created_at')
      .eq('subdivision_id', subdivisionId).eq('phase_id', phaseId)
      .in('event_type', ['phase_started', 'phase_completed']).order('created_at', { ascending: false }).limit(20),
  ]);
  const failure = [announcement, schedules, events].find(row => row?.error);
  if (failure) throw failure.error;
  return {
    charges: charges.data || [], unread: unread.count || 0, address: address.data,
    subdivision: subdivision.data, announcement: announcement.data?.[0],
    schedules: schedules?.data || [], events: events?.data || [],
  };
}

export function ResidentHome({ navigation }) {
  const { colors, typography, spacing } = useV2Theme();
  const { active, allowed, online, loading: checking, refresh, error: verifyError, membership } = useMembership();
  const { id, subdivision_id: subdivisionId, user_id: userId, property_id: propertyId } = active || {};
  const scope = id ? `${userId}/${id}/${subdivisionId}/${propertyId}` : null;
  const [snapshot, setSnapshot] = useState(EMPTY);
  const currentRequest = useRef(0);
  const announcementNow = useAnnouncementClock(Boolean(allowed));

  const load = useCallback(async () => {
    if (!allowed || !scope) return;
    const request = ++currentRequest.current;
    setSnapshot(state => state.scope === scope ? { ...state, error: null } : { ...EMPTY, scope });
    try {
      if (!propertyId) throw new Error('No property is linked to your HOA membership.');
      const data = await loadHome(userId, subdivisionId, propertyId);
      if (request === currentRequest.current) setSnapshot({ scope, data, error: null });
    } catch (error) {
      if (request === currentRequest.current) {
        setSnapshot(state => ({ ...state, error: error?.message || 'Could not load HOA updates.' }));
      }
    }
  }, [allowed, scope, propertyId, subdivisionId, userId]);

  useFocusEffect(useCallback(() => {
    load();
    return () => { currentRequest.current++; };
  }, [load]));

  const { data, error } = allowed && snapshot.scope === scope ? snapshot : EMPTY;
  const open = (section, announcementId = null) => {
    navigation.navigate('HOAService', { section, announcementId });
  };
  const dues = (data?.charges || []).filter(charge => !['paid', 'verified', 'waived'].includes(charge.status));
  const total = dues.reduce((sum, charge) => sum + Math.max(0, Number(charge.amount) || 0), 0);
  const nextDue = dues.filter(charge => charge.due_date).sort((a, b) => a.due_date.localeCompare(b.due_date))[0];
  const unread = data?.unread || 0;
  const address = data?.address;
  const timeZone = data?.subdivision?.timezone;
  const header = (
    <Header title={translate("Home")} subtitle={COMMUNITY_NAME}
      right={<HeaderAction icon="notifications-outline" label={translate("Notifications")} showLabel
        count={unread} disabled={!allowed} onPress={() => open('notifications')} />} />
  );

  return (
    <Screen header={header} onRefresh={allowed ? load : refresh}>
      {online === false ? <OnlineOnlyNotice onRetry={refresh} /> :
        checking && !allowed ? <Skeleton label={translate("Checking your HOA membership…")} /> :
        !allowed ? (
          <>
            <QuickStartCard context="v2-resident-home" title={translate("Get started with LifeLedger HOA")}
              steps={['Verify your registered phase, block, and lot.', 'View dues and request HOA services.', 'Use Contacts for important numbers or Shuttle for a tricycle.']} />
            <Card style={{ gap: spacing.md }}>
              <Badge tone={membership?.status === 'pending' ? 'pending' : 'neutral'} label={membership?.status || translate("Not verified")} />
              <Text style={[typography.sectionTitle, { color: colors.text }]}>{translate("HOA access requires approval")}</Text>
              <Text style={[typography.body, { color: colors.textSecondary }]}>
                {verifyError || translate("Open the HOA tab to verify your address or see your application status.")}
              </Text>
              <Button title={translate("Open HOA verification")} onPress={() => navigation.navigate('HOA')} />
            </Card>
          </>
        ) : (
          <>
            <View style={{ gap: spacing.sm, paddingVertical: spacing.xs }}>
              <Text accessibilityRole="header" style={[typography.pageTitle, { color: colors.text }]}>
                {translate("Welcome,")} {active.full_name || 'resident'}
              </Text>
            </View>
            {address ? <ResidentPropertyLocation key={scope} propertyId={propertyId} property={address} subdivision={subdivisionId} /> : null}
            {error ? <ErrorState message={error} onRetry={load} /> : null}
            {!data && !error ? <Skeleton label={translate("Loading HOA updates…")} /> : null}
            {data ? (
              <>
                <Card style={{ gap: spacing.md }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: spacing.sm }}>
                    <Text accessibilityRole="header" style={[typography.sectionTitle, { color: colors.text }]}>{translate("HOA dues")}</Text>
                    <Badge tone={dues.length ? 'pending' : 'success'} label={dues.length ? translate("Payment due") : translate("Up to date")} />
                  </View>
                  <Text style={[typography.display, { color: colors.text }]}>
                    {'₱' + total.toLocaleString('en-PH', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                  </Text>
                  <Text style={[typography.body, { color: colors.textSecondary }]}>
                    {nextDue ? translate('Next due {date}', { date: formatResidentDate(nextDue.due_date) }) : translate("No unpaid due date recorded")}
                  </Text>
                  <Button title={translate("Pay now")} onPress={() => open('dues')} />
                </Card>
                <View style={{gap:spacing.sm}}>
                  <SectionHeader title={translate("Latest announcement")} action={translate('View all')} onAction={() => open('announcements')} />
                  {visibleAnnouncement(data.announcement,announcementNow) ? (
                    <AnnouncementCard announcement={data.announcement} timeZone={timeZone}
                      onReadMore={() => open('announcements', data.announcement.id)} />
                  ) : <EmptyState icon="megaphone-outline" title={translate("No announcements yet")} />}
                </View>
                <View style={{gap:spacing.sm}}>
                  <SectionHeader title={translate("Garbage collection")} action={translate('View schedule')} onAction={() => open('garbage')} />
                  <CollectionCard schedules={data.schedules} events={data.events} phaseId={address?.phase_id} timeZone={timeZone} />
                </View>
              </>
            ) : null}
            <View style={{gap:spacing.md}}>
              <SectionHeader title={translate("Quick actions")} />
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md }}>
                {ACTIONS.map(([title, icon, section]) => (
                  <QuickActionTile key={section} title={translate(title)} icon={icon} onPress={() => open(section)} />
                ))}
              </View>
            </View>
            <QuickStartCard context="v2-resident-home" title={translate("Get started with LifeLedger HOA")}
              steps={['View dues and request HOA services.', 'Use Contacts for important numbers or Shuttle for a tricycle.']} />
          </>
        )}
    </Screen>
  );
}
