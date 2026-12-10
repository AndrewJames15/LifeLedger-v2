import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { MaterialCommunityIcons } from '@expo/vector-icons';
import { guardActionBlock } from '../../hoa/guardCredentials';
import { formatResidentDate } from '../../hoa/residentDates';
import { translate } from '../../language';
import { BottomSheet, Button } from '../components';
import { FormField } from '../components/Forms';
import { useV2Theme } from '../design/ThemeProvider';

const CREDENTIALS = {
  visitor: { label: 'Visitor pass', icon: 'ticket-outline', action: 'Confirm entry' },
  vehicle: { label: 'Vehicle sticker', icon: 'car-outline', action: 'Confirm entry' },
  truck: { label: 'Collection truck', icon: 'truck-outline', action: 'Log arrival' },
  delivery: { label: 'Delivery pass', icon: 'cube-outline', action: 'Record entry' },
  construction: { label: 'Construction pass', icon: 'hammer-wrench', action: 'Record entry' },
  gatePass: { label: 'Delivery or construction pass', icon: 'cube-outline', action: 'Record entry' },
  pickup: { label: 'Tricycle pickup', icon: 'navigation-variant-outline', action: 'Open pickup map' },
};
const STATUSES = {
  valid: ['Valid', 'success', 'check-circle-outline'],
  expired: ['Expired', 'danger', 'clock-outline'],
  unpaid: ['Unpaid', 'pending', 'credit-card-outline'],
  notFound: ['Not found', 'danger', 'magnify'],
  unrecognized: ['Not recognized', 'pending', 'qrcode-scan'],
  outsideWindow: ['Outside valid time', 'pending', 'clock-outline'],
  blocked: ['Entry blocked', 'danger', 'cancel'],
  checkError: ['Could not verify', 'pending', 'alert-circle-outline'],
  recordError: ['Could not confirm recording', 'pending', 'alert-circle-outline'],
  review: ['Match found', 'pending', 'clipboard-outline'],
  pickup: ['Pickup location', 'neutral', 'map-marker-outline'],
  recorded: ['Entry recorded', 'success', 'check-circle-outline'],
  departed: ['Exit recorded', 'success', 'check-circle-outline'],
  opened: ['Pickup map opened', 'neutral', 'navigation-variant-outline'],
};
const PAYMENT_LABELS = {
  verified: 'Verified', account_approved: 'Account approved', waived: 'Waived',
  cleared: 'Cleared', unpaid: 'Unpaid', pending: 'Pending', rejected: 'Rejected',
};

function credential(result) {
  if (result.type !== 'delivery') return CREDENTIALS[result.type];
  if (result.data?.purpose === 'construction') return CREDENTIALS.construction;
  return result.data?.purpose ? CREDENTIALS.delivery : CREDENTIALS.gatePass;
}

export function ScanIconButton({ icon, label, onPress, disabled, selected, expanded, colors: fixedColors }) {
  const { colors: themeColors, sizing, radii } = useV2Theme();
  const colors = fixedColors || themeColors;
  const [focused, setFocused] = useState(false);
  return <Pressable accessibilityRole="button" accessibilityLabel={translate(label)}
    accessibilityState={{ disabled: !!disabled, selected, expanded }}
    onPress={onPress} disabled={disabled} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
    style={({ pressed }) => [styles.iconControl, {
      minWidth: sizing.mobileTouchTarget, minHeight: sizing.mobileTouchTarget, borderRadius: radii.md,
      backgroundColor: selected ? colors.primaryButton : pressed || expanded ? colors.hover : colors.surfaceAlt,
      borderColor: focused ? colors.focus : 'transparent', borderWidth: sizing.focusWidth,
      opacity: disabled ? 0.5 : 1,
    }]}>
    <MaterialCommunityIcons name={icon} size={sizing.iconStandalone}
      color={selected ? colors.primaryButtonText : colors.text} importantForAccessibility="no"/>
  </Pressable>;
}

const join = (...items) => items.filter(Boolean).join(' · ');
const destination = data => join(data.phase, data.block && translate('Block {number}', { number: data.block }),
  data.lot && translate('Lot {number}', { number: data.lot }));
const dateRange = (start, end) => [formatResidentDate(start, true), formatResidentDate(end, true)].filter(Boolean).join(' – ');
const vehicleName = data => [data.make, data.model].filter(Boolean).join(' ');
const deliveryVehicle = data => join(data.plate_number, data.vehicle_class);

function scanFields(result, expanded) {
  const data = result.data || {};
  switch (result.type) {
    case 'visitor':
      return [
        ['Destination', destination(data)], ['Validity period', dateRange(data.valid_from, data.valid_until)],
        ['Plate', data.vehicle_plate || translate('No vehicle plate')],
        ...(expanded ? [['Visitor', data.visitor_name], ['Purpose', data.purpose]] : []),
      ];
    case 'vehicle':
      return [
        ['Registered vehicle', join(data.plate_number, vehicleName(data), data.color)],
        ...(expanded ? [['Sticker serial', data.serial], ['Registered location', destination(data)],
          ['Valid until', formatResidentDate(data.expires_at, true)]] : []),
      ];
    case 'truck':
      return [
        ['Plate', data.plate_number], ['Movement', translate(data.visit ? 'Departure' : 'Arrival')],
        ['Last recorded phase', data.phase || translate('No phase recorded')],
        ...(expanded ? [['Vehicle', data.description], ['Arrived at', formatResidentDate(data.visit?.entered_at, true)]] : []),
      ];
    case 'delivery': {
      const cargo = Array.isArray(data.materials) ? data.materials.map(item =>
        [item.name, item.qty, item.unit].filter(value => value != null && value !== '').join(' ')).join('\n') : '';
      const trips = data.trips_used != null && data.trips_allowed != null ? [data.trips_used, data.trips_allowed].join(' / ') : '';
      return [
        ['Driver', data.driver_name], ['Vehicle', deliveryVehicle(data)],
        ['Cargo', cargo || (!result.token ? translate('Scan QR to view cargo') : '')], ['Trips used', trips],
        ['Payment status', translate(PAYMENT_LABELS[data.payment_state] || 'Unknown')],
        ...(expanded ? [['Pass number', data.pass_no], ['Contractor', data.contractor],
          ['Validity period', dateRange(data.window_start, data.window_end)]] : []),
      ];
    }
    default:
      return [];
  }
}

function DetailRows({ fields }) {
  const { colors, typography, spacing } = useV2Theme();
  const { width, fontScale } = useWindowDimensions();
  const stack = width < 360 || fontScale >= 1.4;
  return fields.map(([label, value]) => <View key={label} style={[styles.detailRow, {
    flexDirection: stack ? 'column' : 'row', gap: stack ? spacing.xs : spacing.md,
    paddingVertical: spacing.sm, borderBottomColor: colors.border,
  }]}>
    <Text style={[typography.label, { color: colors.textSecondary, width: stack ? undefined : '34%' }]}>{translate(label)}</Text>
    <Text style={[typography.body, { color: colors.text, flex: stack ? undefined : 1, fontWeight: '600' }]}>{value || '—'}</Text>
  </View>);
}

export function GuardScanMatches({ matches, onChoose, onRescan, reduceMotion }) {
  const { colors, spacing, typography, sizing, radii } = useV2Theme();
  return <BottomSheet visible onClose={onRescan} title={translate('Matching records')} animationType={reduceMotion ? 'none' : 'slide'}>
    <ScrollView style={styles.scroll} contentContainerStyle={{ gap: spacing.sm }}>
      {matches.map(result => {
        const { label, icon } = credential(result);
        const data = result.data;
        const summary = join(data.pass_no, data.plate_number, data.driver_name);
        return <Pressable key={result.type + result.id} onPress={() => onChoose(result)} accessibilityRole="button"
          style={({ pressed }) => [styles.match, {
            gap: spacing.md, padding: spacing.md, minHeight: sizing.mobileTouchTarget,
            borderRadius: radii.md, backgroundColor: pressed ? colors.hover : colors.surfaceAlt,
          }]}>
          <MaterialCommunityIcons name={icon} size={sizing.iconStandalone} color={colors.brand} importantForAccessibility="no"/>
          <View style={styles.matchText}>
            <Text style={[typography.label, { color: colors.text }]}>{translate(label)}</Text>
            <Text style={[typography.body, { color: colors.textSecondary }]}>{summary}</Text>
          </View>
          <MaterialCommunityIcons name="chevron-right" size={sizing.iconInline} color={colors.brand} importantForAccessibility="no"/>
        </Pressable>;
      })}
    </ScrollView>
  </BottomSheet>;
}

export function GuardScanResult({ result, initialPlate, reduceMotion, busy, onConfirm, onRescan, onIncident }) {
  const { colors, spacing, typography, sizing, radii } = useV2Theme();
  const [expanded, setExpanded] = useState(false);
  const [observedPlate, setObservedPlate] = useState(initialPlate);
  const [notes, setNotes] = useState('');
  const type = credential(result);
  const [status, tone, statusIcon] = STATUSES[result.status];
  const statusColors = colors.status[tone];
  const done = ['recorded', 'departed', 'opened'].includes(result.status);
  const showPlate = !!result.action && ['vehicle', 'delivery'].includes(result.type);
  const reason = guardActionBlock(result, observedPlate);
  const actionLabel = result.action === 'truckExit' ? 'Log departure' : type?.action;
  const actionIcon = result.action === 'truckExit' ? 'logout' :
    result.action === 'openMap' ? 'navigation-variant-outline' : 'login';

  return <BottomSheet visible onClose={busy ? undefined : onRescan} title={translate(type?.label || 'Scan result')}
    headerLeading={type ? <View style={[styles.typeIcon, { borderRadius: radii.md, backgroundColor: colors.surfaceAlt }]}>
      <MaterialCommunityIcons name={type.icon} size={sizing.iconStandalone} color={colors.brand} importantForAccessibility="no"/>
    </View> : null} animationType={reduceMotion ? 'none' : 'slide'}>
    <ScrollView style={styles.scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: spacing.md }}>
      <View style={[styles.banner, { backgroundColor: statusColors.background, borderRadius: radii.md, padding: spacing.md, gap: spacing.sm }]}>
        <MaterialCommunityIcons name={statusIcon} color={statusColors.text} size={28} importantForAccessibility="no"/>
        <View style={styles.matchText}>
          <Text accessibilityLiveRegion="polite" style={[typography.pageTitle, { color: statusColors.text }]}>{translate(status)}</Text>
          {!result.action && reason ? <Text style={[typography.body, { color: statusColors.text }]}>{translate(reason)}</Text> : null}
        </View>
      </View>
      {result.data && !done ? <View>
        <DetailRows fields={scanFields(result, expanded)}/>
        {showPlate ? <FormField label={translate('Plate at gate')} value={observedPlate} onChangeText={setObservedPlate}
          autoCapitalize="characters" autoCorrect={false} maxLength={24} editable={!busy} style={{ marginTop: spacing.md }}/> : null}
        {expanded && showPlate && result.type === 'delivery' ? <FormField label={translate('Inspection notes (optional)')}
          value={notes} onChangeText={setNotes} maxLength={1000} editable={!busy} style={{ marginTop: spacing.sm }}/> : null}
      </View> : null}
    </ScrollView>
    {result.action && reason ? <Text accessibilityLiveRegion="polite" style={[typography.label, { color: colors.status.danger.text }]}>
      {translate(reason)}
    </Text> : null}
    {!done ? <View style={[styles.actions, { gap: spacing.sm }]}>
      {result.data ? <ScanIconButton icon="information-outline" label="View details" expanded={expanded}
        onPress={() => setExpanded(value => !value)} disabled={busy}/> : null}
      <ScanIconButton icon="alert-outline" label="Report incident" onPress={onIncident} disabled={busy}/>
      <ScanIconButton icon="reload" label="Rescan" onPress={onRescan} disabled={busy}/>
    </View> : null}
    {done ? <Button title={translate('Scan again')} icon={<MaterialCommunityIcons name="qrcode-scan" color={colors.primaryButtonText} size={20}/>}
      onPress={onRescan}/> : actionLabel ? <Button title={translate(actionLabel)}
      icon={<MaterialCommunityIcons name={actionIcon} color={colors.primaryButtonText} size={20}/>}
      style={styles.primaryAction} disabled={!result.action || !!reason} loading={busy}
      onPress={() => onConfirm(result, observedPlate, notes)}/> : null}
  </BottomSheet>;
}

const styles = StyleSheet.create({
  actions: { flexDirection: 'row', justifyContent: 'flex-end' },
  banner: { flexDirection: 'row', alignItems: 'center' },
  detailRow: { borderBottomWidth: StyleSheet.hairlineWidth },
  iconControl: { alignItems: 'center', justifyContent: 'center' },
  match: { flexDirection: 'row', alignItems: 'center' },
  matchText: { flex: 1 },
  primaryAction: { minHeight: 56 },
  scroll: { flexGrow: 0, flexShrink: 1 },
  typeIcon: { width: 40, height: 40, alignItems: 'center', justifyContent: 'center' },
});
