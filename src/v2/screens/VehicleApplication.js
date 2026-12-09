import { translate } from '../../language';
import React, { useEffect, useRef, useState } from 'react';
import { AccessibilityInfo, Alert, Animated, Image, Keyboard, Text, View } from 'react-native';
import { usePreventRemove } from '@react-navigation/native';
import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { supabase } from '../../lib/supabase';
import { useV2Theme } from '../design/ThemeProvider';
import { Badge } from '../components/Primitives';
import { Button } from '../components/Button';
import { FormField } from '../components/Forms';
import { ResidentFormStack, ResidentSelect } from '../components/ResidentFormControls';

const VEHICLE_TYPES = ['car', { value: 'suv', label: 'Sport Utility Vehicle (SUV)' }, 'motorcycle', 'van', 'pickup', 'other'];
const OWNERSHIP = [
  { value: 'resident', label: 'Registered in my name', preserveLabel: true },
  { value: 'authorized', label: 'Registered to another person', preserveLabel: true },
  { value: 'company', label: 'Registered to a company', preserveLabel: true },
];
const VEHICLE_PHOTO = ['vehicle_photo', 'Vehicle Photo Showing the Plate Number', 'Vehicle Photo', 'A clear JPG or PNG up to 10 MB is required.'];
const VEHICLE_DOCUMENTS = [
  ['official_receipt', 'Vehicle Official Receipt (OR)', 'Official Receipt'],
  ['registration_certificate', 'Vehicle Certificate of Registration (CR)', 'Certificate of Registration'],
];
const RESIDENT_DOCUMENTS = [
  ['driver_license', 'Valid Driver’s License of the Owner or Driver', 'Driver’s License'],
  ['resident_id', 'Valid Government-Issued ID of the Resident', 'Resident ID'],
  ['residency_proof', 'Proof of Residency', 'Proof of Residency', 'For example, a lot title, lease contract, or HOA membership record.'],
];
const OWNERSHIP_DOCUMENTS = {
  authorized: [
    ['authorization_letter', 'Owner Authorization Letter', 'Authorization Letter'],
    ['owner_id', 'Copy of the Vehicle Owner’s Valid ID', 'Owner’s ID'],
  ],
  company: [['company_authorization', 'Company Authorization or Certificate', 'Company Authorization']],
};
const EXTENSIONS = { 'image/jpeg': 'jpg', 'image/png': 'png', 'application/pdf': 'pdf' };
const MAX_FILE_SIZE = 10 * 1024 * 1024;

function initialDraft(vehicle) {
  return {
    plate_number: vehicle?.plate_number || '', make: vehicle?.make || '', model: vehicle?.model || '',
    color: vehicle?.color || '', vehicle_type: vehicle?.vehicle_type || '',
    registration_ownership: vehicle?.registration_ownership || 'resident',
  };
}

function validFile(bytes, type) {
  if (bytes.length < 8 || bytes.length > MAX_FILE_SIZE) return false;
  if (type === 'image/jpeg') return bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255;
  if (type === 'image/png') return [137, 80, 78, 71, 13, 10, 26, 10].every((byte, index) => bytes[index] === byte);
  return type === 'application/pdf' && [37, 80, 68, 70, 45].every((byte, index) => bytes[index] === byte);
}

function VehicleStepProgress({ step }) {
  const { colors, radii, spacing, typography } = useV2Theme();
  const [fill] = useState(() => new Animated.Value(step / 2));
  const [reduceMotion, setReduceMotion] = useState(false);

  useEffect(() => {
    let mounted = true;
    AccessibilityInfo.isReduceMotionEnabled()
      .then(enabled => { if (mounted) setReduceMotion(enabled); })
      .catch(() => {});
    const subscription = AccessibilityInfo.addEventListener('reduceMotionChanged', setReduceMotion);
    return () => { mounted = false; subscription.remove(); };
  }, []);

  useEffect(() => {
    if (reduceMotion) {
      fill.setValue(step / 2);
      return;
    }
    const animation = Animated.timing(fill, { toValue: step / 2, duration: 240, useNativeDriver: false });
    animation.start();
    return () => animation.stop();
  }, [fill, reduceMotion, step]);

  const label = 'Step ' + step + ' of 2';
  const width = fill.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] });
  return <View accessible accessibilityRole="progressbar" accessibilityLabel={label}
    accessibilityValue={{ min: 0, max: 2, now: step }} style={{ gap: spacing.xs }}>
    <View style={{ height: spacing.sm, borderRadius: radii.pill, backgroundColor: colors.surfaceAlt, overflow: 'hidden' }}>
      <Animated.View style={{ width, height: '100%', borderRadius: radii.pill, backgroundColor: colors.brand }}/>
    </View>
    <Text style={[typography.caption, { color: colors.textSecondary, textAlign: 'center' }]}>{label}</Text>
  </View>;
}

export function VehicleApplication({ membership, vehicle, onSubmitted, onStepChange }) {
  const { colors, typography, spacing, radii } = useV2Theme();
  const [step, setStep] = useState(1);
  const [draft, setDraft] = useState(() => initialDraft(vehicle));
  const [batch, setBatch] = useState(null);
  const [files, setFiles] = useState({});
  const [uploading, setUploading] = useState(null);
  const [sending, setSending] = useState(false);
  const [failure, setFailure] = useState(null);
  const inFlight = useRef(false);
  const edit = (key, value) => setDraft(old => ({ ...old, [key]: value }));

  const previousType = vehicle?.vehicle_type;
  const hasPreviousType = VEHICLE_TYPES.some(option => (option.value || option) === previousType);
  const typeOptions = previousType && !hasPreviousType ? [...VEHICLE_TYPES, previousType] : VEHICLE_TYPES;
  const vehicleDocuments = [...VEHICLE_DOCUMENTS, ...(OWNERSHIP_DOCUMENTS[draft.registration_ownership] || [])];
  const required = [VEHICLE_PHOTO, ...vehicleDocuments, ...RESIDENT_DOCUMENTS];
  const blocked = Boolean(uploading || sending);
  const guidance = {
    plate_number: /^[A-Z0-9 -]{3,24}$/.test(draft.plate_number.trim().toUpperCase())
      ? '' : 'Enter 3 to 24 letters, numbers, spaces, or hyphens.',
    make: draft.make.trim().length >= 2 ? '' : 'Enter the vehicle make.',
    model: draft.model.trim() ? '' : 'Enter the vehicle model.',
    color: draft.color.trim().length >= 2 ? '' : 'Enter the vehicle color.',
  };
  const canContinue = Boolean(draft.vehicle_type && files.vehicle_photo && Object.values(guidance).every(message => !message));
  const canSubmit = Boolean(canContinue && batch && required.every(([key]) => files[key]));

  function showStep(next) {
    if (inFlight.current || (next === 2 && !canContinue)) return;
    Keyboard.dismiss();
    setFailure(null);
    setStep(next);
    onStepChange?.();
  }

  usePreventRemove(step === 2, () => showStep(1));

  async function upload(key) {
    if (inFlight.current) return;
    inFlight.current = true;
    setUploading(key);
    setFailure(null);
    try {
      const isVehiclePhoto = key === 'vehicle_photo';
      const types = isVehiclePhoto ? ['image/jpeg', 'image/png'] : Object.keys(EXTENSIONS);
      const picked = await DocumentPicker.getDocumentAsync({ type: types, copyToCacheDirectory: true });
      if (picked.canceled || !picked.assets?.length) return;
      const asset = picked.assets[0];
      if (!types.includes(asset.mimeType) || asset.size > MAX_FILE_SIZE) {
        throw new Error('Choose a supported file up to 10 MB.');
      }
      const bytes = await new File(asset.uri).bytes();
      if (!validFile(bytes, asset.mimeType)) throw new Error('The file contents do not match its type or exceed 10 MB.');

      let batchId = batch;
      if (!batchId) {
        const { data, error } = await supabase.rpc('hoa_begin_vehicle_evidence', { p_property: membership.property_id });
        if (error) throw error;
        batchId = data;
        setBatch(batchId);
      }
      const suffix = String(Date.now()) + Math.random().toString(36).slice(2, 10);
      const path = ['vehicle-application', membership.subdivision_id, membership.user_id, batchId,
        key + '-' + suffix + '.' + EXTENSIONS[asset.mimeType]].join('/');
      const { error } = await supabase.storage.from('hoa-private').upload(path, bytes, { contentType: asset.mimeType, upsert: false });
      if (error) throw error;
      setFiles(old => ({
        ...old, [key]: { path, name: asset.name, preview: isVehiclePhoto ? asset.uri : null },
      }));
    } catch (error) {
      setFailure({ key, message: error?.message || 'The document could not be uploaded.' });
    } finally {
      inFlight.current = false;
      setUploading(null);
    }
  }

  function removeFile(key) {
    if (inFlight.current) return;
    setFiles(old => {
      const next = { ...old };
      delete next[key];
      return next;
    });
    setFailure(null);
  }

  async function submit() {
    if (inFlight.current || !canSubmit) return;
    inFlight.current = true;
    setSending(true);
    setFailure(null);
    try {
      const { error } = await supabase.rpc('hoa_submit_vehicle_application', {
        p_property: membership.property_id, p_vehicle: vehicle?.id || null, p_plate: draft.plate_number.trim(),
        p_type: draft.vehicle_type, p_make: draft.make.trim(), p_model: draft.model.trim(), p_color: draft.color.trim(),
        p_ownership: draft.registration_ownership, p_batch: batch,
        p_documents: Object.fromEntries(required.map(([key]) => [key, files[key].path])),
      });
      if (error) throw error;
      setFiles({});
      setBatch(null);
      setStep(1);
      if (!vehicle) setDraft(initialDraft());
      await onSubmitted?.();
      Alert.alert(translate("Vehicle application submitted"), 'The HOA will review your vehicle details and private documents.');
    } catch (error) {
      setFailure({ message: error?.message || 'The application could not be submitted.' });
    } finally {
      inFlight.current = false;
      setSending(false);
    }
  }

  const caption = [typography.caption, { color: colors.textSecondary }];
  const heading = [typography.sectionTitle, { color: colors.text }];
  const errorStyle = [typography.caption, { color: colors.status.danger.text }];

  function renderVehicleField(key, label, maxLength) {
    const value = draft[key];
    return <FormField label={label} value={value} onChangeText={next => edit(key, next)}
      helper={!value ? guidance[key] : undefined} error={value ? guidance[key] : undefined}
      editable={!blocked} maxLength={maxLength} autoCapitalize={key === 'plate_number' ? 'characters' : 'words'}/>;
  }

  function renderUpload([key, label, actionLabel, help]) {
    const file = files[key];
    return <View key={key} style={{ gap: spacing.sm, borderTopWidth: 1, borderTopColor: colors.border, paddingTop: spacing.md }}>
      <Text style={[typography.label, { color: colors.text }]}>{label}</Text>
      {help ? <Text style={caption}>{help}</Text> : null}
      {file?.preview ? <Image source={{ uri: file.preview }} accessibilityLabel="Uploaded vehicle and plate photo" resizeMode="contain"
        style={{ width: 112, height: 84, backgroundColor: colors.surfaceAlt, borderRadius: radii.md }}/> : null}
      {file ? <>
        {file.name ? <Text numberOfLines={2} style={caption}>{file.name}</Text> : null}
        <Badge label={translate("Uploaded")} tone="success"/>
      </> : null}
      {failure?.key === key ? <Text accessibilityRole="alert" style={errorStyle}>{failure.message}</Text> : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.sm }}>
        <Button title={(file ? 'Replace ' : 'Upload ') + actionLabel} variant="secondary"
          style={{ flexGrow: 1, maxWidth: '100%' }} loading={uploading === key} disabled={blocked} onPress={() => upload(key)}/>
        {file ? <Button title={'Remove ' + actionLabel} variant="outline" style={{ flexGrow: 1, maxWidth: '100%' }}
          disabled={blocked} onPress={() => removeFile(key)}/> : null}
      </View>
    </View>;
  }

  return <ResidentFormStack>
    {step === 1 ? <>
      <Text accessibilityRole="header" style={heading}>{translate("Vehicle Information and Photo")}</Text>
      {renderVehicleField('plate_number', 'Plate Number', 24)}
      <View style={{ gap: spacing.xs }}>
        <ResidentSelect label={translate("Vehicle Type")} value={draft.vehicle_type} options={typeOptions}
          disabled={blocked} onChange={value => edit('vehicle_type', value)}/>
        {!draft.vehicle_type ? <Text style={caption}>{translate("Vehicle type is required.")}</Text> : null}
      </View>
      {renderVehicleField('make', 'Vehicle Make', 80)}
      {renderVehicleField('model', 'Vehicle Model', 80)}
      {renderVehicleField('color', 'Vehicle Color', 40)}
      {renderUpload(VEHICLE_PHOTO)}
      <Button title={translate("Next")} disabled={blocked || !canContinue} onPress={() => showStep(2)}/>
    </> : <>
      <Text accessibilityRole="header" style={heading}>{translate("Required Documents")}</Text>
      <Text style={[typography.body, { color: colors.textSecondary }]}>
        Upload JPG, PNG, or PDF files up to 10 MB each. HOA reviewers can open them after you submit.
      </Text>
      <View style={{ gap: spacing.xs }}>
        <ResidentSelect label={translate("Registered Owner")} value={draft.registration_ownership} options={OWNERSHIP}
          disabled={blocked} onChange={value => edit('registration_ownership', value)}/>
        <Text style={caption}>Choose the registered owner to see which documents you need.</Text>
      </View>
      <View style={{gap:spacing.md}}>
        <Text accessibilityRole="header" style={heading}>{translate("Vehicle Documents")}</Text>
        {vehicleDocuments.map(renderUpload)}
      </View>
      <View style={{gap:spacing.md}}>
        <Text accessibilityRole="header" style={heading}>{translate("Resident Documents")}</Text>
        {RESIDENT_DOCUMENTS.map(renderUpload)}
      </View>
      {failure && !failure.key ? <Text accessibilityRole="alert" style={errorStyle}>{failure.message}</Text> : null}
      <View style={{gap:spacing.md}}>
        <Button title={translate("Back")} variant="secondary" disabled={blocked} onPress={() => showStep(1)}/>
        <Button title={vehicle ? 'Resubmit Vehicle Sticker Request' : translate("Submit Vehicle Sticker Request")}
          loading={sending} disabled={blocked || !canSubmit} onPress={submit}/>
      </View>
    </>}
    <VehicleStepProgress step={step}/>
  </ResidentFormStack>;
}
