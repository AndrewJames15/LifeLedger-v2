import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, Animated, AppState, Easing, Keyboard, Linking,
  Platform, StyleSheet, Text, View, Vibration,
} from 'react-native';
import { useIsFocused } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Haptics from 'expo-haptics';
import { StatusBar } from 'expo-status-bar';
import { adminColors } from '../../design/adminDesignTokens';
import {
  guardGateError, normalizePlate, recordGuardMovement, resolveGuardCredentials,
} from '../../hoa/guardCredentials';
import { translate } from '../../language';
import { BottomSheet, Button } from '../components';
import { FormField } from '../components/Forms';
import { useV2Theme } from '../design/ThemeProvider';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { useMembership } from '../services/MembershipProvider';
import { GuardScanMatches, GuardScanResult, ScanIconButton } from './GuardScanResult';

const CAMERA = { stage: 'camera' };
const CAMERA_COLORS = adminColors.dark;
const BARCODE_SETTINGS = { barcodeTypes: ['qr'] };
const CORNERS = [
  { top: 0, left: 0, borderTopWidth: 3, borderLeftWidth: 3, borderTopLeftRadius: 8 },
  { top: 0, right: 0, borderTopWidth: 3, borderRightWidth: 3, borderTopRightRadius: 8 },
  { bottom: 0, left: 0, borderBottomWidth: 3, borderLeftWidth: 3, borderBottomLeftRadius: 8 },
  { bottom: 0, right: 0, borderBottomWidth: 3, borderRightWidth: 3, borderBottomRightRadius: 8 },
];

function Viewfinder({ size, active, reduceMotion }) {
  const travel = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    travel.setValue(0);
    if (!active || reduceMotion || size < 1) return;
    const animation = Animated.loop(Animated.timing(travel, {
      toValue: 1, duration: 2100, easing: Easing.inOut(Easing.sin), useNativeDriver: true, isInteraction: false,
    }));
    animation.start();
    return () => animation.stop();
  }, [active, reduceMotion, size, travel]);
  if (size < 1) return null;
  return <View pointerEvents="none" importantForAccessibility="no-hide-descendants" style={StyleSheet.absoluteFill}>
    <View style={styles.shade}/>
    <View style={[styles.frameRow, { height: size }]}>
      <View style={styles.shade}/>
      <View style={{ width: size }}>
        {CORNERS.map((corner, index) => <View key={index} style={[styles.corner, corner]}/>)}
        {active ? <Animated.View style={[styles.scanLine, {
          transform: [{ translateY: reduceMotion ? size / 2 - 12 : travel.interpolate({ inputRange: [0, 1], outputRange: [0, size - 24] }) }],
        }]}/> : null}
      </View>
      <View style={styles.shade}/>
    </View>
    <View style={styles.shade}/>
  </View>;
}

function scanFeedback() {
  const feedback = Platform.OS === 'android'
    ? Haptics.performAndroidHapticsAsync(Haptics.AndroidHaptics.Confirm)
    : Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  feedback.catch(() => Vibration.vibrate(45));
}

export function GuardQuickScan({ navigation, route }) {
  const { active, allowed } = useMembership();
  const subdivisionId = active?.subdivision_id;
  const focused = useIsFocused();
  const reduceMotion = useReducedMotion();
  const insets = useSafeAreaInsets();
  const { spacing, typography } = useV2Theme();
  const [appState, setAppState] = useState(AppState.currentState ?? 'active');
  const [permission, requestPermission, getPermission] = useCameraPermissions();
  const [flow, setFlow] = useState(CAMERA);
  const [size, setSize] = useState(0);
  const [torch, setTorch] = useState(false);
  const [cameraError, setCameraError] = useState(false);
  const [manualCode, setManualCode] = useState('');
  const [recording, setRecording] = useState(false);
  const available = focused && allowed && !!subdivisionId && appState === 'active';
  const availability = useRef(available);
  const cameraReady = permission?.granted && !cameraError;
  const preview = available && cameraReady && flow.stage === 'camera';
  const canScan = useRef(preview);
  const request = useRef(null);
  const writeLock = useRef(false);
  const askedPermission = useRef(false);
  availability.current = available;
  canScan.current = preview;
  const scanRequest = route.params?.scanRequest;

  const rescan = useCallback(() => {
    if (writeLock.current) return;
    request.current = null;
    setManualCode('');
    setFlow(CAMERA);
  }, []);

  useEffect(() => {
    const listener = AppState.addEventListener('change', state => {
      if (state !== 'active') availability.current = false;
      setAppState(state);
      if (state === 'active') getPermission().catch(() => {});
    });
    return () => listener.remove();
  }, [getPermission]);

  useEffect(() => {
    rescan();
    setTorch(false);
    setCameraError(false);
    return () => { request.current = null; };
  }, [focused, scanRequest, subdivisionId, rescan]);

  const allowCamera = useCallback(async () => {
    try {
      await (permission?.canAskAgain ? requestPermission() : Linking.openSettings());
    } catch {
      setCameraError(true);
    }
  }, [permission?.canAskAgain, requestPermission]);

  useEffect(() => {
    if (!available || permission?.status !== 'undetermined' || askedPermission.current) return;
    askedPermission.current = true;
    void allowCamera();
  }, [available, allowCamera, permission?.status]);

  function showResult(result, query = '') {
    const registered = normalizePlate(result.data?.plate_number);
    const initialPlate = result.action === 'deliveryEntry' || normalizePlate(query) === registered ? registered : '';
    setFlow({ stage: 'result', result, initialPlate });
  }

  async function identify(value, manual = false) {
    if (!availability.current || (!manual && !canScan.current) || request.current || writeLock.current) return;
    const id = Symbol();
    request.current = id;
    if (manual) Keyboard.dismiss();
    setManualCode('');
    setFlow({ stage: 'checking' });
    const matches = await resolveGuardCredentials(subdivisionId, value, manual);
    if (request.current !== id) return;
    if (availability.current && !manual && matches.some(result => result.data || result.mapUrl)) scanFeedback();
    if (matches.length === 1) showResult(matches[0], manual ? value : '');
    else setFlow({ stage: 'matches', matches, query: value });
  }

  async function confirm(result, observedPlate, notes) {
    if (!availability.current || !request.current || writeLock.current) return;
    const id = request.current;
    writeLock.current = true;
    setRecording(true);
    let updated;
    try {
      if (result.action === 'openMap') await Linking.openURL(result.mapUrl);
      else await recordGuardMovement(result, observedPlate, notes);
      const status = result.action === 'truckExit' ? 'departed' : result.action === 'openMap' ? 'opened' : 'recorded';
      updated = { type: result.type, data: result.data, status };
    } catch (error) {
      const failure = result.action === 'openMap' ? {
        status: 'checkError', reason: 'Could not open the pickup map.',
      } : guardGateError(error, true);
      const status = failure.status === 'checkError' && result.action !== 'openMap' ? 'recordError' : failure.status;
      updated = { ...result, ...failure, status, action: undefined, token: undefined };
    } finally {
      writeLock.current = false;
      setRecording(false);
    }
    if (request.current === id) showResult(updated);
    else rescan();
  }

  return <View style={styles.screen} onLayout={({ nativeEvent: { layout } }) =>
    setSize(Math.max(0, Math.min(312, layout.width - 64, layout.height - 144)))}>
    {focused ? <StatusBar style="light"/> : null}
    {preview ? <CameraView facing="back" style={StyleSheet.absoluteFill} enableTorch={torch}
      barcodeScannerSettings={BARCODE_SETTINGS} onBarcodeScanned={({ data }) => { void identify(data); }}
      onMountError={() => { setCameraError(true); setTorch(false); }}/> : null}
    {cameraReady ? <Viewfinder size={size} active={preview} reduceMotion={reduceMotion}/> : null}
    <View style={[styles.toolbar, { top: insets.top + spacing.sm, left: insets.left + spacing.lg, right: insets.right + spacing.lg }]}>
      <ScanIconButton icon="close" label="Close scanner" colors={CAMERA_COLORS} onPress={() => {
        canScan.current = false;
        rescan();
        navigation.navigate('Inside');
      }}/>
      <View style={[styles.toolbarActions, { gap: spacing.sm }]}>
        <ScanIconButton icon={torch ? 'flashlight' : 'flashlight-off'} label={torch ? 'Turn off flashlight' : 'Turn on flashlight'}
          selected={torch} disabled={!preview} onPress={() => setTorch(value => !value)} colors={CAMERA_COLORS}/>
        <ScanIconButton icon="keyboard-outline" label="Enter code" colors={CAMERA_COLORS}
          disabled={flow.stage === 'checking'} onPress={() => {
            canScan.current = false;
            setFlow({ stage: 'manual' });
          }}/>
      </View>
    </View>
    {flow.stage === 'checking' ? <View style={styles.center} pointerEvents="none">
      <View style={[styles.progress, { gap: spacing.sm, padding: spacing.md }]} accessibilityRole="progressbar">
        <ActivityIndicator color={CAMERA_COLORS.accent}/>
        <Text accessibilityLiveRegion="polite" style={[typography.label, { color: CAMERA_COLORS.text }]}>
          {translate('Checking credential…')}
        </Text>
      </View>
    </View> : null}
    {permission && !cameraReady && flow.stage === 'camera' ? <View style={styles.center} pointerEvents="box-none">
      <View style={[styles.cameraNotice, { gap: spacing.md, marginHorizontal: spacing.lg, padding: spacing.lg }]}>
        <Text accessibilityRole="header" style={[typography.sectionTitle, styles.centeredText]}>
          {translate(cameraError ? 'Unable to open the camera' : 'Camera permission required')}
        </Text>
        <Button title={translate(cameraError ? 'Retry camera' : permission.canAskAgain ? 'Allow camera' : 'Open settings')}
          onPress={cameraError ? () => setCameraError(false) : allowCamera}/>
      </View>
    </View> : null}
    {focused && flow.stage === 'manual' ? <BottomSheet visible title={translate('Enter code')} onClose={rescan}
      animationType={reduceMotion ? 'none' : 'slide'}>
      <FormField label={translate('QR code, plate or pass number')} autoFocus autoCapitalize="none"
        autoCorrect={false} spellCheck={false} maxLength={160} returnKeyType="search" value={manualCode}
        onChangeText={setManualCode} onSubmitEditing={() => { if (manualCode.trim()) void identify(manualCode, true); }}/>
      <Button title={translate('Find credential')} disabled={!manualCode.trim()} onPress={() => identify(manualCode, true)}/>
    </BottomSheet> : null}
    {focused && flow.stage === 'matches' ? <GuardScanMatches matches={flow.matches} onChoose={result => showResult(result, flow.query)}
      onRescan={rescan} reduceMotion={reduceMotion}/> : null}
    {focused && flow.stage === 'result' ? <GuardScanResult result={flow.result} initialPlate={flow.initialPlate}
      busy={recording} reduceMotion={reduceMotion} onRescan={rescan} onConfirm={confirm}
      onIncident={() => {
        rescan();
        navigation.navigate('Incidents', { incidentRequest: Date.now() });
      }}/> : null}
  </View>;
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: CAMERA_COLORS.background },
  shade: { flex: 1, backgroundColor: 'rgba(0, 0, 0, 0.60)' },
  frameRow: { flexDirection: 'row' },
  corner: { position: 'absolute', width: 30, height: 30, borderColor: CAMERA_COLORS.text },
  scanLine: { position: 'absolute', top: 12, left: 12, right: 12, height: 2, backgroundColor: CAMERA_COLORS.accent },
  toolbar: { position: 'absolute', flexDirection: 'row', justifyContent: 'space-between', zIndex: 1 },
  toolbarActions: { flexDirection: 'row' },
  center: { ...StyleSheet.absoluteFillObject, justifyContent: 'center', alignItems: 'center' },
  progress: { flexDirection: 'row', alignItems: 'center', backgroundColor: CAMERA_COLORS.surface, borderRadius: 12 },
  cameraNotice: { backgroundColor: CAMERA_COLORS.surface, borderRadius: 16 },
  centeredText: { color: CAMERA_COLORS.text, textAlign: 'center' },
});
