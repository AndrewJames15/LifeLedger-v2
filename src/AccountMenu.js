/**
 * LifeLedger account menu. Profile/Settings action taps are logged for device QA.
 * Logout confirmation is INSIDE this modal, so Android never has to display an
 * Alert over a closing account menu (a possible source of missed confirmations).
 */
import React, { useState } from 'react';
import { Modal, ScrollView, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from './auth';
import { useAppearance } from './appearance';
import { C, RADII, SPACE, TYPE } from './theme';
import { ReliablePressable, ReliableActionButton } from './components/ReliableActionButton';

const choices = [
  ['system','phone-portrait-outline','System'],
  ['light','sunny-outline','Light'],
  ['dark','moon-outline','Dark'],
];

export function AccountMenu({ onProfile, onSettings, onSecurity, onTutorial, onSwitch, onSignOut, darkTrigger = false, hideAppearance = false }) {
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [error, setError] = useState('');
  const user = useAuth(s => s.user);
  const { choice, select } = useAppearance();
  const { width } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const close = () => {
    if (signingOut) return;
    setConfirming(false);
    setError('');
    setOpen(false);
  };
  const choose = (title, callback) => {
    console.info('[LifeLedger][Tap] AccountMenu.' + title);
    if (title === 'Sign out') {
      setError('');
      setConfirming(true);
      return;
    }
    setOpen(false);
    callback?.();
  };
  const doLogout = async () => {
    if (signingOut || !onSignOut) return;
    setSigningOut(true);
    setError('');
    console.info('[LifeLedger][Tap] AccountMenu.SignOutConfirmed');
    try {
      await onSignOut();
      setOpen(false);
      setConfirming(false);
    } catch (e) {
      setError(e?.message || 'Could not securely sign out. Try again.');
    } finally {
      setSigningOut(false);
    }
  };
  const item = (icon, title, callback, destructive = false) => !callback ? null : (
    <ReliablePressable key={title} accessibilityLabel={title}
      onPress={() => choose(title, callback)}
      onError={e => setError(e?.message || 'Could not open that screen.')}
      style={{ flexDirection:'row',alignItems:'center',gap:SPACE.md,
        paddingVertical:SPACE.md,paddingHorizontal:SPACE.md,minHeight:48 }}>
      <Ionicons name={icon} size={20} color={destructive?C.danger:C.primary}/>
      <Text style={{fontSize:TYPE.sm,color:destructive?C.danger:C.ink,fontWeight:'600',flexShrink:1}}>{title}</Text>
    </ReliablePressable>
  );
  return <>
    <ReliablePressable accessibilityLabel="Open account menu"
      accessibilityState={{expanded:open}} onPress={() => {
        console.info('[LifeLedger][Tap] AccountMenu.open');
        setConfirming(false); setError(''); setOpen(true);
      }} hitSlop={8}
      style={{width:48,height:48,alignItems:'center',justifyContent:'center',borderRadius:RADII.xl,
        backgroundColor:darkTrigger?'rgba(255,255,255,.16)':C.primaryDim}}>
      <Ionicons name="person-outline" size={21} color={darkTrigger?C.onButton:C.primary}/>
    </ReliablePressable>
    <Modal visible={open} transparent animationType="fade" onRequestClose={close}>
      <View style={{flex:1,alignItems:'flex-end',paddingTop:insets.top+SPACE.sm,
        paddingBottom:insets.bottom+SPACE.sm,paddingRight:SPACE.md}}>
        <ReliablePressable accessibilityLabel="Close account menu" onPress={close}
          style={{position:'absolute',top:0,bottom:0,left:0,right:0,
            backgroundColor:'rgba(4,22,12,.40)'}}/>
        <View accessibilityViewIsModal style={{width:Math.min(322,width-24),maxHeight:'100%',
          backgroundColor:C.card,borderColor:C.line,borderWidth:1,borderRadius:RADII.lg,
          overflow:'hidden',elevation:9,shadowColor:'#08261A',shadowOpacity:.2,
          shadowRadius:15,shadowOffset:{width:0,height:6}}}>
          {confirming ? <View style={{padding:SPACE.lg,gap:SPACE.md}}>
            <Text accessibilityRole="header" style={{color:C.ink,fontWeight:'800',fontSize:TYPE.md}}>
              Sign out of LifeLedger?
            </Text>
            <Text style={{color:C.muted,fontSize:TYPE.sm,lineHeight:20}}>
              End this session on this device? You can sign in again later.
            </Text>
            {!!error ? <Text accessibilityRole="alert" style={{color:C.danger,fontSize:TYPE.xs}}>{error}</Text> : null}
            <ReliableActionButton label="Cancel" variant="secondary" onPress={() => setConfirming(false)} disabled={signingOut}/>
            <ReliableActionButton label={signingOut?'Signing out…':'Sign out'} variant="danger" loading={signingOut}
              onPress={doLogout} onError={e => setError(e?.message || 'Could not sign out')}/>
          </View> : <ScrollView keyboardShouldPersistTaps="handled">
            <View style={{paddingHorizontal:SPACE.lg,paddingVertical:SPACE.md,
              borderBottomWidth:1,borderBottomColor:C.line}}>
              <Text style={{color:C.ink,fontWeight:'800',fontSize:TYPE.sm}}>My account</Text>
              <Text selectable numberOfLines={2} style={{fontSize:TYPE.xs,color:C.muted,marginTop:SPACE.xs}}>{user?.email || 'Signed in'}</Text>
            </View>
            {item('person-circle-outline','Profile',onProfile)}
            {item('settings-outline','Settings',onSettings)}
            {item('shield-checkmark-outline','Account security',onSecurity)}
            {!hideAppearance ? <View style={{marginHorizontal:SPACE.md,marginTop:SPACE.xs,paddingTop:SPACE.md,
              borderTopWidth:1,borderColor:C.line}}>
              <Text style={{color:C.muted,fontSize:TYPE.xs,fontWeight:'700',marginHorizontal:SPACE.xs,marginBottom:SPACE.sm}}>DISPLAY MODE</Text>
              <View style={{flexDirection:'row',gap:SPACE.xs}}>
                {choices.map(([value,icon,label]) => {
                  const active=choice===value;
                  return <ReliablePressable key={value} accessibilityLabel={`${label} display mode`}
                    accessibilityState={{selected:active}}
                    onPress={() => select(value)} onError={e=>setError(e?.message||'Could not change display mode')}
                    style={{flex:1,alignItems:'center',gap:SPACE.xs,paddingVertical:SPACE.sm,
                      borderRadius:RADII.md,borderWidth:1,borderColor:active?C.primary:C.line,
                      backgroundColor:active?C.primaryDim:C.card}}>
                    <Ionicons name={icon} size={16} color={active?C.primary:C.muted}/>
                    <Text style={{fontSize:TYPE.xs,color:active?C.primary:C.ink,fontWeight:active?'800':'500'}}>{label}</Text>
                  </ReliablePressable>;
                })}
              </View>
            </View> : null}
            <View style={{marginTop:SPACE.sm,borderTopWidth:1,borderTopColor:C.line}}/>
            {item('school-outline','Guided tutorial',onTutorial)}
            {item('swap-horizontal-outline','Switch portal',onSwitch)}
            {item('log-out-outline','Sign out',onSignOut,true)}
            {!!error ? <Text accessibilityRole="alert" style={{color:C.danger,fontSize:TYPE.xs,padding:SPACE.md}}>{error}</Text> : null}
            <ReliablePressable onPress={close} accessibilityLabel="Close menu"
              style={{alignItems:'center',paddingVertical:SPACE.md,borderTopWidth:1,borderTopColor:C.line}}>
              <Text style={{fontSize:TYPE.xs,color:C.muted,fontWeight:'600'}}>Close menu</Text>
            </ReliablePressable>
          </ScrollView>}
        </View>
      </View>
    </Modal>
  </>;
}
