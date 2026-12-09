import { translate } from '../../language';
import React, { useEffect, useRef, useState } from 'react';
import { Alert, Image, Share, Text, View } from 'react-native';
import { supabase } from '../../lib/supabase';
import { formatResidentDate, manilaDateKey, reservationDays } from '../../hoa/residentDates';
import { facilityQuote, facilityRateUnit, formatPeso } from '../../hoa/residentPayments';
import { useV2Theme } from '../design/ThemeProvider';
import { Badge, Card, EmptyState } from '../components/Primitives';
import { Button } from '../components/Button';
import { FormField } from '../components/Forms';
import { useScreenRefresh } from '../components/Screen';
import { ResidentDateField, ResidentFormStack, ResidentSelect, residentLabel } from '../components/ResidentFormControls';
import { facilityCheckoutAction, openPayMongoCheckout } from './ResidentPayments';

export const FACILITY_FIELDS = 'id,name,description,booking_fee,reservation_fee_percent,rate_type,active';
export const BOOKING_FIELDS = 'id,facility_id,starts_at,ends_at,status,purpose,review_note,reservation_reference,rental_days,reservation_fee,daily_rental_rate,rate_type,rental_total,reservation_fee_percent,hold_expires_at,payment_method_name,payment_reference,payment_date,payment_verified_at';
const PAYMONGO_TEST = 'paymongo-test';
const PAYMENT_LOCK_STATES = ['creating', 'open', 'review', 'paid'];

function reservationWindow(booking) {
  return formatResidentDate(booking.starts_at, true)+' – '+formatResidentDate(booking.ends_at, true);
}

function FeeSummary({ rate, rateType, days, elapsed, total, percent, fee }) {
  const { colors, typography, spacing, radii } = useV2Theme();
  const units = rateType === 'hourly' ? elapsed / 3600000 : rateType === 'event' ? 1 : days;
  const unit = facilityRateUnit(rateType);
  const quantity = new Intl.NumberFormat('en-PH', { maximumFractionDigits: 2 }).format(units);
  return <View style={{ backgroundColor: colors.surfaceAlt, padding: spacing.md, borderRadius: radii.md, gap: spacing.xs }}>
    <Text style={[typography.caption, { color: colors.text }]}>
      {formatPeso(rate)} per {unit} × {quantity} {unit}{units === 1 ? '' : 's'}
    </Text>
    <Text style={[typography.body, { color: colors.text }]}>{translate("Rental total")} {formatPeso(total ?? rate * days)}</Text>
    <Text style={[typography.label, { color: colors.text }]}>Reservation fee ({Number(percent)}%)</Text>
    <Text style={[typography.sectionTitle, { color: colors.text }]}>{formatPeso(fee)}</Text>
  </View>;
}

function ReservationCheckout({ booking, facility, subdivisionId, onSubmit, onCancel, onBack, onVerified, busy }) {
  const { colors, typography, sizing } = useV2Theme();
  const [methods, setMethods] = useState([]);
  const [chosen, setChosen] = useState('');
  const [reference, setReference] = useState('');
  const [paidOn, setPaidOn] = useState('');
  const [qr, setQr] = useState(null);
  const [errorText, setErrorText] = useState('');
  const [payMongo, setPayMongo] = useState(null);
  const [loadingOptions, setLoadingOptions] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [now, setNow] = useState(Date.now);
  const gatewayBusy = useRef(false);
  const method = methods.find(item => item.id === chosen);
  const expired = Date.parse(booking.hold_expires_at) <= now;
  const locked = PAYMENT_LOCK_STATES.includes(payMongo?.state);
  const gatewaySelected = chosen === PAYMONGO_TEST;
  const waiting = busy || processing || loadingOptions;

  async function loadOptions() {
    const [{ data, error }, gateway] = await Promise.all([
      supabase.from('hoa_online_payment_methods')
        .select('id,name,provider,account_name,account_number,instructions,qr_path,min_amount,max_amount')
        .eq('subdivision_id', subdivisionId).eq('active', true).is('archived_at', null).order('sort_order'),
      facilityCheckoutAction('options', booking.id).catch(() => null),
    ]);
    const options = (data || []).filter(item =>
      (item.min_amount == null || Number(booking.reservation_fee) >= Number(item.min_amount))
      && (item.max_amount == null || Number(booking.reservation_fee) <= Number(item.max_amount)));
    const gatewayEnabled = gateway?.enabled === true;
    setMethods(options);
    setPayMongo(gatewayEnabled ? gateway : null);
    setChosen(old => {
      if (gatewayEnabled && (old === PAYMONGO_TEST || PAYMENT_LOCK_STATES.includes(gateway.state))) return PAYMONGO_TEST;
      if (options.some(item => item.id === old)) return old;
      return options[0]?.id || (gatewayEnabled ? PAYMONGO_TEST : '');
    });
    setErrorText(error?.message || '');
    setLoadingOptions(false);
    return gateway;
  }

  const refresh = () => loadOptions().catch(error => {
    setErrorText(error?.message || 'Payment options could not be loaded.');
    setLoadingOptions(false);
  });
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

  async function runPayMongo(action) {
    if (gatewayBusy.current) return;
    gatewayBusy.current = true;
    setProcessing(true);
    setErrorText('');
    try {
      const result = await facilityCheckoutAction(action, booking.id);
      if (result?.url) await openPayMongoCheckout(result.url);
      if (result?.state === 'paid') {
        await onVerified();
        return;
      }
      const updated = await loadOptions();
      if (updated?.state === 'paid') await onVerified();
      else if (result?.state === 'open' && action === 'check') {
        setErrorText('PayMongo has not confirmed the test payment yet. Check again after completing checkout.');
      }
    } catch (error) {
      setErrorText(error?.message || 'PayMongo could not update this test payment.');
    } finally {
      gatewayBusy.current = false;
      setProcessing(false);
    }
  }

  const paymentOptions = methods.map(item => ({ value: item.id, label: item.name }));
  if (payMongo?.enabled) paymentOptions.push({ value: PAYMONGO_TEST, label: 'PayMongo (test)' });

  return <Card>
    <ResidentFormStack>
      <Text accessibilityRole="header" style={[typography.sectionTitle, { color: colors.text }]}>{translate("Reservation payment")}</Text>
      <Text style={[typography.body, { color: colors.text }]}>{facility?.name || translate("Facility")} · {reservationWindow(booking)}</Text>
      <Text selectable style={[typography.label, { color: colors.text }]}>{translate("Reservation reference")} {booking.reservation_reference}</Text>
      <FeeSummary rate={booking.daily_rental_rate} rateType={booking.rate_type} days={booking.rental_days}
        elapsed={Date.parse(booking.ends_at) - Date.parse(booking.starts_at)} total={booking.rental_total}
        percent={booking.reservation_fee_percent} fee={booking.reservation_fee}/>
      {expired ? <Text accessibilityRole="alert" style={[typography.body, { color: colors.status.danger.text }]}>
        This reservation hold expired. If you already paid, contact the HOA office with your reference.
      </Text> :
        <Text style={[typography.body, { color: colors.textSecondary }]}>
          {translate("Held until")} {formatResidentDate(booking.hold_expires_at, true)}. Choose how to pay the reservation fee.
        </Text>}
      {loadingOptions ? <Text accessibilityLiveRegion="polite" style={[typography.body, { color: colors.textSecondary }]}>
        {translate("Checking payment options…")}
      </Text> : null}
      {!expired && !locked && !loadingOptions ? (
        paymentOptions.length ? <ResidentSelect label={translate("Payment method")} value={chosen} onChange={setChosen}
          disabled={waiting} options={paymentOptions}/> :
          <Text style={[typography.body, { color: colors.textSecondary }]}>
            Contact the HOA office for a payment method that accepts this fee.
          </Text>
      ) : null}
      {(gatewaySelected || locked) && payMongo?.enabled ? <>
        <Text style={[typography.body, { color: colors.textSecondary }]}>
          {payMongo.state === 'review' ? 'Contact the HOA office with your reservation reference to review this test payment.'
            : payMongo.state === 'paid' ? 'PayMongo verified the test reservation fee.'
            : 'Use a PayMongo test card before the hold expires. The HOA reviews the reservation after payment is verified.'}
        </Text>
        {!expired && ['open', 'unavailable', 'closed'].includes(payMongo.state) ?
          <Button title={payMongo.state === 'open' ? translate("Resume PayMongo checkout") : translate("Open PayMongo test checkout")}
            loading={processing} disabled={waiting} onPress={()=>runPayMongo('start')}/> : null}
        {['creating', 'open', 'paid'].includes(payMongo.state) ?
          <Button title={translate("Check payment status")} variant="secondary" disabled={waiting} onPress={()=>runPayMongo('check')}/> : null}
        {['creating', 'open'].includes(payMongo.state) ?
          <Button title={translate("Close PayMongo checkout")} variant="secondary" disabled={waiting} onPress={()=>runPayMongo('cancel')}/> : null}
      </> : null}
      {!expired && !locked && !gatewaySelected && method && !loadingOptions ? <>
          <Text selectable style={[typography.body, { color: colors.text }]}>
            {[method.provider, method.account_name, method.account_number].filter(Boolean).join(' · ')}
          </Text>
          {qr ? <Image accessibilityLabel={translate("Official HOA payment QR")} source={{uri:qr}} resizeMode="contain"
            style={{width:'100%',height:sizing.qrImageHeight,backgroundColor:'#FFFFFF'}}/> : null}
          {method.instructions ? <Text style={[typography.body, { color: colors.textSecondary }]}>{method.instructions}</Text> : null}
        <FormField label={translate("Payment reference")} helper="Use the reference from your payment confirmation."
          value={reference} onChangeText={setReference} maxLength={120} editable={!waiting}/>
        <ResidentDateField label={translate("Payment date")} value={paidOn} onChange={setPaidOn} maxDate={manilaDateKey()} disabled={waiting}/>
        <Button title={translate("Submit reservation and payment")} loading={busy}
          disabled={waiting||reference.trim().length<5||!paidOn}
          onPress={()=>onSubmit(booking,chosen,reference.trim(),paidOn)}/>
      </> : null}
      {errorText ? <Text accessibilityRole="alert" style={[typography.body, { color: colors.status.danger.text }]}>{errorText}</Text> : null}
      <Button title={translate("Release reserved dates")} variant="secondary" disabled={waiting || locked}
        onPress={()=>onCancel(booking)}/>
      <Button title={translate("Back to reservations")} variant="secondary" disabled={busy || processing} onPress={onBack}/>
    </ResidentFormStack>
  </Card>;
}

export function FacilityReservations({ section, membership, facilities, bookings, onRefresh, onHistory, initialFacilityId }) {
  const { colors, typography, spacing } = useV2Theme();
  const [facilityId, setFacilityId] = useState(initialFacilityId || '');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [purpose, setPurpose] = useState('');
  const [calendarMonth, setCalendarMonth] = useState('');
  const [availability, setAvailability] = useState(null);
  const [range, setRange] = useState(null);
  const [retry, setRetry] = useState(0);
  const [busy, setBusy] = useState(false);
  const [checkout, setCheckout] = useState(null);
  const options = facilities.filter(item => item.active !== false);
  const selected = facilityId ? options.find(item => item.id === facilityId) : options[0];
  const facility = selected?.id;
  const startDay = start ? manilaDateKey(start) : '';
  const days = reservationDays(start,end);
  const elapsed = Date.parse(end) - Date.parse(start);
  const quote = selected && days
    ? facilityQuote(selected.booking_fee, selected.reservation_fee_percent, selected.rate_type, days, elapsed)
    : null;
  const fee = quote?.fee ?? null;
  const requestKey = facility && calendarMonth ? facility + '/' + calendarMonth : null;
  const calendar = availability?.key === requestKey && requestKey ? availability : null;
  const rangeKey = facility && startDay ? facility + '/' + startDay : null;
  const endAvailability = range?.key===rangeKey && rangeKey ? range : null;
  const blockedFrom = endAvailability?.blockedFrom;
  const startAvailable = Boolean(endAvailability && !endAvailability.error && (!blockedFrom||blockedFrom>startDay));
  const endAvailable = startAvailable && days>0 && (!blockedFrom||manilaDateKey(Date.parse(end)-1)<blockedFrom);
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
  useEffect(() => {
    if (!rangeKey) return undefined;
    let current = true;
    setRange(null);
    supabase.rpc('hoa_facility_next_unavailable_date',{p_facility:facility,p_start_date:startDay})
      .then(({data,error})=>{if(current)setRange({key:rangeKey,blockedFrom:data,error});},
        error=>{if(current)setRange({key:rangeKey,error});});
    return ()=>{current=false;};
  }, [facility,rangeKey,startDay,retry]);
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
      Alert.alert(translate("Reservation request"), error?.message || translate("Try again."));
    } finally { setBusy(false); }
  }

  function begin() {
    if (!facility || !endAvailable) return;
    if (Date.parse(end)<=Date.parse(start) || Date.parse(start)<=Date.now()) {
      Alert.alert(translate("Check the reservation time"), 'Choose a future start and an end after the start.');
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
        Alert.alert(translate("Reservation submitted"), 'The HOA will review your request.');
      }
    });
  }

  function submitFee(booking, method, reference, paidOn) {
    return run('hoa_submit_facility_fee', {
      p_booking: booking.id, p_method: method, p_reference: reference, p_paid_on: paidOn,
    }, () => {
      setCheckout(null);
      onHistory?.();
      Alert.alert(translate("Reservation submitted"), 'The HOA will review your request and payment reference.');
    });
  }

  function cancel(booking) {
    const held = booking.status === 'awaiting_payment';
    const explanation = held ? 'If you have already paid, contact the HOA office before releasing the reservation.'
      : booking.payment_reference ? 'Contact the HOA office about any refund using your payment reference.'
        : 'The cancelled reservation will appear in your history.';
    Alert.alert(held ? translate("Release reserved dates?") : translate("Cancel reservation?"),
      explanation + ' Your household can book this facility again in 30 minutes.',
      [{text:'Keep reservation',style:'cancel'}, {text:held?'Release dates':translate("Cancel reservation"),style:'destructive',onPress:()=>run(
        'hoa_cancel_facility_booking',{p_booking:booking.id},()=>setCheckout(null)
      )}]);
  }

  if (heldBooking) return <ReservationCheckout booking={heldBooking} key={heldBooking.id}
    facility={facilities.find(item=>item.id===heldBooking.facility_id)} subdivisionId={membership.subdivision_id}
    onSubmit={submitFee} onCancel={cancel} busy={busy} onVerified={async()=>{
      await onRefresh();
      setCheckout(null);
      onHistory?.();
      Alert.alert(translate("Test reservation fee verified"), 'The HOA will review your reservation request.');
    }} onBack={()=>{
      setCheckout(null);onHistory?.();
    }}/>;

  const ready = Boolean(selected && endAvailable && purpose.trim().length >= 5);
  return <>
    {(section==='bookings'||section==='all') && <Card>
      <ResidentFormStack>
        <Text accessibilityRole="header" style={[typography.sectionTitle,{color:colors.text}]}>{translate("Book a facility")}</Text>
        {options.length ? <ResidentSelect label={translate("Facility")} value={facility} disabled={busy}
          onChange={id=>{setFacilityId(id);setStart('');setEnd('');setAvailability(null);}}
          options={options.map(item=>({value:item.id,label:item.name}))}/> : null}
        {!selected ? <EmptyState title={options.length ? 'This facility is no longer available' : translate("No facilities available")}
          description={options.length ? 'Choose another facility to continue.' : undefined}/> : <>
          {selected.description?<Text style={[typography.body,{color:colors.textSecondary}]}>{selected.description}</Text>:null}
          <ResidentDateField label={translate("Reservation starts")} value={start} minDate={manilaDateKey()} withTime disabled={busy}
            onChange={value=>{setStart(value);setEnd('');}} onCalendarMonth={setCalendarMonth}
            isDateUnavailable={day=>!calendar?.days||day.slice(0,7)!==calendarMonth||calendar.days.has(day)}
            calendarMessage={calendar?.error ? 'Availability could not be loaded. Close the calendar and try again.'
              : calendar ? 'Grayed-out dates are unavailable.' : 'Checking available dates…'}/>
          {calendar?.error||endAvailability?.error?<Button title={translate("Retry availability")} variant="secondary" onPress={()=>setRetry(value=>value+1)}/>:null}
          {start && !endAvailability?<Text style={[typography.caption,{color:colors.textSecondary}]}>Checking consecutive available dates…</Text>:null}
          {startDay && blockedFrom && blockedFrom<=startDay?
            <Text accessibilityRole="alert" style={[typography.body,{color:colors.status.danger.text}]}>
              The start date is unavailable. Choose another date.
            </Text>:null}
          <ResidentDateField label={translate("Reservation ends")} value={end} onChange={setEnd} withTime
            minDate={startDay||undefined} disabled={!startAvailable||busy}
            isDateUnavailable={day=>Boolean(blockedFrom&&day>=blockedFrom)}
            calendarMessage={blockedFrom?'Select an end before the next unavailable date.':'Select the final date and time.'}/>
          {start && end && !endAvailable?<Text accessibilityRole="alert" style={[typography.body,{color:colors.status.danger.text}]}>
            {days?'Choose an end within the available date range.':'Choose an end time after the start.'}
          </Text>:null}
          <FormField label={translate("Reason for reservation")} value={purpose} onChangeText={setPurpose} maxLength={400} editable={!busy}/>
          <Text style={[typography.caption,{color:colors.textSecondary}]}>
            One payment hold per household for this facility. After cancellation, wait 30 minutes to book this facility again.
          </Text>
          {quote ? <FeeSummary rate={selected.booking_fee} rateType={selected.rate_type} days={days}
            elapsed={elapsed} total={quote.total} percent={selected.reservation_fee_percent} fee={fee}/>
            : <Text style={[typography.body,{color:colors.textSecondary}]}>
              {formatPeso(selected.booking_fee)} per {facilityRateUnit(selected.rate_type)} · {Number(selected.reservation_fee_percent)}% reservation fee
            </Text>}
          <Button title={Number(selected.booking_fee)*Number(selected.reservation_fee_percent)>0&&fee!==0
            ?translate("Continue to payment"):translate("Submit reservation request")} loading={busy} disabled={!ready} onPress={begin}/>
        </>}
      </ResidentFormStack>
    </Card>}
    {(section==='bookingsHistory'||section==='all') && <View style={{gap:spacing.md}}>
      {!bookings.length ? <EmptyState title={translate("No reservations yet")} icon="calendar-outline"/> : bookings.map(item=>{
        const withinHold = item.status==='awaiting_payment' && Date.parse(item.hold_expires_at)>Date.now();
        const label = item.status==='awaiting_payment' ? (withinHold?'Payment due':'Hold expired') : residentLabel(item.status);
        const facilityName = facilities.find(f=>f.id===item.facility_id)?.name||'Facility';
        return <Card key={item.id} style={{gap:spacing.sm}}>
          <Text style={[typography.sectionTitle,{color:colors.text}]}>{facilityName}</Text>
          <Badge label={label} tone={item.status==='approved'?'success':item.status==='pending'||withinHold?'pending':'neutral'}/>
          <Text style={[typography.body,{color:colors.text}]}>{reservationWindow(item)}</Text>
          <Text selectable style={[typography.label,{color:colors.text}]}>{translate("Reservation reference")} {item.reservation_reference}</Text>
          <Text style={[typography.body,{color:colors.textSecondary}]}>{item.purpose}</Text>
          {item.reservation_fee!=null?<Text style={[typography.label,{color:colors.text}]}>{translate("Reservation fee")} {formatPeso(item.reservation_fee)}</Text>:null}
          {item.payment_reference?<Text style={[typography.caption,{color:colors.textSecondary}]}>
            {item.payment_verified_at?translate("Payment verified"):translate("Payment submitted")} · {item.payment_method_name} · {item.payment_reference}
          </Text>:null}
          {item.review_note?<Text style={[typography.body,{color:colors.textSecondary}]}>{item.review_note}</Text>:null}
          {item.status==='awaiting_payment'?<Button title={withinHold?translate("Continue to payment"):translate("Check reservation payment")}
            onPress={()=>setCheckout(item.id)}/>:null}
          {item.status==='approved'?<Button title={translate("Share reservation reference")} variant="secondary"
            onPress={()=>Share.share({message:[facilityName,reservationWindow(item),'Reservation reference '+item.reservation_reference].join('\n')})}/>:null}
          {['pending','approved'].includes(item.status)&&Date.parse(item.starts_at)>Date.now()
            ?<Button title={translate("Cancel reservation")} variant="secondary" disabled={busy} onPress={()=>cancel(item)}/>:null}
        </Card>;
      })}
    </View>}
  </>;
}
