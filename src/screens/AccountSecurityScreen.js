import { translate } from '../language';
import { SPACE, TYPE } from '../theme';
import React, { useState } from 'react';
import { View, Text, TextInput, Pressable, Alert, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Screen, Group, GroupRow } from '../ui';
import { C } from '../theme';
import { supabase } from '../lib/supabase';
import { redirectTo } from '../oauth';
import { useAuth } from '../auth';
import { SignOutControl } from '../components/SignOutControl';
import { useAppearance } from '../appearance';

export function AppearancePicker() {
  const { choice, select } = useAppearance();
  const [error,setError]=useState('');
  return <View style={{gap: SPACE.sm}}>
    <Text style={{color:C.muted,fontSize: TYPE.xs}}>{translate("Display mode")}</Text>
    <View style={{flexDirection:'row',gap: SPACE.sm}}>
      {[['light','Light'],['dark','Dark']].map(([mode,label])=><Pressable
        key={mode} accessibilityRole="button" accessibilityState={{selected:choice===mode}}
        onPress={()=>select(mode).catch(e=>setError(e.message))}
        style={{flex:1,alignItems:'center',borderWidth:1,borderColor:choice===mode?C.primary:C.line,
          backgroundColor:choice===mode?C.primaryDim:C.card,borderRadius:10,paddingVertical: SPACE.md}}>
        <Text style={{color:choice===mode?C.primary:C.ink,fontWeight:'700'}}>{label}</Text>
      </Pressable>)}
    </View>
    {!!error&&<Text accessibilityRole="alert" style={{color:C.danger}}>{error}</Text>}
    <Text style={{color:C.muted,fontSize: TYPE.xs,lineHeight:17}}>First launch follows your device. Your Light/Dark choice is saved here.</Text>
  </View>;
}

function SecretField({title,value,onChangeText,autoComplete}) {
  const [visible,setVisible]=useState(false);
  return <View style={{marginTop: SPACE.md}}>
    <Text style={{color:C.ink,fontWeight:'600',marginBottom: SPACE.xs}}>{title}</Text>
    <View style={{flexDirection:'row',alignItems:'center',backgroundColor:C.card,borderColor:C.line,borderWidth:1,borderRadius:11}}>
      <TextInput accessibilityLabel={title} autoCapitalize="none" autoCorrect={false} autoComplete={autoComplete}
        secureTextEntry={!visible} value={value} onChangeText={onChangeText}
        placeholder={translate("Enter password")} placeholderTextColor={C.muted}
        style={{flex:1,color:C.ink,padding: SPACE.md,fontSize: TYPE.sm}}/>
      <Pressable accessibilityRole="button" accessibilityLabel={visible?`Hide ${title}`:`Show ${title}`}
        onPress={()=>setVisible(v=>!v)} style={{padding: SPACE.md}}><Ionicons name={visible?'eye-off-outline':'eye-outline'} size={19} color={C.muted}/></Pressable>
    </View>
  </View>;
}

export function AccountSecurityScreen({ navigation } = {}) {
  const {user,signOut,sendPhoneChangeOtp,verifyPhoneChangeOtp,error:authError,clearError}=useAuth();
  const [phone,setPhone]=useState(user?.phone||'');
  const [phoneCode,setPhoneCode]=useState('');
  const [phoneSent,setPhoneSent]=useState(false);
  const [phoneBusy,setPhoneBusy]=useState(false);
  const [phoneNotice,setPhoneNotice]=useState('');
  const [phoneProblem,setPhoneProblem]=useState('');
  const [current,setCurrent]=useState('');
  const [password,setPassword]=useState('');
  const [confirmation,setConfirmation]=useState('');
  const [saving,setSaving]=useState(false);
  const [notice,setNotice]=useState('');
  const [problem,setProblem]=useState('');
  const changePassword=async()=>{
    setProblem('');setNotice('');
    if(!current) return setProblem('Enter your current password.');
    if(password.length<12) return setProblem('Use at least 12 characters for the new password.');
    if(password===current) return setProblem('Choose a new password different from the current one.');
    if(password!==confirmation) return setProblem('New passwords do not match.');
    setSaving(true);
    try {
      // IMPORTANT: enforce "Require current password" on Supabase Auth server settings.
      const {error}=await supabase.auth.updateUser({current_password:current,password});
      if(error) throw error;
      setCurrent('');setPassword('');setConfirmation('');setNotice('Password changed successfully.');
    } catch(e) { setProblem(e?.message||'Unable to change password.'); }
    finally { setSaving(false); }
  };
  const sendRecovery=async()=>{
    if(!user?.email) return;
    setSaving(true);setProblem('');setNotice('');
    try {
      const {error}=await supabase.auth.resetPasswordForEmail(user.email,{redirectTo});
      if(error)throw error;
      setNotice('If this email is eligible, a recovery link has been sent. Check your inbox.');
    }catch(e){setProblem(e?.message||'Unable to send recovery link.');}
    finally{setSaving(false);}
  };
  const sendPhone=async()=>{
    setPhoneBusy(true);setPhoneNotice('');setPhoneProblem('');clearError();
    try {
      const ok=await sendPhoneChangeOtp(phone);
      if(ok){setPhoneSent(true);setPhoneNotice('Verification code sent. Enter the six-digit code from SMS.');}
      else setPhoneProblem(useAuth.getState().error||'Unable to start phone verification.');
    } finally { setPhoneBusy(false); }
  };
  const verifyPhone=async()=>{
    setPhoneBusy(true);setPhoneNotice('');setPhoneProblem('');clearError();
    try {
      const ok=await verifyPhoneChangeOtp(phone,phoneCode);
      if(ok){setPhoneNotice('Phone number verified and attached to this account.');setPhoneCode('');}
      else setPhoneProblem(useAuth.getState().error||'Unable to verify this phone number.');
    } finally { setPhoneBusy(false); }
  };
  return <Screen maxWidth={540} title={translate("Account security")} subtitle={translate("Sign-in and recovery")} onBack={navigation?.goBack}>
    <View style={{backgroundColor:C.card,borderWidth:1,borderColor:C.line,borderRadius:13,padding: SPACE.lg,marginTop: SPACE.md,marginBottom: SPACE.lg}}>
      <Text style={{color:C.muted,fontSize: TYPE.xs}}>{translate("Signed in as")}</Text>
      <Text selectable style={{fontSize: TYPE.md,fontWeight:'700',color:C.ink,marginTop: SPACE.xs}}>{user?.email||translate("Unknown account")}</Text>
      <Text style={{color:user?.email_confirmed_at?C.primary:C.danger,fontSize: TYPE.xs,marginTop: SPACE.sm}}>{user?.email_confirmed_at?translate("Email verified"):'Email verification not confirmed'}</Text>
    </View>
    <Text style={{fontSize: TYPE.md,fontWeight:'800',color:C.ink}}>{translate("Phone verification")}</Text>
    <Text style={{color:C.muted,fontSize: TYPE.xs,lineHeight:18,marginTop: SPACE.xs}}>{translate("Add a verified phone number for SMS sign-in. Use international format such as +639171234567.")}</Text>
    <Text style={{color:user?.phone_confirmed_at?C.primary:C.danger,fontSize: TYPE.xs,marginTop: SPACE.sm}}>{user?.phone_confirmed_at?translate("Phone verified"):user?.phone?'Phone added but verification is incomplete':translate("No verified phone number")}</Text>
    <TextInput accessibilityLabel={translate("Phone number")} autoCapitalize="none" autoCorrect={false} autoComplete="tel" keyboardType="phone-pad"
      value={phone} onChangeText={setPhone} placeholder="+639171234567" placeholderTextColor={C.muted}
      style={{backgroundColor:C.card,borderColor:C.line,borderWidth:1,borderRadius:11,color:C.ink,padding: SPACE.md,fontSize: TYPE.sm,marginTop: SPACE.md}}/>
    <Pressable onPress={sendPhone} disabled={phoneBusy} accessibilityRole="button" style={{backgroundColor:C.primary,padding: SPACE.md,alignItems:'center',borderRadius:12,marginTop: SPACE.md,opacity:phoneBusy?0.6:1}}>
      {phoneBusy?<ActivityIndicator color={C.bg}/>:<Text style={{fontWeight:'800',color:C.bg}}>{phoneSent?translate("Resend SMS code"):translate("Send SMS code")}</Text>}
    </Pressable>
    {phoneSent&&<>
      <TextInput accessibilityLabel={translate("SMS verification code")} autoCapitalize="none" autoCorrect={false} autoComplete="one-time-code" keyboardType="number-pad" maxLength={6}
        value={phoneCode} onChangeText={setPhoneCode} placeholder={translate("Six-digit SMS code")} placeholderTextColor={C.muted}
        style={{backgroundColor:C.card,borderColor:C.line,borderWidth:1,borderRadius:11,color:C.ink,padding: SPACE.md,fontSize: TYPE.sm,marginTop: SPACE.md}}/>
      <Pressable onPress={verifyPhone} disabled={phoneBusy} accessibilityRole="button" style={{backgroundColor:C.primary,padding: SPACE.md,alignItems:'center',borderRadius:12,marginTop: SPACE.md,opacity:phoneBusy?0.6:1}}>
        {phoneBusy?<ActivityIndicator color={C.bg}/>:<Text style={{fontWeight:'800',color:C.bg}}>{translate("Verify phone number")}</Text>}
      </Pressable>
    </>}
    {!!(phoneProblem||authError)&&<Text accessibilityRole="alert" style={{marginTop: SPACE.md,color:C.danger}}>{phoneProblem||authError}</Text>}
    {!!phoneNotice&&<Text accessibilityRole="alert" style={{marginTop: SPACE.md,color:C.primary}}>{phoneNotice}</Text>}
    <Text style={{fontSize: TYPE.md,fontWeight:'800',color:C.ink,marginTop: SPACE.xl}}>{translate("Change password")}</Text>
    <Text style={{color:C.muted,fontSize: TYPE.xs,lineHeight:18,marginTop: SPACE.xs}}>Use a unique password with at least 12 characters. This request must be verified against your current password by Supabase.</Text>
    <SecretField title={translate("Current password")} value={current} onChangeText={setCurrent} autoComplete="current-password" />
    <SecretField title={translate("New password")} value={password} onChangeText={setPassword} autoComplete="new-password" />
    <SecretField title={translate("Confirm new password")} value={confirmation} onChangeText={setConfirmation} autoComplete="new-password" />
    {!!problem&&<Text accessibilityRole="alert" style={{marginTop: SPACE.md,color:C.danger}}>{problem}</Text>}
    {!!notice&&<Text accessibilityRole="alert" style={{marginTop: SPACE.md,color:C.primary}}>{notice}</Text>}
    <Pressable onPress={changePassword} disabled={saving} accessibilityRole="button" style={{backgroundColor:C.primary,padding: SPACE.md,alignItems:'center',borderRadius:12,marginTop: SPACE.md,opacity:saving?0.6:1}}>
      {saving?<ActivityIndicator color={C.bg}/>:<Text style={{fontWeight:'800',color:C.bg}}>{translate("Change password")}</Text>}
    </Pressable>
    <Text style={{color:C.muted,fontSize: TYPE.xs,marginTop: SPACE.xl,marginBottom: SPACE.sm}}>{translate("Account recovery")}</Text>
    <Group><GroupRow icon="mail-outline" title={translate("Email a password reset link")} subtitle="Send a recovery link to the email above" onPress={sendRecovery}/>
</Group>
    <SignOutControl />
    <Text style={{color:C.muted,lineHeight:18,fontSize: TYPE.xs,marginBottom: SPACE.xl}}>For additional protection, enable stronger password requirements, leaked-password checks where available, email confirmation and MFA for staff in Supabase Auth. Client-side validation alone cannot enforce account security.</Text>
  </Screen>;
}
