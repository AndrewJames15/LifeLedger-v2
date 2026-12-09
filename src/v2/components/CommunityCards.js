import { translate } from '../../language';
import React, { useEffect, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useMobileDesign } from '../design/ThemeProvider';
import { collectionTimeLabel, collectionTimeZone, getCollectionSummary } from '../services/collectionSchedule';
import { Badge, Card } from './Primitives';
import { OperationPhotoGallery } from './OperationMedia';

export function formatCommunityDate(value, timeZone) {
  const date = value && new Date(value);
  return date && Number.isFinite(+date)
    ? new Intl.DateTimeFormat('en-PH', {
      timeZone: collectionTimeZone(timeZone), month: 'short', day: 'numeric', year: 'numeric',
    }).format(date)
    : '';
}

export function CardAction({ label, onPress, disabled = false, icon = 'arrow-forward' }) {
  const { colors, spacing, typography, sizing } = useMobileDesign();
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled }} disabled={disabled} onPress={onPress}
      style={({ pressed }) => ({
        minHeight: sizing.mobileTouchTarget, minWidth: sizing.mobileTouchTarget, maxWidth:'100%',
        alignSelf: 'flex-start', flexDirection: 'row',
        alignItems: 'center', gap: spacing.sm, opacity: pressed || disabled ? 0.6 : 1,
      })}>
      <Text style={[typography.button, { color: colors.brand, flexShrink:1 }]}>{label}</Text>
      <Ionicons name={icon} size={sizing.iconInline} color={colors.brand} importantForAccessibility="no" />
    </Pressable>
  );
}

export function announcementReadAt(announcement) {
  return announcement?.hoa_announcement_reads?.[0]?.read_at || null;
}

export function visibleAnnouncement(announcement, now=Date.now()) {
  return Boolean(announcement && Date.parse(announcement.published_at) <= now
    && (!announcement.expires_at || Date.parse(announcement.expires_at) > now));
}

export function useAnnouncementClock(enabled=true) {
  const [now,setNow]=useState(Date.now);
  useEffect(()=>{
    if(!enabled)return;
    setNow(Date.now());
    const timer=setInterval(()=>setNow(Date.now()),15000);
    return ()=>clearInterval(timer);
  },[enabled]);
  return now;
}

export function AnnouncementCard({ announcement, timeZone, onReadMore, expanded = false, subdivision }) {
  const { colors, spacing, typography } = useMobileDesign();
  const date = formatCommunityDate(announcement.published_at, timeZone);
  const unread = !announcementReadAt(announcement);
  return (
    <Card style={{ gap: spacing.sm, ...(unread && { borderColor: colors.brand }) }}>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        {date ? <Badge label={date} tone="neutral" /> : null}
        {announcement.pinned ? <Badge label={translate("Pinned")} tone="info" /> : null}
        {announcement.priority==='urgent' ? <Badge label={translate("Urgent")} tone="danger" /> : null}
        {announcement.expires_at ? <Badge label={'Ends '+formatCommunityDate(announcement.expires_at,timeZone)} tone="neutral" /> : null}
        {unread ? <Badge label={translate("Unread")} tone="info" /> : null}
      </View>
      <Text accessibilityRole="header" style={[typography.sectionTitle, { color: colors.text }]}>{announcement.title}</Text>
      {announcement.body ? (
        <Text numberOfLines={onReadMore && !expanded ? 3 : undefined} style={[typography.body, { color: colors.textSecondary }]}>
          {announcement.body}
        </Text>
      ) : null}
      {expanded&&subdivision?<OperationPhotoGallery subdivision={subdivision} purpose="announcement_media" target={announcement.id}/>:null}
      {onReadMore ? <CardAction label={expanded ? translate("Show less") : translate("Read more")} onPress={onReadMore}
        icon={expanded ? 'chevron-up' : 'arrow-forward'} /> : null}
    </Card>
  );
}

const COLLECTION_TONES = { Upcoming: 'pending', 'In progress': 'info', Completed: 'success' };

export function CollectionCard({ schedules, events, phaseId, timeZone }) {
  const { colors, spacing, radii, typography } = useMobileDesign();
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const interval = setInterval(() => setNow(new Date()), 60_000);
    return () => clearInterval(interval);
  }, []);
  const summary = getCollectionSummary({ schedules, events, phaseId, timeZone, now });
  const { next, status, event } = summary;
  const eventTime = event && collectionTimeLabel(new Date(event.created_at), summary.timeZone);

  return (
    <Card style={{ gap: spacing.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap', gap: spacing.md }}>
        <View style={{
          width: 40, height: 40, borderRadius: radii.md, backgroundColor: colors.surfaceAlt,
          alignItems: 'center', justifyContent: 'center',
        }}>
          <Ionicons name="trash-outline" size={21} color={colors.brand} />
        </View>
        <Text style={[typography.label, { flex: 1, minWidth: 90, color: colors.textSecondary }]}>Next collection</Text>
        {status ? <Badge label={status} tone={COLLECTION_TONES[status]} /> : null}
      </View>
      {next ? (
        <View style={{ gap: spacing.xs }}>
          <Text style={[typography.sectionTitle, { color: colors.text }]}>{next.relative}</Text>
          <Text style={[typography.body, { color: colors.textSecondary }]}>{next.date}</Text>
        </View>
      ) : (
        <Text style={[typography.body, { color: colors.textSecondary }]}>
          {phaseId ? 'No collection schedule published for your phase.' : 'No collection phase is linked to your address.'}
        </Text>
      )}
      {event ? (
        <Text style={[typography.caption, { color: colors.textSecondary, paddingTop: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border }]}>
          {status === 'Completed' ? translate("Completed") : 'Started'} today at {eventTime} in your phase
        </Text>
      ) : null}
    </Card>
  );
}
