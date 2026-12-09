import { translate } from '../language';
import React, { useState } from 'react';
import { View, Text, Pressable, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { C, R, SPACE, TYPE, liveStyleSheet } from '../theme';
import { usePortalMode } from '../hoa/portalState';
import { Screen, SectionTitle } from '../ui';

const RESIDENT_SECTIONS = [
  {
    category: 'Getting started',
    items: [
      { icon: 'home-outline', title: 'Verify your address', summary: 'Apply for resident access.',
        detail: 'Open the HOA tab and enter your registered phase, block, and lot. Submit your application and follow any requests for evidence. The HOA reviews your application before granting access to resident services.' },
      { icon: 'megaphone-outline', title: 'Announcements and collection', summary: 'Find community updates on Home.',
        detail: 'Open the latest announcement or tap View all to find earlier posts. Open Garbage collection in the HOA tab to see the schedule and collection updates for your phase.' },
    ],
  },
  {
    category: 'HOA services',
    items: [
      { icon: 'document-text-outline', title: 'Request a document', summary: 'Submit an HOA request and track its release.',
        detail: 'Open Documents in the HOA tab, choose a document type, and enter your reason. View the PDF form if one is available. Use My Document Requests to attach requested evidence and open the released document.' },
      { icon: 'calendar-outline', title: 'Book a facility', summary: 'Check available dates and the reservation fee.',
        detail: 'Open Facility bookings in the HOA tab. Choose your start and end dates and times, then review the fee for the full range. If payment is required, submit your payment reference for review. Find your reservation reference under My Reservations and show it to the HOA on arrival.' },
      { icon: 'receipt-outline', title: 'HOA dues and receipts', summary: 'Find charges and verified payments.',
        detail: 'Open Charges & dues in the HOA tab to see amounts, due dates, and payment instructions. Submit your payment reference or receipt proof for review. Open Payment receipts to see verified payments.' },
      { icon: 'qr-code-outline', title: 'Visitor QR passes', summary: 'Create a pass and check visitor arrival.',
        detail: 'Open Visitor Passes in the HOA tab. Enter the visitor details, date, and a duration from 1 to 7 days, then share the QR with your visitor. My Recent Visitors shows the arrival time after a guard records entry.' },
      { icon: 'car-outline', title: 'Delivery passes and vehicle stickers', summary: 'Request access for deliveries or register a vehicle.',
        detail: 'Use Delivery & Gate Passes to enter the delivery details and track the request under My Gate Passes. Use Vehicle Stickers to enter the vehicle details and upload the required documents before submitting.' },
      { icon: 'construct-outline', title: 'Request maintenance', summary: 'Report an issue and follow the HOA response.',
        detail: 'Open Service requests in the HOA tab. Choose a category, describe the issue, and send the request. Use My Service Requests to check for updates and attach evidence when available.' },
      { icon: 'bus-outline', title: 'Shuttle and contacts', summary: 'Request a tricycle or call the HOA contacts.',
        detail: 'In Shuttle, choose a pickup point and tap Request Tricycle. Track or cancel it under My Shuttle Requests. In Contacts, tap the call button next to a contact.' },
    ],
  },
];

const GUARD_SECTIONS = [
  {
    category: 'Guard portal',
    items: [
      { icon: 'shield-checkmark-outline', title: 'Activate your guard invitation', summary: 'Use the account linked to your invitation.',
        detail: 'Sign in to the Guard portal with the confirmed email address on your HOA invitation. Enter the invitation code and tap Claim guard invitation.' },
      { icon: 'qr-code-outline', title: 'Verify passes and record entry', summary: 'Check visitors, vehicle stickers, and deliveries at the gate.',
        detail: 'Use Scan or Passes to verify the credential. Compare the app details with the person and vehicle at the gate before confirming entry. Use Inside to record the departure.' },
      { icon: 'clipboard-outline', title: 'Shifts and incident reports', summary: 'Log incidents and hand over your shift.',
        detail: 'Open Incidents and tap Start security shift. Choose a category and save a report during the shift. Add handover notes when you end duty.' },
      { icon: 'bus-outline', title: 'Tricycle pickup requests', summary: 'Coordinate a pickup for a resident.',
        detail: 'Open the tricycle request under Passes or Inside. Check the pickup location, notify drivers, and generate a pickup QR once a driver accepts. Complete the request after pickup.' },
    ],
  },
];

const ACCOUNT_SECTION = {
  category: 'Account & settings',
  items: [
    { icon: 'log-in-outline', title: 'Signing in and account recovery', summary: 'Use email, Google, or your verified mobile number.',
      detail: 'Choose your portal and sign in. If you forgot your password, tap Forgot password? under the email sign-in option. Use Account security from Profile to update your sign-in details.' },
    { icon: 'notifications-outline', title: 'Manage phone alerts', summary: 'Change your alert preferences in Settings.',
      detail: 'Open Profile, then Settings and Phone Notifications. Turn alerts on or off, and open Phone alert and sound settings to adjust them on your device.' },
  ],
};

function Item({ icon, title, summary, detail, open, onPress, last }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ expanded: open }}
      style={[s.row, !last && s.rowBorder]}>
      <View style={s.rowTop}>
        <View style={s.icon}><Ionicons name={icon} size={16} color={C.primary} /></View>
        <View style={{ flex: 1 }}>
          <Text style={s.title}>{title}</Text>
          <Text style={s.summary}>{summary}</Text>
        </View>
        <Ionicons name={open ? 'chevron-up' : 'chevron-down'} size={16} color={C.muted} />
      </View>
      {open ? <Text style={s.detail}>{detail}</Text> : null}
    </Pressable>
  );
}

export function HelpScreen({ navigation } = {}) {
  const mode = usePortalMode(state => state.mode);
  const sections = [...(mode === 'guard' ? GUARD_SECTIONS : RESIDENT_SECTIONS), ACCOUNT_SECTION];
  const [open, setOpen] = useState(() => new Set());
  const toggle = (key) => setOpen((prev) => { const next = new Set(prev); next.has(key) ? next.delete(key) : next.add(key); return next; });

  return (
    <Screen title={translate("Help & tutorials")} onBack={navigation?.goBack}>
      {sections.map((sec) => (
        <View key={sec.category}>
          <SectionTitle>{sec.category}</SectionTitle>
          <View style={s.card}>
            {sec.items.map((it, i) => {
              const key = `${sec.category}|${it.title}`;
              return (
                <Item key={key} {...it} last={i === sec.items.length - 1} open={open.has(key)} onPress={() => toggle(key)} />
              );
            })}
          </View>
        </View>
      ))}
    </Screen>
  );
}

const s = liveStyleSheet(() => StyleSheet.create({
  card: { backgroundColor: C.card, borderWidth: StyleSheet.hairlineWidth, borderColor: C.line, borderRadius: R, overflow: 'hidden' },
  row: { paddingHorizontal: SPACE.md, paddingVertical: SPACE.md },
  rowBorder: { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: C.line },
  rowTop: { flexDirection: 'row', alignItems: 'center', gap: SPACE.md },
  icon: { width: 28, height: 28, borderRadius: 8, backgroundColor: C.primaryDim, alignItems: 'center', justifyContent: 'center' },
  title: { fontSize: TYPE.sm, fontWeight: '600', color: C.ink },
  summary: { fontSize: TYPE.xs, color: C.muted, marginTop: SPACE.xs },
  detail: { fontSize: TYPE.xs, color: C.ink, lineHeight: 19, marginTop: SPACE.sm, paddingLeft: SPACE['2xl'] },
}));
