import React, { useRef } from 'react';
import { Platform, Share, Text, View } from 'react-native';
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

export function ChargeEntry({charge,description,status,children}) {
  const {colors,typography}=useV2Theme();
  return <PaymentLine title={description} amount={charge.amount}
    detail={charge.due_date?'Due '+formatResidentDate(charge.due_date):'Due date not recorded'}>
    <Badge label={status} tone={status==='Paid'?'success':status==='Overdue'?'overdue':'pending'}/>
    {charge.status==='pending_verification'?<Text style={[typography.caption,{color:colors.textSecondary}]}>
      Payment under review
    </Text>:null}
    {children}
  </PaymentLine>;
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
    {!receipts.length?<EmptyState title="No verified payments yet" icon="receipt-outline"/>:receipts.map(receipt=>{
      const reference=receipt.receipt_number?'Receipt '+receipt.receipt_number:'Reference '+(receipt.reference_number||'not recorded');
      const date=formatResidentDate(receipt.issued_at);
      const method=receipt.payment_method||'Not recorded';
      return <PaymentLine key={receipt.id} title={receipt.description} amount={receipt.amount} detail={date}>
        <Text style={[typography.body,{color:colors.text}]}>Payment method: {method}</Text>
        <Text selectable style={[typography.caption,{color:colors.textSecondary}]}>{reference}</Text>
        <View style={{gap:spacing.md,marginTop:spacing.xs}}>
          {receipt.receipt_number && Platform.OS === 'android'
            ? <Button title="Download PDF" onPress={() => download(receipt.id)}/>
            : null}
          <Button title={receipt.receipt_number?'Share receipt reference':'Share payment reference'} variant="secondary"
            onPress={()=>Share.share({message:[receipt.description,date,formatPeso(receipt.amount),method,reference].join('\n')})}/>
        </View>
      </PaymentLine>;
    })}
    {hasMore?<Button title="Load older payments" variant="secondary" loading={loading} onPress={onLoadMore}/>:null}
  </View>;
}
