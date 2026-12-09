import { translate } from '../../language';
import React, { useRef } from 'react';
import { Platform, Share, Text, View } from 'react-native';
import * as WebBrowser from 'expo-web-browser';
import { supabase } from '../../lib/supabase';
import { formatResidentDate } from '../../hoa/residentDates';
import { formatPeso } from '../../hoa/residentPayments';
import { useV2Theme } from '../design/ThemeProvider';
import { Badge, Card, EmptyState } from '../components/Primitives';
import { Button } from '../components/Button';
import { useToast } from '../components/Toast';
import { downloadResidentReceipt } from '../services/residentReceiptDownload';

function PaymentLine({title,amount,detail,children}) {
  const {colors,typography,spacing}=useV2Theme();
  return <Card style={{gap:spacing.sm}}>
    <View style={{flexDirection:'row',flexWrap:'wrap',alignItems:'baseline',columnGap:spacing.md,rowGap:spacing.xs}}>
      <Text style={[typography.sectionTitle,{color:colors.text,flexBasis:144,flexGrow:1}]}>{title}</Text>
      <Text style={[typography.label,{color:colors.brand,flexShrink:1}]}>{formatPeso(amount)}</Text>
    </View>
    <Text style={[typography.body,{color:colors.textSecondary}]}>{detail}</Text>
    {children}
  </Card>;
}

export function ChargeEntry({charge,description,status,pendingLabel='Payment under review',children}) {
  const {colors,typography}=useV2Theme();
  return <PaymentLine title={description} amount={charge.amount}
    detail={charge.due_date?'Due '+formatResidentDate(charge.due_date):'Due date not recorded'}>
    <Badge label={status} tone={status==='Paid'?'success':status==='Overdue'?'overdue':'pending'}/>
    {charge.status==='pending_verification'?<Text style={[typography.caption,{color:colors.textSecondary}]}>
      {pendingLabel}
    </Text>:null}
    {children}
  </PaymentLine>;
}

async function checkoutAction(action, target) {
  const {data,error}=await supabase.functions.invoke('hoa-paymongo-checkout',{
    body:{action,...target},
  });
  if (error) {
    const response = await error.context?.json?.().catch(() => null);
    throw new Error(response?.error || 'PayMongo is unavailable. Try checking the payment status again.');
  }
  return data;
}

export function facilityCheckoutAction(action, bookingId) {
  return checkoutAction(action, {booking_id:bookingId});
}

export async function openPayMongoCheckout(checkoutUrl) {
  const url=new URL(checkoutUrl);
  if (url.origin!=='https://checkout.paymongo.com' || url.username || url.password) {
    throw new Error('The PayMongo checkout address was invalid.');
  }
  await WebBrowser.openBrowserAsync(url.href);
}

export async function loadPayMongoOption() {
  try {
    const option = await checkoutAction('options');
    return option?.enabled ? option : null;
  } catch {
    // Manual payment remains available when staging checkout is unconfigured.
    return null;
  }
}

export async function loadServicePayMongoOptions(kind, ids) {
  if (!ids.length) return {};
  try {
    const response = await checkoutAction('options', {service_kind:kind, service_ids:ids});
    return response?.options || {};
  } catch {
    return null;
  }
}

export function PayMongoCheckout({ charge, service, state, onRefresh, disabled = false }) {
  const {colors,spacing,typography}=useV2Theme();
  const busy = useRef(false);
  const active = state==='open' || state==='creating';
  const eligible = service ? service.eligible : charge?.status==='unpaid' || state==='open';
  if (!eligible && !active && state!=='review') return null;
  const target = service ? {service_kind:service.kind, service_id:service.id} : {charge_id:charge.id};

  async function run(action) {
    if (busy.current) return;
    busy.current=true;
    try {
      const result=await checkoutAction(action,target);
      await onRefresh();
      if (result?.url) await openPayMongoCheckout(result.url);
    } finally {
      busy.current=false;
    }
  }

  return <View style={{gap:spacing.sm,paddingTop:spacing.sm}}>
    <Text style={[typography.label,{color:colors.text}]}>{translate("PayMongo test checkout")}</Text>
    <Text style={[typography.caption,{color:colors.textSecondary}]}>
      {state==='review'?'The HOA needs to review this test payment.':
        active?'PayMongo will confirm the test payment. Check its status when you return.':
        'Use a PayMongo test card to record a sample payment.'}
    </Text>
    {eligible && state!=='review' && state!=='creating' ?
      <Button title={state==='open'?translate("Resume PayMongo checkout"):translate("Pay with PayMongo (test)")}
        disabled={disabled} onPress={()=>run('start')}/> : null}
    {active ? <>
      <Button title={translate("Check payment status")} variant="secondary" disabled={disabled} onPress={()=>run('check')}/>
      <Button title={translate("Cancel test checkout")} variant="secondary" disabled={disabled} onPress={()=>run('cancel')}/>
    </> : null}
  </View>;
}

export function ServiceFeePayment({kind,id,option,onRefresh,disabled,children}) {
  const {colors,typography}=useV2Theme();
  const state = option?.state;
  return <>
    {option && state!=='paid'?<PayMongoCheckout
      service={{kind,id,eligible:option.eligible}} state={state} disabled={disabled} onRefresh={onRefresh}/>:null}
    {state==='paid'?<Text style={[typography.label,{color:colors.text}]}>{translate("PayMongo test payment verified")}</Text>:null}
    {!['creating','open','review','paid'].includes(state)?children:null}
  </>;
}

export function ReceiptHistory({receipts,hasMore,onLoadMore,loading}) {
  const {colors,typography,spacing}=useV2Theme();
  const toast = useToast();
  const saving = useRef(false);

  async function download(receiptId) {
    if (saving.current) return;
    saving.current = true;
    try {
      if (await downloadResidentReceipt(receiptId)) toast.show('Receipt PDF saved to your selected folder.', 'success');
    } finally {
      saving.current = false;
    }
  }

  return <View style={{gap:spacing.lg,marginBottom:spacing.lg}}>
    {!receipts.length?<EmptyState title={translate("No verified payments yet")} icon="receipt-outline"/>:receipts.map(receipt=>{
      const reference=receipt.receipt_number?'Receipt '+receipt.receipt_number:'Reference '+(receipt.reference_number||'not recorded');
      const date=formatResidentDate(receipt.issued_at);
      const method=receipt.payment_method||'Not recorded';
      return <PaymentLine key={receipt.id} title={receipt.description} amount={receipt.amount} detail={date}>
        <Text style={[typography.body,{color:colors.text}]}>{translate("Payment method:")} {method}</Text>
        <Text selectable style={[typography.caption,{color:colors.textSecondary}]}>{reference}</Text>
        <View style={{gap:spacing.md,marginTop:spacing.xs}}>
          {receipt.receipt_number && Platform.OS === 'android'
            ? <Button title={translate("Download PDF")} onPress={() => download(receipt.id)}/>
            : null}
          <Button title={receipt.receipt_number?translate("Share receipt reference"):translate("Share payment reference")} variant="secondary"
            onPress={()=>Share.share({message:[receipt.description,date,formatPeso(receipt.amount),method,reference].join('\n')})}/>
        </View>
      </PaymentLine>;
    })}
    {hasMore?<Button title={translate("Load older payments")} variant="secondary" loading={loading} onPress={onLoadMore}/>:null}
  </View>;
}
