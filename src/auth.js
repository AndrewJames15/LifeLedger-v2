import { create } from 'zustand';
import { supabase } from './lib/supabase';
import { signInWithGoogle as googleSignIn, redirectTo } from './oauth';
import { unregisterCurrentDeviceHOAPush } from './hoa/pushSafety';
import { secureAuthStorage } from './lib/secureAuthStorage';
import NetInfo from '@react-native-community/netinfo';
import { authTrace } from './v2/debug/authTapTrace';

const INTERNATIONAL_PHONE_PATTERN = /^\+[1-9]\d{7,14}$/;
const SMS_CODE_PATTERN = /^\d{6}$/;

// Sign-out is serialized across the menu, Profile, Settings and Account Security.
let signOutInFlight = null;

/** This project uses the default Supabase storage key and encrypted Expo storage. */
async function eraseDeviceAuthSession() {
  const configured = supabase.auth.storageKey;
  let host = null;
  if (!configured) {
    try { host = new URL(process.env.EXPO_PUBLIC_SUPABASE_URL || '').hostname.split('.')[0]; }
    catch (_) { host = null; }
  }
  const key = configured || (host ? `sb-${host}-auth-token` : null);
  if (!key) throw new Error('Unable to identify the local session. Please contact support.');
  await secureAuthStorage.removeItem(key);
  await secureAuthStorage.removeItem(`${key}-code-verifier`);
}

export const useAuth = create((set) => ({
  session: null,
  user: null,
  initializing: true,
  error: null,
  recovering: false, // true while the user is in the "set a new password" flow

  /** Call once, near the root of the app. Returns an unsubscribe function. */
  init: () => {
    let active = true;
    let receivedAuthEvent = false;
    authTrace('Auth provider', 'session restore started');
    supabase.auth.getSession().then(({ data, error }) => {
      if (!active || receivedAuthEvent) return; // Prevent a stale storage read overwriting a newer login.
      set({ session: data?.session ?? null, user: data?.session?.user ?? null, initializing: false,
        error: error ? 'Unable to restore your secure session. Please sign in again.' : null });
      authTrace('Auth provider', 'session restore finished');
    }).catch(() => {
      if (!active || receivedAuthEvent) return;
      set({ session: null, user: null, initializing: false,
        error: 'Secure storage is unavailable. Check device security and try again.' });
      authTrace('Auth provider', 'session restore failed');
    });
    const { data: sub } = supabase.auth.onAuthStateChange((event, session) => {
      if (!active) return;
      receivedAuthEvent = true;
      authTrace('Auth provider', 'auth event', event);
      set({ session, user: session?.user ?? null, initializing: false });
    });
    return () => { active = false; sub.subscription.unsubscribe(); };
  },

  signIn: async (email, password) => {
    set({ error: null });
    try {
      const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      if (error) { set({ error: error.message }); return false; }
      return true;
    } catch { set({error:'Unable to securely store this session. Check your device settings.'}); return false; }
  },

  sendSmsOtp: async (phone) => {
    set({ error: null });
    const normalized = String(phone || '').trim();
    if (!INTERNATIONAL_PHONE_PATTERN.test(normalized)) {
      set({ error: 'Enter a phone number in international format, for example +639171234567.' });
      return false;
    }
    try {
      const { error } = await supabase.auth.signInWithOtp({ phone: normalized, options: { shouldCreateUser: false } });
      if (error) { set({ error: error.message }); return false; }
      return true;
    } catch {
      set({ error: 'SMS verification could not be started. Check your connection and SMS provider configuration.' });
      return false;
    }
  },

  verifySmsOtp: async (phone, token) => {
    set({ error: null });
    const normalized = String(phone || '').trim();
    const code = String(token || '').trim();
    if (!INTERNATIONAL_PHONE_PATTERN.test(normalized) || !SMS_CODE_PATTERN.test(code)) {
      set({ error: 'Enter the international phone number and six-digit SMS code.' });
      return false;
    }
    try {
      const { error } = await supabase.auth.verifyOtp({ phone: normalized, token: code, type: 'sms' });
      if (error) { set({ error: error.message }); return false; }
      return true;
    } catch {
      set({ error: 'SMS verification failed. Request a new code and try again.' });
      return false;
    }
  },

  sendPhoneChangeOtp: async (phone) => {
    set({ error: null });
    const normalized = String(phone || '').trim();
    if (!INTERNATIONAL_PHONE_PATTERN.test(normalized)) {
      set({ error: 'Enter a phone number in international format, for example +639171234567.' });
      return false;
    }
    try {
      const { error } = await supabase.auth.updateUser({ phone: normalized });
      if (error) { set({ error: error.message }); return false; }
      return true;
    } catch {
      set({ error: 'Phone verification could not be started. Check your connection and SMS provider configuration.' });
      return false;
    }
  },

  verifyPhoneChangeOtp: async (phone, token) => {
    set({ error: null });
    const normalized = String(phone || '').trim();
    const code = String(token || '').trim();
    if (!INTERNATIONAL_PHONE_PATTERN.test(normalized) || !SMS_CODE_PATTERN.test(code)) {
      set({ error: 'Enter the international phone number and six-digit SMS code.' });
      return false;
    }
    try {
      const { error } = await supabase.auth.verifyOtp({ phone: normalized, token: code, type: 'phone_change' });
      if (error) { set({ error: error.message }); return false; }
      return true;
    } catch {
      set({ error: 'Phone verification failed. Request a new code and try again.' });
      return false;
    }
  },

  signUp: async (email, password) => {
    set({ error: null });
    try {
      const { error } = await supabase.auth.signUp({ email: email.trim(), password });
      if (error) { set({ error: error.message }); return false; }
      return true; // if email confirmation is on, session stays null until confirmed
    } catch { set({error:'Account creation could not finish. Check your connection and try again.'}); return false; }
  },

  signOut: async () => {
    if (signOutInFlight) return signOutInFlight;
    signOutInFlight = (async () => {
      console.info('[LifeLedger][Auth] sign-out handler started');
      const userId = useAuth.getState().user?.id;
      let pushCleanupFailed = false;
      let localOnly = false;
      const network = await NetInfo.fetch().catch(() => null);
      const offline = network?.isConnected === false || network?.isInternetReachable === false;
      if (userId && !offline) {
        try { await unregisterCurrentDeviceHOAPush(userId); }
        catch { pushCleanupFailed = true; }
      } else if (userId && offline) {
        // The server cannot unregister a push token without connectivity.
        // Preserve its local marker so that the original account can retry later.
        pushCleanupFailed = true;
      }
      // The default global scope would sign this user out on every device.
      // Use local scope to end only this phone's session.
      if (!offline) {
        try {
          const { error } = await supabase.auth.signOut({ scope: 'local' });
          if (error) localOnly = true;
        } catch (_) { localOnly = true; }
      } else { localOnly = true; }
      // Supabase Auth JS may retain an expired session after an offline error.
      // Always erase this project's encrypted persisted session before routing away.
      await eraseDeviceAuthSession();
      set({ session:null, user:null, initializing:false, recovering:false, error:null });
      console.info('[LifeLedger][Auth] local session cleared; signed-out view available');
      return { pushCleanupFailed, localOnly };
    })();
    try { return await signOutInFlight; }
    finally { signOutInFlight = null; }
  },

  signInWithGoogle: async () => {
    set({ error: null });
    const { error, cancelled } = await googleSignIn();
    if (cancelled) return false;
    if (error) { set({ error }); return false; }
    return true;
  },

  resetPassword: async (email) => {
    set({ error: null });
    const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), { redirectTo });
    if (error) { set({ error: error.message }); return false; }
    return true;
  },

  /** Called from the "set new password" screen after the recovery link reopened the app. */
  updatePassword: async (newPassword) => {
    set({ error: null });
    const { error } = await supabase.auth.updateUser({ password: newPassword });
    if (error) { set({ error: error.message }); return false; }
    set({ recovering: false });
    return true;
  },

  setRecovering: (v) => set({ recovering: v }),
  clearError: () => set({ error: null }),
}));
