import { SPACE, TYPE } from './theme';
import React, { useState } from 'react';
import { View, Text, Pressable, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { C } from './theme';

/** Real user actions are performed in the app, not in this non-interactive preview. */
export const TUTORIALS = {
  personal: [
    ['Welcome to LifeLedger', 'wallet-outline', 'Your personal finances, household plans, and small businesses have one home.', 'Start in Home to see upcoming bills and your financial summary.', 'Home → Dashboard'],
    ['Record money', 'cash-outline', 'Create an account, then record income or expenses against it.', 'Open Money → Add account. Then add your first transaction.', 'Money → Accounts → Transactions'],
    ['Stay ahead of bills', 'receipt-outline', 'Set due dates and notification preferences. Mark bills paid only after payment.', 'Open Bills to create a recurring bill; use Settings for reminder timing.', 'Bills → Add bill'],
    ['Plan groceries and savings', 'cart-outline', 'Plan a grocery trip against a budget, and track progress towards goals.', 'Create your grocery list, then finish the trip to record its expense.', 'Grocery → Current trip'],
    ['Keep business separate', 'briefcase-outline', 'The Business tab adapts to selling, food, rental, service or freelance work.', 'Choose your business type before recording sales or expenses.', 'Business → Add business'],
    ['Control your account', 'shield-checkmark-outline', 'Review privacy, notifications and display mode from Settings.', 'Visit Settings → Account security for your password and recovery options.', 'More → Settings'],
  ],
  resident: [
    ['Welcome to your HOA portal', 'home-outline', 'Your HOA services are available here, separate from your personal financial data.', 'Only approved residents can access protected services.', 'Resident portal'],
    ['Verify your home address', 'location-outline', 'Apply with your subdivision, phase, block and lot. Supply documents when requested.', 'HOA staff will review your residency. You cannot approve your own application.', 'Resident profile → Verification'],
    ['Read HOA announcements', 'megaphone-outline', 'See updates from your HOA, including maintenance interruptions and phase-specific notices.', 'Check your resident home page and notifications regularly.', 'Home → Announcements'],
    ['Request documents', 'document-text-outline', 'Choose from documents created by your HOA, review requirements and submit a request.', 'Track its status and download the completed PDF once staff release it.', 'Documents → New request'],
    ['Track HOA payments', 'card-outline', 'View maintenance, garbage collection and other charges, with due dates and history.', 'A payment claim is not paid until authorized staff verify the payment.', 'Payments → Charges'],
    ['Invite a visitor', 'qr-code-outline', 'Issue a time-limited, single-entry visitor QR code and send it to your visitor.', 'Guards validate QR codes at the gate. Never share your personal account password.', 'Visitors → Create pass'],
    ['Garbage collection alerts', 'trash-outline', 'Your HOA schedules collection by phase. Truck check-in and phase start are different events.', 'Prepare waste according to the phase schedule shown in your portal.', 'Collections → Your phase'],
  ],
  guard: [
    ['Welcome to security', 'shield-checkmark-outline', 'The security portal is only for guards invited by an HOA administrator.', 'Sign in using your assigned account and claim the invitation code.', 'Security → Staff activation'],
    ['Confirm your assigned HOA', 'business-outline', 'Before scanning, ensure that the correct subdivision is selected.', 'All validation happens on the server and is limited to your assigned HOA.', 'Security → Subdivision'],
    ['Scan visitor passes', 'scan-outline', 'Scan the visitor QR, verify the visitor details on screen and confirm entry.', 'Passes are time-limited and single-use. Never admit solely because a QR image exists.', 'Visitor → Scan QR'],
    ['Record visitor exits', 'exit-outline', 'Use the active visitor log to record exit when guests leave.', 'Entry and exit timestamps support an accurate security register.', 'Visitors → Currently inside'],
    ['Verify truck credentials', 'car-outline', 'Scan the permanent garbage-truck QR and check the actual registered vehicle.', 'The QR remains valid until revoked or replaced by the HOA admin; log truck exit too.', 'Trucks → Scan QR'],
    ['Follow the collection schedule', 'calendar-outline', 'Truck arrival at the gate is different from the collection phase start.', 'Only send or confirm notifications according to the authorized collection workflow.', 'Collection → Scheduled phase'],
    ['Protect resident data', 'lock-closed-outline', 'Keep gate records confidential and sign out before handing over the device.', 'Never share guard credentials or photograph resident identity documents.', 'Security → Sign out'],
  ],
};

export function GuidedTour({ mode='personal', onDone }) {
  const pages=TUTORIALS[mode]||TUTORIALS.personal;
  const [index,setIndex]=useState(0);
  const [finishing,setFinishing]=useState(false);
  const [error,setError]=useState('');
  const [title,icon,body,instruction,path]=pages[index];
  const complete=async () => {
    if (finishing) return;
    setFinishing(true);
    try { await onDone?.(); } catch (e) { setError(e?.message||'Could not save tutorial progress.'); }
    finally { setFinishing(false); }
  };
  return <SafeAreaView style={{ flex:1, backgroundColor:C.bg }} edges={['top','bottom','left','right']}>
    <View style={{ flexDirection:'row',justifyContent:'space-between',alignItems:'center',padding: SPACE.lg }}>
      <View>
        <Text style={{ color:C.primary,fontWeight:'800',fontSize: TYPE.xs }}>LIFELEDGER · {mode.toUpperCase()}</Text>
        <Text style={{ color:C.muted,fontSize: TYPE.xs,marginTop: SPACE.xs }}>Step {index+1} of {pages.length}</Text>
      </View>
      <Pressable accessibilityRole="button" onPress={complete} disabled={finishing} hitSlop={12}>
        <Text style={{ color:C.muted,fontWeight:'700' }}>Skip tutorial</Text>
      </Pressable>
    </View>
    <View style={{ flexDirection:'row', gap: SPACE.xs,paddingHorizontal: SPACE.lg }}>
      {pages.map((_,i)=><View key={i} accessibilityLabel={`Step ${i+1}`} style={{ flex:1,height:5,borderRadius:6,backgroundColor:i<=index?C.primary:C.line }}/>) }
    </View>
    <ScrollView contentContainerStyle={{ flexGrow:1,justifyContent:'center',padding: SPACE.xl }}>
      <View style={{ backgroundColor:C.primaryDim,padding: SPACE.xl,borderRadius:25,alignItems:'center',marginBottom: SPACE['2xl'] }}>
        <Ionicons name={icon} size={68} color={C.primary}/>
      </View>
      <Text accessibilityRole="header" style={{ fontSize: TYPE.xl,fontWeight:'800',color:C.ink,marginBottom: SPACE.md }}>{title}</Text>
      <Text style={{ fontSize: TYPE.md,color:C.muted,lineHeight:25,marginBottom: SPACE.xl }}>{body}</Text>
      <View style={{ borderWidth:1,borderColor:C.line,backgroundColor:C.card,borderRadius:15,padding: SPACE.lg,gap: SPACE.sm }}>
        <View style={{ flexDirection:'row',gap: SPACE.sm,alignItems:'center' }}><Ionicons name="hand-left-outline" size={17} color={C.primary}/><Text style={{ fontWeight:'800',color:C.ink }}>What to do</Text></View>
        <Text style={{ color:C.ink,lineHeight:22 }}>{instruction}</Text>
        <View style={{ flexDirection:'row',alignItems:'center',marginTop: SPACE.xs,gap: SPACE.sm }}><Ionicons name="navigate-outline" size={16} color={C.primary}/><Text style={{ color:C.primary,fontSize: TYPE.xs,fontWeight:'700' }}>{path}</Text></View>
      </View>
    </ScrollView>
    {!!error && <Text accessibilityRole="alert" style={{ marginHorizontal: SPACE.xl,color:C.danger }}>{error}</Text>}
    <View style={{ flexDirection:'row',gap: SPACE.md,padding: SPACE.lg,paddingBottom: SPACE.xl }}>
      <Pressable accessibilityRole="button" accessibilityLabel="Previous step" disabled={index===0||finishing} onPress={()=>setIndex(i=>i-1)}
        style={{ flex:1,borderRadius:12,borderWidth:1,borderColor:C.line,padding: SPACE.lg,alignItems:'center',opacity:index===0?0.3:1 }}><Text style={{ color:C.ink,fontWeight:'700' }}>Back</Text></Pressable>
      <Pressable accessibilityRole="button" disabled={finishing} onPress={()=>index===pages.length-1?complete():setIndex(i=>i+1)}
        style={{ flex:2,borderRadius:12,backgroundColor:C.primary,padding: SPACE.lg,alignItems:'center' }}>
        <Text style={{ color:mode==='personal'&&C.primary==='#2F6F4E'?'#fff':C.bg,fontWeight:'800' }}>{finishing?'Saving…':index===pages.length-1?'Finish tutorial':'Next step'}</Text>
      </Pressable>
    </View>
  </SafeAreaView>;
}
