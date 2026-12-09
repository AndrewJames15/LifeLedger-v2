import { translate } from '../language';
import React, { useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../auth';
import { usePortalMode } from './portalState';
import { COMMUNITY_NAME } from './community';
import { AdminAuthPrimaryButton } from '../components/AdminAuthChrome';
import { AuthTextAction, AuthLinkGroup } from '../components/AuthActionSpacing';
import { AuthDivider, AuthFeedback, AuthField, AuthFormLayout, AuthPasswordField } from '../components/AuthFormLayout';
import { GoogleSignInButton } from '../components/GoogleSignInButton';
import { AuthPressable } from '../v2/components/AuthPressable';
import { useV2Theme } from '../v2/design/ThemeProvider';
import { useAsyncAction } from '../v2/hooks/useAsyncAction';
import { authTrace, authWithDeadline } from '../v2/debug/authTapTrace';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PASSWORD_MIN_LENGTH = 12;
const METHODS = [
  { id: 'email', label: 'Email', icon: 'mail-outline' },
  { id: 'sms', label: 'SMS', icon: 'chatbubble-outline' },
];

function PortalCard({ icon, title, description, onPress, disabled }) {
  const { colors, spacing, radii, typography, sizing } = useV2Theme();
  return (
    <AuthPressable action={`Portal ${title}`} onPress={onPress} disabled={disabled}
      accessibilityLabel={title} accessibilityHint={description}
      style={({ pressed }) => ({
        flexDirection: 'row', alignItems: 'center', gap: spacing.md,
        minHeight: 76, padding: spacing.md, borderRadius: radii.md,
        borderWidth: 1, borderColor: colors.border, backgroundColor: colors.background,
        opacity: pressed || disabled ? 0.7 : 1,
      })}>
      <View style={{
        width: sizing.mobileTouchTarget, height: sizing.mobileTouchTarget, borderRadius: radii.md,
        backgroundColor: colors.surfaceAlt, alignItems: 'center', justifyContent: 'center',
      }}>
        <Ionicons name={icon} size={22} color={colors.brand} />
      </View>
      <View style={{ flex: 1, minWidth: 0, gap: spacing.xs }}>
        <Text style={[typography.button, { color: colors.text }]}>{title}</Text>
        <Text style={[typography.caption, { color: colors.textSecondary }]}>{description}</Text>
      </View>
      <Ionicons name="chevron-forward" size={18} color={colors.brand} />
    </AuthPressable>
  );
}

/** Choosing a portal opens its sign-in form. The server still authorizes HOA access. */
export function PortalSelectionScreen() {
  const choose = usePortalMode(s => s.choose);
  const { spacing } = useV2Theme();
  const [error, setError] = useState('');
  const { run: select, loading } = useAsyncAction(async mode => {
    setError('');
    authTrace('Portal choice', 'request started', mode);
    try { await choose(mode); authTrace('Portal choice', 'request finished', mode); }
    finally { authTrace('Portal choice', 'state reset'); }
  }, problem => setError(problem?.message || 'Unable to open that portal.'));

  return (
    <AuthFormLayout title={translate("Choose your portal")} subtitle={COMMUNITY_NAME}>
      <View style={{ gap: spacing.md }}>
        <PortalCard icon="home-outline" title={translate("Resident")} description={translate("Dues, documents, and visitor passes.")}
          disabled={loading} onPress={() => select('resident')} />
        <PortalCard icon="shield-checkmark-outline" title={translate("Guard")} description={translate("Gate passes, arrivals, and departures.")}
          disabled={loading} onPress={() => select('guard')} />
        <AuthFeedback message={error} />
      </View>
    </AuthFormLayout>
  );
}

function SignInMethods({ method, onChange, disabled }) {
  const { colors, radii, spacing, typography, sizing } = useV2Theme();
  return (
    <View accessibilityRole="tablist" style={{
      flexDirection: 'row', gap: spacing.xs, padding: spacing.xs,
      borderRadius: radii.md, backgroundColor: colors.surfaceAlt,
    }}>
      {METHODS.map(({ id, label, icon }) => {
        const selected = id === method;
        const color = selected ? colors.brand : colors.textSecondary;
        return (
          <Pressable key={id} accessibilityRole="tab" accessibilityState={{ selected, disabled }} disabled={disabled}
            onPress={() => onChange(id)}
            style={({ pressed }) => ({
              flex: 1, flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'center',
              gap: spacing.sm, padding: spacing.sm, minHeight: sizing.mobileTouchTarget,
              borderRadius: radii.sm, borderWidth: 1,
              borderColor: selected ? colors.border : 'transparent',
              backgroundColor: selected ? colors.surface : 'transparent',
              opacity: pressed ? 0.75 : 1,
            })}>
            <Ionicons name={icon} size={18} color={color} />
            <Text style={[typography.button, { color }]}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function AccountLinks({ creating = false, navigation, onSwitchPortal, disabled }) {
  return (
    <AuthLinkGroup style={{ marginTop: 0, gap: 0 }}>
      <AuthTextAction action={creating ? translate("HOA sign in link") : translate("HOA create account")}
        prefix={creating ? 'Already have an account? ' : 'New to LifeLedger? '}
        label={creating ? translate("Sign in") : translate("Create an account")} disabled={disabled}
        onPress={() => {
          const route = creating ? 'HOALogin' : 'HOASignup';
          authTrace(creating ? 'HOA sign in link' : 'HOA create account', 'navigation called');
          navigation.navigate(route);
        }} />
      <AuthTextAction action="HOA switch portal" label={translate("Choose a different portal")}
        disabled={disabled} onPress={onSwitchPortal} />
    </AuthLinkGroup>
  );
}

export function HOALoginScreen({ navigation }) {
  const mode = usePortalMode(s => s.mode);
  const switchPortal = usePortalMode(s => s.switchPortal);
  const { colors, spacing, typography } = useV2Theme();
  const { signIn, sendSmsOtp, verifySmsOtp, error, clearError } = useAuth();
  const [method, setMethod] = useState('email');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [phone, setPhone] = useState('');
  const [smsCode, setSmsCode] = useState('');
  const [smsRecipient, setSmsRecipient] = useState('');
  const [googleBusy, setGoogleBusy] = useState(false);
  const [googleError, setGoogleError] = useState('');
  const [notice, setNotice] = useState('');
  const passwordInput = useRef(null);
  const isGuard = mode === 'guard';

  function clearFeedback() {
    setNotice('');
    setGoogleError('');
    clearError();
  }

  const { run: login, loading: signingIn } = useAsyncAction(async () => {
    authTrace('HOA Sign in', 'onPress fired', mode);
    clearFeedback();
    if (!EMAIL.test(email.trim()) || !password) {
      setNotice('Enter a valid email and password.');
      return;
    }
    try { await authWithDeadline('HOA Sign in', () => signIn(email, password)); }
    finally { authTrace('HOA Sign in', 'state reset'); }
  }, problem => setNotice(problem?.message || 'Sign-in failed. Try again.'));

  const { run: sendSms, loading: sending } = useAsyncAction(async () => {
    clearFeedback();
    const target = smsRecipient || phone.trim();
    if (await sendSmsOtp(target)) {
      setSmsRecipient(target);
      setSmsCode('');
    }
  }, problem => setNotice(problem?.message || 'Could not send an SMS code. Try again.'));

  const { run: verifySms, loading: verifying } = useAsyncAction(async () => {
    clearFeedback();
    await verifySmsOtp(smsRecipient, smsCode);
  }, problem => setNotice(problem?.message || 'Could not verify the SMS code. Try again.'));

  const busy = signingIn || sending || verifying || googleBusy;
  const feedback = notice || (googleBusy || googleError ? '' : error);

  return (
    <AuthFormLayout title={isGuard ? translate("Guard sign in") : translate("Resident sign in")} subtitle={COMMUNITY_NAME}
      description={isGuard ? translate("Sign in with the account linked to your guard invitation.") : undefined}
      footer={<AccountLinks navigation={navigation} onSwitchPortal={switchPortal} disabled={busy} />}>
      <SignInMethods method={method} disabled={busy} onChange={next => {
        if (next !== method) {
          clearFeedback();
          setMethod(next);
        }
      }} />
      {method === 'email' ? (
        <View style={{ gap: spacing.md }}>
          <AuthField label="Email address" placeholder="you@example.com" value={email} onChangeText={setEmail}
            editable={!busy} keyboardType="email-address" autoComplete="email" returnKeyType="next"
            onSubmitEditing={() => passwordInput.current?.focus()} />
          <View>
            <AuthPasswordField ref={passwordInput} label="Password" placeholder={translate("Enter your password")}
              value={password} onChangeText={setPassword} editable={!busy} autoComplete="current-password"
              returnKeyType="go" onSubmitEditing={() => { if (!busy) login(); }} />
            <AuthTextAction action="HOA forgot password" label={translate("Forgot password?")} align="right" disabled={busy}
              onPress={() => {
                clearFeedback();
                authTrace('HOA forgot password', 'navigation called');
                navigation.navigate('ForgotPassword');
              }} />
          </View>
          <AuthFeedback message={feedback} />
          <AdminAuthPrimaryButton label={translate("Sign in")} onPress={login} loading={signingIn} disabled={busy} />
        </View>
      ) : smsRecipient ? (
        <View style={{ gap: spacing.md }}>
          <Text style={[typography.body, { color: colors.textSecondary }]}>{translate("Code sent to")} {smsRecipient}</Text>
          <AuthField label="SMS code" placeholder={translate("Six-digit code")} keyboardType="number-pad" autoComplete="one-time-code"
            value={smsCode} onChangeText={setSmsCode} maxLength={6} editable={!busy} />
          <AuthFeedback message={feedback} />
          <AdminAuthPrimaryButton label={translate("Verify SMS code")} onPress={verifySms} loading={verifying} disabled={busy} />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' }}>
            <AuthTextAction action={translate("Resend SMS code")} label={sending ? translate("Sending code…") : translate("Resend SMS code")}
              disabled={busy} onPress={sendSms} />
            <AuthTextAction action="Change SMS number" label={translate("Change number")} disabled={busy}
              onPress={() => { clearFeedback(); setSmsRecipient(''); setSmsCode(''); }} />
          </View>
        </View>
      ) : (
        <View style={{ gap: spacing.md }}>
          <AuthField label={translate("Mobile number")} placeholder="+639171234567" hint={translate("Use the verified number on your account.")}
            value={phone} onChangeText={setPhone} keyboardType="phone-pad" autoComplete="tel" editable={!busy} />
          <AuthFeedback message={feedback} />
          <AdminAuthPrimaryButton label={translate("Send SMS code")} onPress={sendSms} loading={sending} disabled={busy} />
        </View>
      )}
      <AuthDivider />
      <View style={{ gap: spacing.md }}>
        <GoogleSignInButton disabled={busy} onError={setGoogleError} onBusyChange={pending => {
          setGoogleBusy(pending);
          if (pending) clearFeedback();
        }} />
        <AuthFeedback message={googleError} />
      </View>
    </AuthFormLayout>
  );
}

export function HOASignupScreen({ navigation }) {
  const mode = usePortalMode(s => s.mode);
  const switchPortal = usePortalMode(s => s.switchPortal);
  const { spacing } = useV2Theme();
  const { signUp, error, clearError } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [notice, setNotice] = useState('');
  const [created, setCreated] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [googleError, setGoogleError] = useState('');
  const passwordInput = useRef(null);
  const confirmInput = useRef(null);
  const isGuard = mode === 'guard';

  const { run: submit, loading: creating } = useAsyncAction(async () => {
    authTrace('HOA Sign up', 'onPress fired', mode);
    clearError();
    setNotice('');
    setGoogleError('');
    setCreated(false);
    if (!EMAIL.test(email.trim())) { setNotice('Enter a valid email address.'); return; }
    if (password.length < PASSWORD_MIN_LENGTH) { setNotice('Password must contain at least 12 characters.'); return; }
    if (password !== confirm) { setNotice('Passwords do not match.'); return; }
    try {
      const ok = await authWithDeadline('HOA Sign up', () => signUp(email, password));
      if (ok) setCreated(true);
    } finally { authTrace('HOA Sign up', 'state reset'); }
  }, problem => setNotice(problem?.message || 'Account creation failed. Try again.'));

  const busy = creating || googleBusy;
  const message = notice || (googleBusy || googleError ? '' : error);
  return (
    <AuthFormLayout title={isGuard ? translate("Create a guard account") : translate("Create a resident account")} subtitle={COMMUNITY_NAME}
      description={isGuard ? translate("Use the email address on your HOA staff invitation.") : translate("Create an account to start your address verification.")}
      footer={<AccountLinks creating navigation={navigation} onSwitchPortal={switchPortal} disabled={busy} />}>
      <View style={{ gap: spacing.md }}>
        <AuthField label="Email address" placeholder="you@example.com" value={email} onChangeText={setEmail}
          editable={!busy} keyboardType="email-address" autoComplete="email" returnKeyType="next"
          onSubmitEditing={() => passwordInput.current?.focus()} />
        <AuthPasswordField ref={passwordInput} label="Password" placeholder={translate("Create a password")} hint={translate("Use at least 12 characters.")}
          value={password} onChangeText={setPassword} autoComplete="new-password" editable={!busy}
          returnKeyType="next" onSubmitEditing={() => confirmInput.current?.focus()} />
        <AuthPasswordField ref={confirmInput} label={translate("Confirm password")} placeholder={translate("Repeat your password")}
          value={confirm} onChangeText={setConfirm} autoComplete="new-password" editable={!busy}
          returnKeyType="go" onSubmitEditing={() => { if (!busy) submit(); }} />
        <AuthFeedback message={message || (created ? translate("Account created. Check your email for a confirmation link before signing in.") : '')}
          success={created && !message} />
        <AdminAuthPrimaryButton label={translate("Create account")} onPress={submit} loading={creating} disabled={busy} />
      </View>
      <AuthDivider />
      <View style={{ gap: spacing.md }}>
        <GoogleSignInButton disabled={busy} onError={setGoogleError} onBusyChange={pending => {
          setGoogleBusy(pending);
          if (pending) {
            clearError();
            setNotice('');
            setGoogleError('');
          }
        }} />
        <AuthFeedback message={googleError} />
      </View>
    </AuthFormLayout>
  );
}
