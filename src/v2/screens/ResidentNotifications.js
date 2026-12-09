import { translate } from '../../language';
import React, { useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useMobileDesign } from '../design/ThemeProvider';
import { Badge, Card, EmptyState } from '../components/Primitives';
import { Button } from '../components/Button';
import { formatCommunityDate } from '../components/CommunityCards';

const NOTICE_TYPES = {
  announcement: ['Announcement', 'megaphone-outline'],
  collection: ['Garbage collection', 'trash-outline'],
  payment: ['Payment', 'card-outline'],
  document: ['Document', 'document-text-outline'],
  service: ['Service request', 'construct-outline'],
  community_request: ['Community request', 'create-outline'],
  booking: ['Reservation', 'calendar-outline'],
  delivery: ['Gate pass', 'log-in-outline'],
  shuttle: ['Shuttle', 'bus-outline'],
};

export function ResidentNotifications({ inbox, onOpen, onMarkAll, markingAll, timeZone, onViewRequest }) {
  const { colors, spacing, radii, typography } = useMobileDesign();
  const [expanded, setExpanded] = useState(null);
  const unread = inbox.filter(notice => !notice.read_at).length;

  return (
    <>
      <Button title={markingAll ? translate("Marking as read…") : translate("Mark All as Read")} variant="secondary"
        disabled={markingAll} onPress={onMarkAll} />
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: spacing.sm }}>
        <Text accessibilityRole="header" style={[typography.sectionTitle, { color: colors.text }]}>{translate("Recent notifications")}</Text>
        {unread ? <Badge label={unread + ' unread'} tone="info" /> : null}
      </View>
      {inbox.length ? inbox.map(notice => {
        const [category, icon] = NOTICE_TYPES[notice.category] || ['HOA update', 'notifications-outline'];
        const isOpen = expanded === notice.id;
        const isUnread = !notice.read_at;
        const metaColor = isUnread ? colors.text : colors.textSecondary;
        return (
          <Card key={notice.id} style={{ gap: spacing.sm, backgroundColor: isUnread ? colors.status.info.background : colors.surface,
            borderColor: isUnread ? colors.brand : colors.border }}>
            <Pressable accessibilityRole="button" accessibilityState={{ expanded: isOpen }}
              accessibilityLabel={[notice.title, category, isUnread && 'Unread'].filter(Boolean).join(', ')}
              onPress={() => {
                setExpanded(isOpen ? null : notice.id);
                if (!isOpen && isUnread) onOpen(notice);
              }}
              style={({ pressed }) => ({ gap: spacing.sm, opacity: pressed ? 0.7 : 1 })}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
                <View style={{
                  width: 40, height: 40, borderRadius: radii.md, backgroundColor: colors.surfaceAlt,
                  alignItems: 'center', justifyContent: 'center',
                }}>
                  <Ionicons name={icon} size={20} color={colors.brand} />
                </View>
                <View style={{ flex: 1, gap: spacing.xs }}>
                  <Text style={[typography.label, { color: metaColor }]}>{category}</Text>
                  <Text style={[typography.caption, { color: metaColor }]}>{formatCommunityDate(notice.created_at, timeZone)}</Text>
                </View>
                <Ionicons name={isOpen ? 'chevron-up' : 'chevron-down'} size={18} color={colors.textSecondary} />
              </View>
              <Text style={[typography.sectionTitle, { color: colors.text, fontWeight: isUnread ? '700' : '400' }]}>{notice.title}</Text>
              {isUnread ? <Badge label={translate("Unread")} tone="info" /> : null}
            </Pressable>
            {isOpen && notice.category==='community_request' && onViewRequest ?
              <Button title={translate("Open Community requests")} variant="secondary" onPress={onViewRequest}/> : null}
            {isOpen && notice.body ? <Text style={[typography.body, { color: metaColor }]}>{notice.body}</Text> : null}
          </Card>
        );
      }) : <EmptyState icon="notifications-outline" title={translate("No notifications yet")} />}
    </>
  );
}
