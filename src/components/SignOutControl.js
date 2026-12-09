/**
 * Common confirmation and sign-out button for Profile, Settings, and Security.
 * Uses the same useAuth signOut path as the HOA account menu.
 */
import React, { useRef, useState } from 'react';
import { Alert, View } from 'react-native';
import { useAuth } from '../auth';
import { SPACE } from '../theme';
import { ReliableActionButton } from './ReliableActionButton';
import { translate } from '../language';

export function SignOutControl({ label = translate('Log out') }) {
  const signOut = useAuth(s => s.signOut);
  const [busy,setBusy] = useState(false);
  const inFlight = useRef(false);

  const execute = async () => {
    if (inFlight.current) return;
    inFlight.current = true;
    setBusy(true);
    console.info('[LifeLedger][Tap] Sign out confirmed');
    try {
      const result = await signOut();
      if (result?.pushCleanupFailed) {
        Alert.alert(translate("Signed out — notification warning"),
          translate("This device could not unregister its HOA push token. Until you reconnect as that account and disable notifications, turn off LifeLedger notifications in device settings."));
      }
      if (result?.localOnly) {
        console.warn('[LifeLedger][Auth] Remote logout unavailable; saved local session cleared');
      }
    } catch (error) {
      Alert.alert(translate("Sign out failed"), error?.message ||
        translate("The saved session could not be cleared securely. Please try again."));
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  };
  const ask = () => {
    console.info('[LifeLedger][Tap] Log out button');
    Alert.alert(translate("Sign out of LifeLedger?"), translate("End this session on this device?"), [
      { text:translate("Cancel"),style:'cancel' },
      { text:translate("Sign out"),style:'destructive',onPress:execute },
    ]);
  };
  return <View style={{marginTop:SPACE.xl,marginBottom:SPACE.xl}}>
    <ReliableActionButton label={label} variant="danger" disabled={busy} loading={busy} onPress={ask} />
  </View>;
}
