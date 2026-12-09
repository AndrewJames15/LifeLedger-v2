// LL_ADMIN_AUTH_DESIGN_V2
/** Shared presentation for existing Supabase Google OAuth: no HOA permissions are granted here. */
import { translate } from '../language';
import React from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View } from 'react-native';
import { useAuth } from '../auth';
import { liveStyleSheet } from '../theme';
import { AdminGoogleMark, getAdminAuthColors } from './AdminAuthChrome';
import { adminRadii, adminSpacing, adminTypography } from '../design/adminDesignTokens';
import { useAsyncAction } from '../v2/hooks/useAsyncAction';
import { authTrace, authWithDeadline } from '../v2/debug/authTapTrace';
import { useToast } from '../v2/components/Toast';
import NetInfo from '@react-native-community/netinfo';

export function GoogleSignInButton({
  label = 'Continue with Google', disabled = false, onError, onSignedIn, onBusyChange,
}) {
  const signInWithGoogle = useAuth(state => state.signInWithGoogle);
  const toast = useToast();
  const showError = message => {if (onError) onError(message); else toast.show(message,'error');};
  const { run: handleGooglePress, loading: busy } = useAsyncAction(async () => {
    authTrace('Continue with Google', 'onPress fired');
    try {
      onBusyChange?.(true);
      const network = await NetInfo.fetch().catch(() => null);
      if (network?.isConnected === false || network?.isInternetReachable === false) {
        showError('Needs an internet connection to sign in with Google.'); return;
      }
      const ok = await authWithDeadline('Continue with Google', () => signInWithGoogle(), 100000);
      if (!ok) {
        const message = useAuth.getState().error;
        if (message) showError(message);
        return;
      }
      // Only the auth subscription may grant a signed-in session. Google alone grants no HOA role.
      if (useAuth.getState().session) { authTrace('Continue with Google', 'navigation called'); onSignedIn?.(); }
    } finally {
      onBusyChange?.(false);
      authTrace('Continue with Google', 'state reset');
    }
  }, error => showError(error?.message || 'Google sign-in could not finish. Try again.'));

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: busy || disabled, busy }}
      disabled={busy || disabled}
      onPress={handleGooglePress}
      style={({ pressed }) => [
        s.button,
        (busy || disabled) && s.disabled,
        pressed && !(busy || disabled) && s.pressed,
      ]}
    >
      <View style={s.content}>
        {busy ? <ActivityIndicator size="small" color={getAdminAuthColors().brand} accessibilityLabel={translate("Connecting to Google")} />
          : <AdminGoogleMark />}
        <Text style={s.label}>{busy ? translate("Connecting to Google…") : label}</Text>
      </View>
    </Pressable>
  );
}

const s = liveStyleSheet(() => {
  const a = getAdminAuthColors();
  return StyleSheet.create({
    button:{width:'100%',minHeight:48,borderWidth:1,borderColor:a.border,
      borderRadius:adminRadii.md,backgroundColor:a.surface,
      justifyContent:'center',alignItems:'center',paddingHorizontal:adminSpacing.lg,
      paddingVertical:adminSpacing.sm},
    content:{flexDirection:'row',justifyContent:'center',alignItems:'center',gap:adminSpacing.sm},
    label:{...adminTypography.button,color:a.text,textAlign:'center'},
    pressed:{opacity:0.8,borderColor:a.focus},disabled:{opacity:0.56},
  });
});
