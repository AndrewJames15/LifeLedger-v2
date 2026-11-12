// LifeLedger Google login + responsive auth UI patch, 2026-11-09
import { SPACE, TYPE, RADII } from '../theme';
import React from 'react';
import { View, Text, ScrollView, Pressable } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { C } from '../theme';
import { AppearancePicker } from '../screens/AccountSecurityScreen';
import { useAuth } from '../auth';
import { SignOutControl } from '../components/SignOutControl';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export function HOASettings({mode,onTutorial,onSecurity}) {
  const user=useAuth(s=>s.user);
  const insets=useSafeAreaInsets();
  const row=(icon,title,sub,onPress)=><Pressable accessibilityRole="button" accessibilityLabel={title}
    onPress={onPress} style={({pressed})=>({flexDirection:'row',gap:SPACE.md,
    padding:SPACE.lg,minHeight:56,backgroundColor:C.card,borderWidth:1,borderColor:C.line,
    borderRadius:RADII.md,marginTop:SPACE.sm,alignItems:'center',opacity:pressed?0.78:1})}>
    <Ionicons name={icon} size={22} color={C.primary}/>
    <View style={{flex:1}}><Text style={{color:C.ink,fontSize: TYPE.sm,fontWeight:'700'}}>{title}</Text><Text style={{color:C.muted,fontSize: TYPE.xs,marginTop: SPACE.xs}}>{sub}</Text></View>
    <Ionicons name="chevron-forward" size={16} color={C.muted}/>
  </Pressable>;
  return <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{width:'100%',maxWidth:680,alignSelf:'center',padding: SPACE.lg,paddingBottom: SPACE['3xl']+insets.bottom+SPACE.xl}}>
    <Text accessibilityRole="header" style={{fontSize: TYPE.xl,fontWeight:'800',color:C.ink}}>Portal settings</Text>
    <Text style={{color:C.muted,marginTop: SPACE.sm,marginBottom: SPACE.lg}}>{mode==='guard'?'Security personnel':'Resident'} · {user?.email||'Signed in'}</Text>
    <View style={{padding: SPACE.lg,backgroundColor:C.card,borderWidth:1,borderColor:C.line,borderRadius:RADII.lg}}><AppearancePicker/></View>
    {row('shield-checkmark-outline','Account security','Update your password or recover account access',onSecurity)}
    {row('school-outline','Replay guided tutorial',`Learn ${mode==='guard'?'gate verification and security workflows':'resident services and document requests'} step by step`,onTutorial)}
    <View style={{borderWidth:1,borderColor:C.line,borderRadius:RADII.lg,padding: SPACE.lg,marginTop: SPACE.xl}}>
      <Text style={{fontWeight:'700',color:C.ink,marginBottom: SPACE.sm}}>Privacy and access</Text>
      <Text style={{lineHeight:20,color:C.muted,fontSize: TYPE.xs}}>HOA permissions are granted by administrator-approved memberships, not by choosing a portal. Keep your QR credentials and passwords private, and sign out of shared devices.</Text>
    </View>
    <SignOutControl />
  </ScrollView>;
}
