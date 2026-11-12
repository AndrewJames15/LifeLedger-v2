// LL_ADMIN_AUTH_DESIGN_V2
// LifeLedger Google login + responsive auth UI patch, 2026-11-09
import { RADII } from '../theme';
import { SPACE, TYPE } from '../theme';
import { liveStyleSheet } from '../theme';
import React, { useState } from 'react';
import { useAsyncAction } from '../v2/hooks/useAsyncAction';
import { AuthPressable } from '../v2/components/AuthPressable';
import { authTrace, authWithDeadline } from '../v2/debug/authTapTrace';
import { AdminAuthPrimaryButton } from '../components/AdminAuthChrome';
import {
  KeyboardAvoidingView, Platform, Pressable, ScrollView,
  StyleSheet, Text, TextInput, View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../auth';
import { usePortalMode } from './portalState';
import { C } from '../theme';
import { GoogleSignInButton } from '../components/GoogleSignInButton';
import { AdminAuthHeader, getAdminAuthColors } from '../components/AdminAuthChrome';
import { AuthTextAction, AuthLinkGroup, AuthInfoNote } from '../components/AuthActionSpacing';
import { adminColors, adminRadii, adminSpacing, adminTypography, adminShadows } from '../design/adminDesignTokens';

const LABELS = { resident: 'Subdivision resident', guard: 'Guard / field staff' };
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const s = liveStyleSheet(() => {
  const a=getAdminAuthColors();
  const shadow=a===adminColors.dark?adminShadows.cardDark:adminShadows.cardLight;
  return StyleSheet.create({
    page:{flex:1,backgroundColor:a.background},
    body:{flexGrow:1,justifyContent:'center',width:'100%',maxWidth:440,alignSelf:'center',
      paddingHorizontal:adminSpacing.lg,paddingVertical:adminSpacing.xl},
    authCard:{width:'100%',backgroundColor:a.surface,borderWidth:1,borderColor:a.border,
      borderRadius:adminRadii.lg,padding:adminSpacing.xl,...shadow},
    heading:{...adminTypography.pageTitle,textAlign:'center',color:a.text,marginBottom:adminSpacing.sm},
    lead:{...adminTypography.body,textAlign:'center',color:a.textSecondary,marginBottom:adminSpacing.xl},
    card:{minHeight:80,padding:adminSpacing.lg,borderRadius:adminRadii.lg,
      backgroundColor:a.surface,marginBottom:adminSpacing.md,borderWidth:1,borderColor:a.border},
    cardTitle:{color:a.text,fontSize:16,fontWeight:'700',marginBottom:adminSpacing.xs},
    cardBody:{color:a.textSecondary,...adminTypography.body},
    input:{minHeight:48,borderWidth:1,borderColor:a.inputBorder,borderRadius:adminRadii.md,
      backgroundColor:a.inputBackground,paddingHorizontal:adminSpacing.lg,
      paddingVertical:adminSpacing.sm,marginTop:adminSpacing.sm,marginBottom:adminSpacing.lg,
      ...adminTypography.input,color:a.text},
    passwordInput:{marginBottom:0},
    passwordAction:{flexDirection:'row',gap:adminSpacing.sm,marginTop:adminSpacing.sm,marginBottom:adminSpacing.lg},
    passwordLink:{flex:1},
    label:{...adminTypography.label,color:a.text},
    btn:{backgroundColor:a.primaryButton,minHeight:48,paddingHorizontal:adminSpacing.lg,
      paddingVertical:adminSpacing.sm,borderRadius:adminRadii.md,alignItems:'center',
      justifyContent:'center',marginTop:adminSpacing.sm},
    btnDisabled:{opacity:0.54},pressed:{opacity:0.8},
    dividerRow:{flexDirection:'row',alignItems:'center',gap:adminSpacing.sm,marginVertical:adminSpacing.lg},
    dividerLine:{flex:1,height:1,backgroundColor:a.border},
    dividerLabel:{...adminTypography.body,color:a.textSecondary},
    helper:{...adminTypography.caption,color:a.textSecondary,marginTop:adminSpacing.md},
    btnLabel:{...adminTypography.button,color:a.primaryButtonText,textAlign:'center'},
    link:{minHeight:48,paddingVertical:adminSpacing.sm,alignItems:'center',justifyContent:'center'},
    linkText:{...adminTypography.button,color:a.brand},
    message:{...adminTypography.caption,color:a.textSecondary,paddingTop:adminSpacing.sm},
    error:{color:a.noticeError.text},
  });
});

function PortalCard({ icon, title, description, onPress }) {
  return <AuthPressable action={`Portal ${title}`} onPress={onPress} accessibilityLabel={title}
    style={({pressed}) => [s.card, pressed && s.pressed]}>
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACE.sm, marginBottom: SPACE.sm }}>
      <Ionicons name={icon} size={22} color={C.primary} />
      <Text style={[s.cardTitle, { marginBottom: 0 }]}>{title}</Text>
      <Ionicons name="chevron-forward" size={18} color={C.muted} style={{ marginLeft: 'auto' }} />
    </View>
    <Text style={s.cardBody}>{description}</Text>
  </AuthPressable>;
}

function AuthButtonGuide({kind='select'}) {
 const [open,setOpen]=useState(false);
 const [detail,setDetail]=useState(-1);
 const buttons=kind==='select'
  ?[['Subdivision resident','Choose the resident login and apply for a verified HOA property.'],['Guard / field staff','Choose the shared security and maintenance staff login. Only approved invitations grant staff access.']]
  :kind==='signup'
   ?[['Create account','Creates a sign-in account after field validation. HOA membership must be approved separately.'],['Continue with Google','Uses an existing Google account to start authentication. It never grants HOA privileges.'],['Already registered? Sign in','Returns to the login form.'],['Choose a different portal','Returns to the Resident or Guard/Staff selector.']]
   :[['Sign in','Checks your email and password, then verifies your assigned HOA role.'],['Show / Hide password','Changes whether typed password characters are visible.'],['Continue with Google','Uses Google to authenticate. HOA approval or staff invitation is still required.'],['Create an account','Opens registration for new users.'],['Forgot password?','Opens the password reset process.'],['Choose a different portal','Returns to the two login choices.']];
 return <View style={{marginTop:SPACE.md}}>
  <Pressable onPress={()=>{setOpen(v=>!v);setDetail(-1);}} accessibilityRole="button" accessibilityLabel="Learn what these login buttons do" style={[s.link,{flexDirection:'row',gap:SPACE.sm}]}>
    <Ionicons name="help-circle-outline" size={19} color={C.primary}/><Text style={s.linkText}>{open?'Hide button guide':'What do these buttons do?'}</Text>
  </Pressable>
  {open?<View style={{padding:SPACE.md,borderWidth:1,borderColor:getAdminAuthColors().border,borderRadius:RADII.md}}>
    <Text style={s.helper}>Practice by tapping a button name. These examples will not sign you in or send data.</Text>
    {buttons.map(([name,explanation],i)=><Pressable key={name} accessibilityRole="button" onPress={()=>setDetail(i)} style={{minHeight:44,justifyContent:'center'}}>
      <Text style={s.linkText}>{detail===i?'● ':'○ '}{name}</Text>
      {detail===i?<Text style={s.cardBody}>{explanation}</Text>:null}
    </Pressable>)}
  </View>:null}
 </View>;
}

/** Choosing a screen does not grant a role: each HOA service checks live server permissions. */
export function PortalSelectionScreen() {
  const choose = usePortalMode(s => s.choose);
  const [error, setError] = useState('');
  const select = async mode => {
    setError('');
    authTrace('Portal choice', 'request started', mode);
    try { await choose(mode); authTrace('Portal choice', 'request finished', mode); }
    catch (e) { setError(e?.message || 'Unable to open that portal.'); authTrace('Portal choice', 'request failed'); }
    finally { authTrace('Portal choice', 'state reset'); }
  };
  return <SafeAreaView style={s.page}><AdminAuthHeader subtitle="Choose a portal"/><ScrollView contentContainerStyle={s.body}>
    <Text style={s.heading}>Choose your LifeLedger portal</Text>
    <Text style={s.lead}>Select the services you need. You can switch portals later using the same account.</Text>
    <PortalCard icon="home-outline" title="Subdivision resident" description="View dues, request services and documents, and manage visitor passes after HOA approval." onPress={() => select('resident')} />
    <PortalCard icon="shield-checkmark-outline" title="Guard / field staff" description="Verify gate passes or complete assigned maintenance work using an approved staff invitation." onPress={() => select('guard')} />
    {!!error && <Text style={[s.message, s.error]}>{error}</Text>}
    <AuthButtonGuide kind="select"/>
  </ScrollView></SafeAreaView>;
}

function Header({ mode, action = 'Sign in' }) {
  return <>
    <Text style={s.heading}>{action} — {LABELS[mode] || 'HOA'}</Text>
    <Text style={s.lead}>{mode === 'guard'
      ? 'Sign in with the email associated with your HOA staff invitation. Field access requires an active staff assignment.'
      : 'Sign in with your LifeLedger account. Resident services become available after the HOA approves your address.'}</Text>
  </>;
}

export function HOALoginScreen({ navigation }) {
  const mode = usePortalMode(s => s.mode);
  const switchPortal = usePortalMode(s => s.switchPortal);
  const { signIn, error, clearError } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [notice, setNotice] = useState('');
  const {run:login, loading:busy} = useAsyncAction(async () => {
    authTrace('HOA Sign in', 'onPress fired', mode);
    setNotice(''); clearError();
    if (!EMAIL.test(email.trim()) || !password) { setNotice('Enter a valid email and password.'); return; }
    try { await authWithDeadline('HOA Sign in', () => signIn(email, password)); }
    finally { authTrace('HOA Sign in', 'state reset'); }
  }, error => setNotice(error?.message || 'Sign-in failed. Try again.'));
  return <SafeAreaView style={s.page}><AdminAuthHeader subtitle={mode === 'guard' ? 'Guard / field staff' : 'Subdivision resident'}/><KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':undefined}>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.body}>
      <View style={s.authCard}>
      <Header mode={mode}/>
      <Text style={s.label}>Email address</Text>
      <TextInput placeholderTextColor={getAdminAuthColors().textSecondary} style={s.input} value={email} onChangeText={setEmail} autoCapitalize="none" autoCorrect={false} keyboardType="email-address" autoComplete="email" placeholder="you@example.com" />
      <Text style={s.label}>Password</Text>
      <TextInput placeholderTextColor={getAdminAuthColors().textSecondary} style={[s.input,s.passwordInput]} value={password} onChangeText={setPassword} secureTextEntry={!showPassword} autoCapitalize="none" autoComplete="current-password" placeholder="Your password" />
      <View style={s.passwordAction}>
        <AuthTextAction action="Show/hide password" align="left" style={s.passwordLink}
          label={showPassword ? "Hide password" : "Show password"}
          onPress={()=>{authTrace("Show/hide password","onPress fired");setShowPassword(v=>!v);}} />
        <AuthTextAction action="HOA forgot password" align="right" style={s.passwordLink}
          label="Forgot password?" onPress={() => {authTrace('HOA forgot password','navigation called');navigation.navigate('ForgotPassword');}} />
      </View>
      {!!(notice||error) && <Text accessibilityRole="alert" style={[s.message,s.error]}>{notice||error}</Text>}
      <AdminAuthPrimaryButton label={`Sign in to ${LABELS[mode] || 'HOA'} portal`} onPress={login} loading={busy}/>
      <View style={s.dividerRow}>
        <View style={s.dividerLine}/><Text style={s.dividerLabel}>or</Text><View style={s.dividerLine}/>
      </View>
      <GoogleSignInButton disabled={busy} onError={setNotice}/>
      <AuthLinkGroup>
        <AuthTextAction action="HOA create account" label="Create an account" onPress={() => {authTrace('HOA create account','navigation called');navigation.navigate('HOASignup');}} />
        <AuthTextAction action="HOA switch portal" label="Choose a different portal" onPress={switchPortal} />
      </AuthLinkGroup>
      <AuthInfoNote>{mode === 'guard'
        ? 'Sign in with the Google account associated with your invitation, if applicable. Gate access is enabled only after staff authorization is verified.'
        : 'Signing in, including with Google, does not automatically grant HOA access. Your address must be approved before resident services are available.'}</AuthInfoNote>
      <AuthButtonGuide kind="signin"/>
      </View>
    </ScrollView>
  </KeyboardAvoidingView></SafeAreaView>;
}

export function HOASignupScreen({ navigation }) {
  const mode = usePortalMode(s => s.mode);
  const switchPortal = usePortalMode(s => s.switchPortal);
  const { signUp, error, clearError } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [notice, setNotice] = useState('');
  const {run:submit, loading:busy} = useAsyncAction(async () => {
    authTrace('HOA Sign up', 'onPress fired', mode);
    clearError();setNotice('');
    if (!EMAIL.test(email.trim())) { setNotice('Enter a valid email address.'); return; }
    if (password.length < 12) { setNotice('Password must contain at least 12 characters.'); return; }
    if (password !== confirm) { setNotice('Passwords do not match.'); return; }
    try {
      const ok = await authWithDeadline('HOA Sign up', () => signUp(email, password));
      if (ok) setNotice('Account created. Check your email for a confirmation link if required, then sign in to complete your HOA verification.');
    } finally { authTrace('HOA Sign up', 'state reset'); }
  }, error => setNotice(error?.message || 'Account creation failed. Try again.'));
  return <SafeAreaView style={s.page}><AdminAuthHeader subtitle={mode === 'guard' ? 'Guard / field staff' : 'Subdivision resident'}/><KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':undefined}>
    <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.body}>
      <View style={s.authCard}>
      <Header mode={mode} action="Create account" />
      {mode === 'guard' && <Text style={s.message}>Use the email address listed on your HOA staff invitation.</Text>}
      <Text style={s.label}>Email address</Text>
      <TextInput placeholderTextColor={getAdminAuthColors().textSecondary} style={s.input} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoCorrect={false} autoComplete="email" placeholder="you@example.com" />
      <Text style={s.label}>Password</Text>
      <TextInput placeholderTextColor={getAdminAuthColors().textSecondary} style={s.input} value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" autoComplete="new-password" placeholder="At least 12 characters" />
      <Text style={s.label}>Confirm password</Text>
      <TextInput placeholderTextColor={getAdminAuthColors().textSecondary} style={s.input} value={confirm} onChangeText={setConfirm} secureTextEntry autoCapitalize="none" placeholder="Repeat password" />
      {!!(notice||error) && <Text accessibilityRole="alert" style={[s.message, error && s.error]}>{error||notice}</Text>}
      <AdminAuthPrimaryButton label="Create account" onPress={submit} loading={busy}/>
      <View style={s.dividerRow}>
        <View style={s.dividerLine}/><Text style={s.dividerLabel}>or</Text><View style={s.dividerLine}/>
      </View>
      <GoogleSignInButton disabled={busy} onError={setNotice}/>
      <AuthLinkGroup>
        <AuthTextAction action="HOA sign in link" prefix="Already have an account? " label="Sign in" onPress={()=>{authTrace('HOA sign in link','navigation called');navigation.navigate('HOALogin');}} />
        <AuthTextAction action="HOA switch portal" label="Choose a different portal" onPress={switchPortal} />
      </AuthLinkGroup>
      <AuthInfoNote>{mode === 'guard'
        ? 'Your account email must match your HOA invitation. After signing in, verify your staff invitation before accessing security functions.'
        : 'After creating an account, submit your subdivision address for verification. Resident services are available once your HOA approves the application.'}</AuthInfoNote>
      <AuthButtonGuide kind="signup"/>
      </View>
    </ScrollView>
  </KeyboardAvoidingView></SafeAreaView>;
}
