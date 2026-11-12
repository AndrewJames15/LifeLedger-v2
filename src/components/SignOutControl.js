/**
 * Common confirmation and sign-out button for Profile, Settings, and Security.
 * Uses the same useAuth signOut path as the HOA account menu.
 */
import React, { useRef, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { useAuth } from '../auth';
import { C, SPACE, TYPE } from '../theme';
import { ReliableActionButton } from './ReliableActionButton';

export function SignOutControl({ label = 'Log out' }) {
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
        Alert.alert('Signed out — notification warning',
          'This device could not unregister its HOA push token. Until you reconnect as that account and disable notifications, turn off LifeLedger notifications in device settings.');
      }
      if (result?.localOnly) {
        console.warn('[LifeLedger][Auth] Remote logout unavailable; saved local session cleared');
      }
    } catch (error) {
      Alert.alert('Sign out failed', error?.message ||
        'The saved session could not be cleared securely. Please try again.');
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  };
  const ask = () => {
    console.info('[LifeLedger][Tap] Log out button');
    Alert.alert('Sign out of LifeLedger?', 'End this session on this device?', [
      { text:'Cancel',style:'cancel' },
      { text:'Sign out',style:'destructive',onPress:execute },
    ]);
  };
  return <View style={{marginTop:SPACE.xl,marginBottom:SPACE.xl}}>
    <ReliableActionButton label={label} variant="danger" disabled={busy} loading={busy} onPress={ask} />
    <Text style={{color:C.muted,fontSize:TYPE.xs,marginTop:SPACE.sm}}>
      You can sign in again at any time. Signing out does not delete your saved finance or business records.
    </Text>
  </View>;
}
