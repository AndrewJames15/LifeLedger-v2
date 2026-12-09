// LL_ADMIN_AUTH_DESIGN_V2
// LifeLedger Google login + responsive auth UI patch, 2026-11-09
import { translate } from '../language';
import { RADII } from '../theme';
import { SPACE, TYPE } from '../theme';
import { liveStyleSheet } from '../theme';
import React, { useRef, useState } from 'react';
import { useAsyncAction } from '../v2/hooks/useAsyncAction';
import { AuthPressable } from '../v2/components/AuthPressable';
import { authTrace, authWithDeadline } from '../v2/debug/authTapTrace';
import { View, Text, TextInput, KeyboardAvoidingView, Platform, StyleSheet, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../auth';
import { C, R } from '../theme';
import { usePortalMode } from '../hoa/portalState';
import { COMMUNITY_NAME } from '../hoa/community';
import { GoogleSignInButton } from '../components/GoogleSignInButton';
import { AdminAuthHeader, AdminAuthPrimaryButton, getAdminAuthColors } from '../components/AdminAuthChrome';
import { AuthTextAction, AuthLinkGroup, AuthInfoNote } from '../components/AuthActionSpacing';
import { AuthFeedback, AuthField, AuthFormLayout, AuthPasswordField } from '../components/AuthFormLayout';
import { useV2Theme } from '../v2/design/ThemeProvider';
import { adminColors, adminRadii, adminSpacing, adminTypography, adminShadows } from '../design/adminDesignTokens';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PW = 12; // App policy for newly created/reset passwords; server policy must match

function PasswordField({ value, onChangeText, placeholder = '••••••••' }) {
  const [hidden, setHidden] = useState(true);
  return (
    <View style={{ position: 'relative', justifyContent: 'center' }}>
      <TextInput
        style={[s.input, { paddingRight: SPACE['3xl'] }]}
        value={value} onChangeText={onChangeText}
        secureTextEntry={hidden} placeholder={placeholder} placeholderTextColor={getAdminAuthColors().textSecondary}
        autoCapitalize="none"
      />
      <AuthPressable action={hidden ? translate("Show password") : translate("Hide password")} accessibilityHint={translate("Toggle password visibility")} onPress={() => setHidden((h) => !h)} style={s.eyeBtn} hitSlop={10}>
        <Ionicons name={hidden ? 'eye-outline' : 'eye-off-outline'} size={19} color={C.muted} />
      </AuthPressable>
    </View>
  );
}

function GoogleButton({ onDone }) {
  // The same presentation + OAuth handler is used for all three LifeLedger portals.
  return <GoogleSignInButton onSignedIn={onDone} />;
}

function AuthForm({ mode, onSwitch, navigation }) {
  const { signIn, signUp, error, clearError } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [notice, setNotice] = useState('');
  const isSignup = mode === 'signup';
  const {run:submit, loading:busy} = useAsyncAction(async () => {
    const action = isSignup ? 'Personal Sign up' : 'Personal Sign in';
    authTrace(action, 'onPress fired');
    clearError();setNotice('');
    if (!EMAIL_RE.test(email.trim())) { setNotice('Enter a valid email address.'); return; }
    if (password.length < (isSignup ? MIN_PW : 1)) { setNotice(isSignup ? `Password must be at least ${MIN_PW} characters.` : 'Enter your password.'); return; }
    if (isSignup && password !== confirm) { setNotice('Passwords don’t match.'); return; }
    try {
      const ok = await authWithDeadline(action, () => isSignup ? signUp(email, password) : signIn(email, password));
      if (ok && isSignup) setNotice('Account created. Check your email to confirm, then log in.');
    } finally { authTrace(action, 'state reset'); }
  }, error => setNotice(error?.message || 'Request failed. Try again.'));

  return (
    <View>
      <Text style={s.label}>Email</Text>
      <TextInput
        style={s.input} value={email} onChangeText={setEmail}
        autoCapitalize="none" autoCorrect={false} keyboardType="email-address"
        placeholder="you@example.com" placeholderTextColor={getAdminAuthColors().textSecondary}
      />
      <Text style={s.label}>Password</Text>
      <PasswordField value={password} onChangeText={setPassword} />

      {isSignup && (
        <>
          <Text style={s.label}>{translate("Confirm password")}</Text>
          <PasswordField value={confirm} onChangeText={setConfirm} />
        </>
      )}

      {!isSignup && (
        <AuthTextAction action="Forgot password" label={translate("Forgot password?")} align="right"
          style={s.forgotLink} onPress={() => {authTrace('Forgot password','navigation called');navigation.navigate('ForgotPassword');}} />
      )}

      {(error || notice) ? <Text style={[s.msg, error && { color: C.danger }]}>{error || notice}</Text> : null}

      <View style={s.primaryAction}>
        <AdminAuthPrimaryButton label={isSignup ? translate("Create account") : translate("Sign in")} onPress={submit} loading={busy} />
      </View>

      <View style={s.dividerRow}>
        <View style={s.dividerLine} /><Text style={s.dividerText}>{translate("or")}</Text><View style={s.dividerLine} />
      </View>
      <GoogleButton />

      <AuthLinkGroup>
        <AuthTextAction action={isSignup?'Personal login link':'Personal signup link'}
          prefix={isSignup ? 'Already have an account? ' : 'New to LifeLedger? '}
          label={isSignup ? translate("Sign in") : translate("Create an account")}
          onPress={()=>{authTrace('Personal role link','navigation called');onSwitch();}} />
      </AuthLinkGroup>
    </View>
  );
}

function SwitchPortalLink() {
  const switchPortal = usePortalMode(s => s.switchPortal);
  return <AuthTextAction action="Personal switch portal" label={translate("Choose a different portal")}
    onPress={switchPortal} style={s.portalLink} />;
}

export function LoginScreen({ navigation }) {
  return (
    <SafeAreaView style={s.screen}>
      <AdminAuthHeader subtitle="Personal finance & business" />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.authContent}>
          <View style={s.authCard}>
        <Text style={s.h1}>Welcome back</Text>
        <Text style={s.sub}>Sign in to manage your personal finances and business records in one place.</Text>
        <AuthForm mode="login" navigation={navigation} onSwitch={() => navigation.replace('Signup')} />
        <SwitchPortalLink />
        <AuthInfoNote>Your personal finance and business tools remain available offline after sign-in. An internet connection is required to sync data.</AuthInfoNote>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function SignupScreen({ navigation }) {
  return (
    <SafeAreaView style={s.screen}>
      <AdminAuthHeader subtitle="Personal finance & business" />
      <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1 }}>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={s.authContent}>
          <View style={s.authCard}>
        <Text style={s.h1}>Create your account</Text>
        <Text style={s.sub}>Create an account to organize your finances, budgets, and business activities securely.</Text>
        <AuthForm mode="signup" navigation={navigation} onSwitch={() => navigation.replace('Login')} />
        <SwitchPortalLink />
        <AuthInfoNote>Use your account for personal finance and business management. Offline features stay on this device; syncing requires an internet connection.</AuthInfoNote>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function ForgotPasswordScreen({ navigation }) {
  const { resetPassword, error, clearError } = useAuth();
  const portal = usePortalMode(s => s.mode);
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [requestError, setRequestError] = useState('');
  const {run:submit, loading:busy} = useAsyncAction(async () => {
    authTrace('Forgot password request','onPress fired');
    clearError();setRequestError('');
    if (!EMAIL_RE.test(email.trim())) {setRequestError('Enter a valid email address.');return;}
    try {
      const ok = await authWithDeadline('Forgot password request',()=>resetPassword(email));
      if (ok) setSent(true);
    } finally {authTrace('Forgot password request','state reset');}
  }, error => {setRequestError(error?.message || 'Could not send reset link. Try again.');authTrace('Forgot password request','request failed');});

  function backToSignIn() {
    authTrace('Back to login', 'navigation called');
    clearError();
    navigation.goBack();
  }

  return (
    <AuthFormLayout title={sent ? translate("Check your email") : translate("Reset your password")}
      subtitle={portal === 'personal' ? 'Personal finance & business' : COMMUNITY_NAME}
      description={sent ? undefined : translate("Enter the email address you use to sign in.")}
      onBack={sent ? undefined : backToSignIn}>
      {sent ? (
        <>
          <AuthFeedback success message={`If an account is associated with ${email.trim()}, you'll receive a reset link. Check your inbox and spam folder.`} />
          <AdminAuthPrimaryButton label={translate("Back to sign in")} onPress={backToSignIn} />
        </>
      ) : (
        <>
          <AuthField label="Email address" value={email} onChangeText={setEmail} placeholder="you@example.com"
            editable={!busy} keyboardType="email-address" autoComplete="email"
            returnKeyType="send" onSubmitEditing={() => { if (!busy) submit(); }} />
          <AuthFeedback message={requestError || error} />
          <AdminAuthPrimaryButton label={translate("Send reset link")} onPress={submit} loading={busy} />
        </>
      )}
    </AuthFormLayout>
  );
}

/** Shown standalone (outside the Login/Signup stack) once the reset-password email link reopens the app. */
export function NewPasswordScreen() {
  const { spacing } = useV2Theme();
  const { updatePassword, error, clearError } = useAuth();
  const portal = usePortalMode(s => s.mode);
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [notice, setNotice] = useState('');
  const confirmInput = useRef(null);
  const {run:submit, loading:busy} = useAsyncAction(async () => {
    authTrace('Update password','onPress fired');
    clearError();setNotice('');
    if (password.length < MIN_PW) { setNotice(`Password must be at least ${MIN_PW} characters.`); return; }
    if (password !== confirm) { setNotice('Passwords don’t match.'); return; }
    try { await authWithDeadline('Update password',()=>updatePassword(password)); }
    finally {authTrace('Update password','state reset');}
  }, error => setNotice(error?.message || 'Unable to update password. Try again.'));

  return (
    <AuthFormLayout title={translate("Set a new password")}
      subtitle={portal === 'personal' ? 'Personal finance & business' : COMMUNITY_NAME}>
      <View style={{ gap: spacing.md }}>
        <AuthPasswordField label={translate("New password")} placeholder={translate("Enter a new password")} hint={translate("Use at least 12 characters.")}
          value={password} onChangeText={setPassword} editable={!busy} autoComplete="new-password"
          returnKeyType="next" onSubmitEditing={() => confirmInput.current?.focus()} />
        <AuthPasswordField ref={confirmInput} label={translate("Confirm new password")} placeholder={translate("Repeat your new password")}
          value={confirm} onChangeText={setConfirm} editable={!busy} autoComplete="new-password"
          returnKeyType="go" onSubmitEditing={() => { if (!busy) submit(); }} />
        <AuthFeedback message={notice || error} />
        <AdminAuthPrimaryButton label={translate("Update password")} onPress={submit} loading={busy} />
      </View>
    </AuthFormLayout>
  );
}

const s = liveStyleSheet(() => {
  const a=getAdminAuthColors();
  const shadow=a===adminColors.dark?adminShadows.cardDark:adminShadows.cardLight;
  return StyleSheet.create({
    screen:{flex:1,backgroundColor:a.background},
    authContent:{flexGrow:1,justifyContent:'center',alignItems:'center',paddingVertical:adminSpacing.xl,paddingHorizontal:adminSpacing.lg},
    authCard:{width:'100%',maxWidth:440,padding:adminSpacing.xl,backgroundColor:a.surface,
      borderWidth:1,borderColor:a.border,borderRadius:adminRadii.lg,...shadow},
    brand:{textAlign:'center',...adminTypography.body,fontWeight:'700',color:a.brand,marginBottom:adminSpacing.lg},
    h1:{textAlign:'center',...adminTypography.pageTitle,color:a.text,marginBottom:adminSpacing.sm},
    sub:{textAlign:'center',...adminTypography.body,color:a.textSecondary,marginBottom:adminSpacing.xl},
    label:{...adminTypography.label,color:a.text,marginBottom:adminSpacing.sm,marginTop:adminSpacing.md},
    input:{minHeight:48,borderWidth:1,borderColor:a.inputBorder,borderRadius:adminRadii.md,
      paddingHorizontal:adminSpacing.lg,paddingVertical:adminSpacing.sm,...adminTypography.input,
      color:a.text,backgroundColor:a.inputBackground},
    eyeBtn:{position:'absolute',right:adminSpacing.xs,height:48,minWidth:48,justifyContent:'center',alignItems:'center'},
    forgotLink:{marginTop:adminSpacing.sm},
    primaryAction:{marginTop:adminSpacing.lg},
    portalLink:{marginTop:adminSpacing.sm},
    msg:{...adminTypography.caption,color:a.brand,marginTop:adminSpacing.md},
    switch:{...adminTypography.caption,color:a.textSecondary},
    dividerRow:{flexDirection:'row',alignItems:'center',marginTop:adminSpacing.lg,marginBottom:adminSpacing.md},
    dividerLine:{flex:1,height:1,backgroundColor:a.border},
    dividerText:{...adminTypography.body,color:a.textSecondary,marginHorizontal:adminSpacing.sm},
    googleBtn:{flexDirection:'row',alignItems:'center',justifyContent:'center',gap:adminSpacing.sm,
      borderWidth:1,borderColor:a.border,borderRadius:adminRadii.md,
      backgroundColor:a.surface,paddingVertical:adminSpacing.sm,minHeight:48},
    googleText:{...adminTypography.button,color:a.text},
  });
});
