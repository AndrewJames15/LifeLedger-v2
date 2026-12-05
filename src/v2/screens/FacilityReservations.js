import React, { useEffect, useState } from 'react';
import { Alert, Image, Text, View } from 'react-native';
import { supabase } from '../../lib/supabase';
import { formatResidentDate, manilaDateKey } from '../../hoa/residentDates';
import { formatPeso, reservationFee } from '../../hoa/residentPayments';
import { useV2Theme } from '../design/ThemeProvider';
import { Badge, Card, EmptyState } from '../components/Primitives';
import { Button } from '../components/Button';
import { FormField } from '../components/Forms';
import { useScreenRefresh } from '../components/Screen';
import { ResidentDateField, ResidentFormStack, ResidentSelect, residentLabel } from '../components/ResidentFormControls';

export const FACILITY_FIELDS = 'id,name,description,booking_fee,reservation_fee_percent,active';
export const BOOKING_FIELDS = 'id,facility_id,starts_at,ends_at,status,purpose,review_note,reservation_fee,daily_rental_rate,reservation_fee_percent,hold_expires_at,payment_method_name,payment_reference,payment_date,payment_verified_at';

function FeeSummary({ rate, percent, fee }) {
  const { colors, typography, spacing, radii } = useV2Theme();
  return <View style={{ backgroundColor: colors.surfaceAlt, padding: spacing.md, borderRadius: radii.md, gap: spacing.xs }}>
    <Text style={[typography.caption, { color: colors.text }]}>Daily rental rate {formatPeso(rate)}</Text>
    <Text style={[typography.label, { color: colors.text }]}>Reservation fee ({Number(percent)}%)</Text>
    <Text style={[typography.sectionTitle, { color: colors.text }]}>{formatPeso(fee)}</Text>
  </View>;
}

function ReservationCheckout({ booking, facility, subdivisionId, onSubmit, onCancel, onBack, busy }) {
  const { colors, typography, sizing } = useV2Theme();
  const [methods, setMethods] = useState([]);
  const [chosen, setChosen] = useState('');
  const [reference, setReference] = useState('');
  const [paidOn, setPaidOn] = useState('');
  const [qr, setQr] = useState(null);
  const [errorText, setErrorText] = useState('');
  const [now, setNow] = useState(Date.now);
  const method = methods.find(item => item.id === chosen);
  const expired = Date.parse(booking.hold_expires_at) <= now;

  async function loadMethods() {
    const { data, error } = await supabase.from('hoa_online_payment_methods')
      .select('id,name,provider,account_name,account_number,instructions,qr_path,min_amount,max_amount')
      .eq('subdivision_id', subdivisionId).eq('active', true).is('archived_at', null).order('sort_order');
    if (error) throw error;
    const options = (data || []).filter(item =>
      (item.min_amount == null || Number(booking.reservation_fee) >= Number(item.min_amount))
      && (item.max_amount == null || Number(booking.reservation_fee) <= Number(item.max_amount)));
    setMethods(options);
    setChosen(old => options.some(item => item.id === old) ? old : options[0]?.id || '');
    setErrorText(options.length ? '' : 'Contact the HOA office for a payment method that accepts this fee.');
  }

  const refresh = () => loadMethods().catch(error => setErrorText(error.message));
  useEffect(() => { refresh(); }, [booking.id, subdivisionId]);
  useScreenRefresh(refresh);
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    let current = true;
    setQr(null);
    if (method?.qr_path) supabase.storage.from('hoa-online-qr').createSignedUrl(method.qr_path, 120)
      .then(({ data }) => { if (current) setQr(data?.signedUrl || null); });
    return () => { current = false; };
  }, [method?.qr_path]);

  return <Card>
    <ResidentFormStack>
      <Text accessibilityRole="header" style={[typography.sectionTitle, { color: colors.text }]}>Reservation payment</Text>
      <Text style={[typography.body, { color: colors.text }]}>{facility?.name || 'Facility'} · {formatResidentDate(booking.starts_at, true)}</Text>
      <FeeSummary rate={booking.daily_rental_rate} percent={booking.reservation_fee_percent} fee={booking.reservation_fee}/>
      {expired ? <Text accessibilityRole="alert" style={[typography.body, { color: colors.status.danger.text }]}>
        This date hold expired. If you already paid, contact the HOA office with your reference.
      </Text> : <>
        <Text style={[typography.body, { color: colors.textSecondary }]}>
          Held until {formatResidentDate(booking.hold_expires_at, true)}. Pay through an official HOA method and submit your payment details for review.
        </Text>
        <ResidentSelect label="Payment method" value={chosen} onChange={setChosen} disabled={busy}
          options={methods.map(item => ({ value: item.id, label: item.name }))}/>
        {method ? <>
          <Text selectable style={[typography.body, { color: colors.text }]}>
            {[method.provider, method.account_name, method.account_number].filter(Boolean).join(' · ')}
          </Text>
          {qr ? <Image accessibilityLabel="Official HOA payment QR" source={{uri:qr}} resizeMode="contain"
            style={{width:'100%',height:sizing.qrImageHeight,backgroundColor:'#FFFFFF'}}/> : null}
          {method.instructions ? <Text style={[typography.body, { color: colors.textSecondary }]}>{method.instructions}</Text> : null}
        </> : null}
        {errorText ? <Text accessibilityRole="alert" style={[typography.body, { color: colors.status.danger.text }]}>{errorText}</Text> : null}
        <FormField label="Payment reference" value={reference} onChangeText={setReference} maxLength={120} editable={!busy}/>
        <ResidentDateField label="Payment date" value={paidOn} onChange={setPaidOn} maxDate={manilaDateKey()} disabled={busy}/>
        <Button title="Submit reservation and payment" loading={busy}
          disabled={!method||reference.trim().length<5||!paidOn}
          onPress={()=>onSubmit(booking,chosen,reference.trim(),paidOn)}/>
      </>}
      <Button title="Release this date" variant="secondary" disabled={busy} onPress={()=>onCancel(booking)}/>
      <Button title="Back to reservations" variant="secondary" disabled={busy} onPress={onBack}/>
    </ResidentFormStack>
  </Card>;
}

export function FacilityReservations({ section, membership, facilities, bookings, onRefresh, onHistory }) {
  const { colors, typography, spacing } = useV2Theme();
  const [facilityId, setFacilityId] = useState('');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [purpose, setPurpose] = useState('');
  const [calendarMonth, setCalendarMonth] = useState('');
  const [availability, setAvailability] = useState(null);
  const [retry, setRetry] = useState(0);
  const [busy, setBusy] = useState(false);
  const [checkout, setCheckout] = useState(null);
  const selected = facilities.find(item => item.id === facilityId) || facilities[0];
  const facility = selected?.id;
  const fee = selected ? reservationFee(selected.booking_fee, selected.reservation_fee_percent) : null;
  const requestKey = facility && calendarMonth ? facility + '/' + calendarMonth : null;
  const calendar = availability?.key === requestKey && requestKey ? availability : null;
  const heldBooking = bookings.find(item => item.id === checkout && item.status === 'awaiting_payment');
  useEffect(()=>{setCheckout(null);},[section]);

  useEffect(() => {
    if (!requestKey) return undefined;
    let current = true;
    setAvailability(null);
    supabase.rpc('hoa_facility_unavailable_dates', { p_facility: facility, p_month: calendarMonth + '-01' })
      .then(({ data, error }) => {
        if (current) setAvailability({ key: requestKey, days: new Set((data || []).map(row=>row.booked_on)), error });
      }, error => { if (current) setAvailability({ key: requestKey, error }); });
    return () => { current = false; };
  }, [facility, calendarMonth, requestKey, retry]);
  useScreenRefresh(() => setRetry(value => value + 1));

  async function run(name, params, after) {
    if (busy) return;
    setBusy(true);
    try {
      const { data, error } = await supabase.rpc(name, params);
      if (error) throw error;
      await onRefresh();
      setRetry(value => value + 1);
      after?.(data);
    } catch (error) {
      setRetry(value => value + 1);
      Alert.alert('Reservation request', error?.message || 'Try again.');
    } finally { setBusy(false); }
  }

  function begin() {
    if (!facility || !start || !end) return;
    if (Date.parse(end)<=Date.parse(start) || Date.parse(start)<=Date.now()) {
      Alert.alert('Check the reservation time', 'Choose a future start and an end after the start.');
      return;
    }
    return run('hoa_start_facility_reservation', {
      p_facility: facility, p_property: membership.property_id, p_start: start, p_end: end,
      p_purpose: purpose.trim(), p_expected_fee: fee,
    }, id => {
      setStart(''); setEnd(''); setPurpose('');
      if (fee>0) setCheckout(id);
      else {
        onHistory?.();
        Alert.alert('Reservation submitted', 'The HOA will review your request.');
      }
    });
  }

  function submitFee(booking, method, reference, paidOn) {
    return run('hoa_submit_facility_fee', {
      p_booking: booking.id, p_method: method, p_reference: reference, p_paid_on: paidOn,
    }, () => {
      setCheckout(null);
      onHistory?.();
      Alert.alert('Reservation submitted', 'The HOA will review your request and payment reference.');
    });
  }

  function cancel(booking) {
    const held = booking.status === 'awaiting_payment';
    Alert.alert(held ? 'Release this date?' : 'Cancel reservation?',
      held ? 'If you have already paid, contact the HOA office before releasing this date.'
        : booking.payment_reference ? 'The HOA will keep your payment reference. Contact the office about any refund.'
          : 'The HOA will see this change in your reservation history.',
      [{text:'Keep reservation',style:'cancel'}, {text:held?'Release date':'Cancel reservation',style:'destructive',onPress:()=>run(
        'hoa_cancel_facility_booking',{p_booking:booking.id},()=>setCheckout(null)
      )}]);
  }

  if (heldBooking) return <ReservationCheckout booking={heldBooking} key={heldBooking.id}
    facility={facilities.find(item=>item.id===heldBooking.facility_id)} subdivisionId={membership.subdivision_id}
    onSubmit={submitFee} onCancel={cancel} busy={busy} onBack={()=>{
      setCheckout(null);onHistory?.();
    }}/>;

  const ready = Boolean(selected && start && end && purpose.trim().length >= 5);
  return <>
    {(section==='bookings'||section==='all') && <Card>
      <ResidentFormStack>
        <Text accessibilityRole="header" style={[typography.sectionTitle,{color:colors.text}]}>Book a facility</Text>
        {!selected ? <EmptyState title="No facilities available"/> : <>
          <ResidentSelect label="Facility" value={facility} disabled={busy}
            onChange={id=>{setFacilityId(id);setStart('');setEnd('');setAvailability(null);}}
            options={facilities.map(item=>({value:item.id,label:item.name}))}/>
          {selected.description?<Text style={[typography.body,{color:colors.textSecondary}]}>{selected.description}</Text>:null}
          <ResidentDateField label="Reservation starts" value={start} minDate={manilaDateKey()} withTime disabled={busy}
            onChange={value=>{setStart(value);setEnd('');}} onCalendarMonth={setCalendarMonth}
            isDateUnavailable={day=>!calendar?.days||day.slice(0,7)!==calendarMonth||calendar.days.has(day)}
            calendarMessage={calendar?.error ? 'Availability could not be loaded. Close the calendar and try again.'
              : calendar ? 'Grayed-out dates are unavailable.' : 'Checking available dates…'}/>
          {calendar?.error?<Button title="Retry availability" variant="secondary" onPress={()=>setRetry(value=>value+1)}/>:null}
          <ResidentDateField label="Reservation ends" value={end} onChange={setEnd} withTime
            minDate={start?manilaDateKey(start):undefined} maxDate={start?manilaDateKey(start):undefined} disabled={!start||busy}/>
          <FormField label="Reason for reservation" value={purpose} onChangeText={setPurpose} maxLength={400} editable={!busy}/>
          {start ? <FeeSummary rate={selected.booking_fee} percent={selected.reservation_fee_percent} fee={fee}/> : null}
          <Button title={fee>0?'Continue to payment':'Submit reservation request'} loading={busy} disabled={!ready} onPress={begin}/>
        </>}
      </ResidentFormStack>
    </Card>}
    {(section==='bookingsHistory'||section==='all') && <View style={{gap:spacing.md}}>
      {!bookings.length ? <EmptyState title="No reservations yet" icon="calendar-outline"/> : bookings.map(item=>{
        const withinHold = item.status==='awaiting_payment' && Date.parse(item.hold_expires_at)>Date.now();
        const label = item.status==='awaiting_payment' ? (withinHold?'Payment due':'Hold expired') : residentLabel(item.status);
        return <Card key={item.id} style={{gap:spacing.sm}}>
          <Text style={[typography.sectionTitle,{color:colors.text}]}>{facilities.find(f=>f.id===item.facility_id)?.name||'Facility'}</Text>
          <Badge label={label} tone={item.status==='approved'?'success':item.status==='pending'||withinHold?'pending':'neutral'}/>
          <Text style={[typography.body,{color:colors.text}]}>{formatResidentDate(item.starts_at,true)} – {formatResidentDate(item.ends_at,true)}</Text>
          <Text style={[typography.body,{color:colors.textSecondary}]}>{item.purpose}</Text>
          {item.reservation_fee!=null?<Text style={[typography.label,{color:colors.text}]}>Reservation fee {formatPeso(item.reservation_fee)}</Text>:null}
          {item.payment_reference?<Text style={[typography.caption,{color:colors.textSecondary}]}>
            {item.payment_verified_at?'Payment verified':'Payment submitted'} · {item.payment_method_name} · {item.payment_reference}
          </Text>:null}
          {item.review_note?<Text style={[typography.body,{color:colors.textSecondary}]}>{item.review_note}</Text>:null}
          {withinHold?<Button title="Enter payment details" onPress={()=>setCheckout(item.id)}/>:null}
          {['pending','approved'].includes(item.status)&&Date.parse(item.starts_at)>Date.now()
            ?<Button title="Cancel reservation" variant="secondary" disabled={busy} onPress={()=>cancel(item)}/>:null}
        </Card>;
      })}
    </View>}
  </>;
}
