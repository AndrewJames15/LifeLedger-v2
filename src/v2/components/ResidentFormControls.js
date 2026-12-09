import { translate } from '../../language';
import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { HOAButton } from '../../components/HOAAdminPrimitives';
import { formatResidentDate, manilaClock, manilaDateKey, manilaInstant } from '../../hoa/residentDates';
import { useMobileDesign } from '../design/ThemeProvider';
import { BottomSheet, Select } from './Sheet';

export function ResidentFormStack({ children }) {
  const { spacing } = useMobileDesign();
  return <View style={{ gap: spacing.lg }}>{children}</View>;
}

const WORDS = { gcash: 'GCash', maya: 'Maya', hoa: 'HOA', qr: 'QR', pdf: 'PDF', suv: 'SUV', id: 'ID' };
const STATUS_LABELS = {
  needs_info: 'More Information Needed', draft_upload: 'Receipt Upload Incomplete',
  pending_verification: 'Awaiting Verification', needs_resubmission: 'New Receipt Needed',
};

export function residentLabel(value) {
  const label = String(value ?? '');
  if (Object.hasOwn(STATUS_LABELS, label)) return STATUS_LABELS[label];
  return label.replace(/_/g, ' ').replace(/\b[a-zA-Z][a-zA-Z0-9]*(?:['’][a-zA-Z]+)?\b/g, word => {
    const lower = word.toLowerCase();
    if (Object.hasOwn(WORDS, lower)) return WORDS[lower];
    return word[0].toUpperCase() + (word === word.toUpperCase() ? lower.slice(1) : word.slice(1));
  });
}

export function ResidentSelect({ label, value, options, onChange, disabled, placeholder }) {
  return <Select label={label} value={value}
    options={options.map(option => typeof option === 'string'
      ? { value: option, label: residentLabel(option) }
      : { value: option.value, label: option.preserveLabel ? option.label : residentLabel(option.label) })}
    onChange={onChange} disabled={disabled || options.length === 0}
    placeholder={placeholder} clearable={false} />;
}

export function SectionTabs({ choices, value, onChange, style }) {
  const { colors, radii, spacing, typography, sizing } = useMobileDesign();
  const {width,fontScale}=useWindowDimensions();
  const stacked=width<sizing.compactWidth||fontScale>=sizing.largeFontScale;
  return <View accessibilityRole="tablist" style={[{
    flexDirection: stacked ? 'column' : 'row', padding: spacing.xs, gap: spacing.xs,
    backgroundColor: colors.surfaceAlt, borderRadius: radii.md,
  },style]}>
    {choices.map(([id, label]) => (
      <Pressable key={id} accessibilityRole="tab" accessibilityState={{ selected: value === id }}
        onPress={() => onChange(id)} style={({pressed})=>({
          flex: stacked ? undefined : 1, minWidth: 0, minHeight: sizing.mobileTouchTarget,
          paddingVertical: spacing.sm, paddingHorizontal: spacing.sm,
          justifyContent: 'center', alignItems: 'center',
          backgroundColor: value === id ? colors.surface : pressed ? colors.hover : 'transparent', borderRadius: radii.sm,
        })}>
        <Text style={[typography.button, { textAlign: 'center', color: value === id ? colors.brand : colors.textSecondary }]}>{label}</Text>
      </Pressable>
    ))}
  </View>;
}

function monthPage(day, delta = 0) {
  const date = new Date(day.slice(0, 7) + '-01T00:00:00Z');
  date.setUTCMonth(date.getUTCMonth() + delta);
  return date;
}

function DateControl({ label, text, icon, onPress, disabled, compact = false }) {
  const { colors, radii, spacing, typography, sizing } = useMobileDesign();
  return <Pressable accessibilityRole="button" accessibilityLabel={label} accessibilityValue={{ text }}
    accessibilityState={{ disabled: !!disabled }} disabled={disabled} onPress={onPress}
    style={({ pressed }) => ({
      minHeight: sizing.mobileTouchTarget, minWidth: sizing.mobileTouchTarget, flexDirection: 'row', alignItems: 'center', gap: spacing.sm,
      paddingHorizontal: compact ? spacing.sm : spacing.md, paddingVertical: spacing.sm, borderRadius: radii.md,
      borderWidth: 1, borderColor: colors.inputBorder, backgroundColor: colors.inputBackground,
      opacity: disabled || pressed ? 0.65 : 1,
    })}>
    <Text style={[typography.body, { flex: 1, color: colors.text }]}>{text}</Text>
    <Ionicons name={icon} size={compact ? 15 : 19} color={colors.brand} />
  </Pressable>;
}

export function ResidentDateField({
  label, value, onChange, withTime = false, minDate, maxDate, disabled,
  onCalendarMonth, isDateUnavailable, calendarMessage,
}) {
  const { colors, radii, spacing, typography, sizing } = useMobileDesign();
  const {width,fontScale}=useWindowDimensions();
  const sheetWidth=Math.min(width,sizing.sheetMaxWidth)-2*(width<480?sizing.mobileSideGutter:spacing.xl);
  const calendarCell=Math.max(sizing.mobileTouchTarget,Math.floor(sheetWidth/7));
  const timeColumns=Math.max(1,Math.min(6,Math.floor(sheetWidth/sizing.mobileTouchTarget)));
  const [visible, setVisible] = useState(false);
  const [month, setMonth] = useState(() => monthPage(manilaDateKey()));
  const [day, setDay] = useState('');
  const [clock, setClock] = useState(() => manilaClock());
  const [panel, setPanel] = useState('calendar');

  function open() {
    const date = value ? (withTime ? manilaDateKey(value) : value) : '';
    const today = manilaDateKey();
    setDay(date);
    setMonth(monthPage(date || (minDate && minDate > today ? minDate : today)));
    setClock(manilaClock(withTime && value ? value : new Date()));
    setPanel('calendar');
    setVisible(true);
  }

  const firstDay = month.getUTCDay();
  const length = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 0)).getUTCDate();
  const monthKey = month.toISOString().slice(0, 7);
  useEffect(() => {
    if (visible) onCalendarMonth?.(monthKey);
  }, [visible, monthKey, onCalendarMonth]);
  const days = Array.from({ length: firstDay + length }, (_, i) => i < firstDay
    ? null : `${monthKey}-${String(i - firstDay + 1).padStart(2, '0')}`);
  const title = new Intl.DateTimeFormat('en-US', {
    month: 'long', year: 'numeric', timeZone: 'UTC',
  }).format(month);
  const inRange = !!day && (!minDate || day >= minDate) && (!maxDate || day <= maxDate) && !isDateUnavailable?.(day);
  const afternoon = clock.hour >= 12;
  const hour = clock.hour % 12 || 12;

  function apply() {
    if (!inRange) return;
    onChange(withTime ? manilaInstant(day, clock.hour, clock.minute) : day);
    setVisible(false);
  }

  return <View style={{ gap: spacing.xs }}>
    <Text style={[typography.label, { color: colors.text }]}>{label}</Text>
    <DateControl label={label} text={value ? formatResidentDate(value, withTime) : translate("Choose a date")}
      icon="calendar-outline" onPress={open} disabled={disabled} />
    <BottomSheet visible={visible} onClose={() => setVisible(false)} title={label}>
      <ScrollView style={{ flexShrink: 1 }} keyboardShouldPersistTaps="handled" nestedScrollEnabled>
      {panel === 'calendar' ? <>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: spacing.sm }}>
          {[[-1, 'Previous month', 'chevron-back'], [0, title], [1, 'Next month', 'chevron-forward']].map(([shift, name, icon]) => {
            if(!shift)return <Text key={shift} accessibilityRole="header"
              style={[typography.button,{color:colors.text,flex:1,textAlign:'center'}]}>{name}</Text>;
            const blocked=shift<0?Boolean(minDate&&minDate.slice(0,7)>=monthKey):Boolean(maxDate&&maxDate.slice(0,7)<=monthKey);
            return <Pressable key={shift} accessibilityRole="button" accessibilityLabel={name}
              accessibilityState={{disabled:blocked}} disabled={blocked}
              onPress={() => setMonth(current => monthPage(current.toISOString(), shift))} style={({pressed})=>({
                minWidth:sizing.mobileTouchTarget,minHeight:sizing.mobileTouchTarget,justifyContent:'center',alignItems:'center',
                borderRadius:radii.sm,backgroundColor:pressed?colors.hover:'transparent',opacity:blocked?0.45:1,
              })}><Ionicons name={icon} size={sizing.iconInline} color={colors.brand} /></Pressable>;
          })}
        </View>
        {calendarMessage?<Text style={[typography.caption,{color:colors.textSecondary,marginBottom:spacing.sm}]}>{calendarMessage}</Text>:null}
        <ScrollView horizontal nestedScrollEnabled persistentScrollbar={7*calendarCell>sheetWidth}
          contentContainerStyle={{flexGrow:1,justifyContent:'center'}} style={{flexGrow:0,marginBottom:spacing.md}}>
        <View style={{ width:7*calendarCell, flexDirection:'row', flexWrap:'wrap' }}>
          {['Sun','Mon','Tue','Wed','Thu','Fri','Sat'].map(name => (
            <Text key={name} style={[typography.caption, { width:calendarCell, textAlign:'center', color:colors.textSecondary }]}>{name}</Text>
          ))}
          {days.map((date, index) => {
            if (!date) return <View key={index} style={{ width:calendarCell }} />;
            const booked = Boolean(isDateUnavailable?.(date));
            const unavailable = booked || Boolean((minDate && date < minDate) || (maxDate && date > maxDate));
            const selected = date === day;
            return <Pressable key={date} accessibilityRole="button"
              accessibilityLabel={formatResidentDate(date)+(booked?', unavailable':'')}
              accessibilityState={{ selected, disabled: unavailable }} disabled={unavailable}
              onPress={() => setDay(date)} style={{
                width:calendarCell,minHeight:sizing.mobileTouchTarget,alignItems:'center',justifyContent:'center',
                borderRadius: radii.sm, backgroundColor: booked ? colors.status.neutral.background
                  : selected ? colors.primaryButton : 'transparent',
              }}>
              <Text style={[typography.body, { color: booked ? colors.status.neutral.text : selected ? colors.primaryButtonText : colors.text,
                opacity: unavailable && !booked ? 0.4 : 1 }]}>{Number(date.slice(-2))}</Text>
            </Pressable>;
          })}
        </View>
        </ScrollView>
        <HOAButton title={withTime ? translate("Choose time") : translate("Use selected date")} disabled={!inRange}
          onPress={withTime ? () => setPanel('time') : apply} />
      </> : <>
        <Text style={[typography.body, { color: colors.textSecondary }]}>{translate("Philippine time")}</Text>
        <View style={{ flexDirection:fontScale>=sizing.largeFontScale?'column':'row',gap:spacing.sm,marginVertical:spacing.md }}>
          {[
            ['Hour', String(hour), 'chevron-down', () => setPanel('hour')],
            ['Minute', String(clock.minute).padStart(2, '0'), 'chevron-down', () => setPanel('minute')],
            ['AM or PM', afternoon ? 'PM' : 'AM', 'swap-vertical-outline',
              () => setClock(current => ({ ...current, hour: (current.hour + 12) % 24 }))],
          ].map(([name, text, icon, onPress]) => <View key={name} style={{ flex: 1, gap: spacing.xs }}>
            <Text style={[typography.caption,{ color: colors.textSecondary }]}>{name}</Text>
            <DateControl label={name} text={text} icon={icon} onPress={onPress} compact />
          </View>)}
        </View>
        {panel === 'hour' || panel === 'minute' ? (
          <ScrollView nestedScrollEnabled style={{ maxHeight: 175 }} contentContainerStyle={{ flexDirection: 'row', flexWrap: 'wrap' }}>
            {Array.from({ length: panel === 'hour' ? 12 : 60 }, (_, index) => {
              const isHour = panel === 'hour';
              const number = isHour ? index + 1 : index;
              const option = isHour ? String(number) : String(number).padStart(2, '0');
              const selected = number === (isHour ? hour : clock.minute);
              return <Pressable key={index} accessibilityRole="button" accessibilityLabel={`${isHour ? 'Hour' : 'Minute'} ${option}`}
                accessibilityState={{ selected }} onPress={() => {
                  setClock(current => isHour ? { ...current, hour: number % 12 + (afternoon ? 12 : 0) }
                    : { ...current, minute: number });
                  setPanel('time');
                }} style={{
                  width:`${100/timeColumns}%`,minWidth:sizing.mobileTouchTarget,minHeight:sizing.mobileTouchTarget,
                  alignItems:'center',justifyContent:'center',
                  borderRadius: radii.sm, backgroundColor: selected ? colors.surfaceAlt : 'transparent',
                }}>
                <Text style={[typography.body, { color: colors.text }]}>{option}</Text>
              </Pressable>;
            })}
          </ScrollView>
        ) : null}
        <HOAButton title={translate("Use date and time")} onPress={apply} />
        <HOAButton title={translate("Back to calendar")} variant="secondary" onPress={() => setPanel('calendar')} />
      </>}
      </ScrollView>
    </BottomSheet>
  </View>;
}
