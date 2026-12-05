import React, { useState } from 'react';
import { Alert, Image, Text, View } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { supabase } from '../../lib/supabase';
import { useV2Theme } from '../design/ThemeProvider';
import { Badge } from '../components/Primitives';
import { Button } from '../components/Button';
import { FormField } from '../components/Forms';
import { ResidentFormStack, ResidentSelect } from '../components/ResidentFormControls';

const VEHICLE_TYPES = ['car', { value:'suv', label:'Sport utility vehicle' }, 'motorcycle', 'van', 'pickup', 'other'];
const OWNERSHIP = [
  { value:'resident', label:'Registered in my name' },
  { value:'authorized', label:'Registered to another person' },
  { value:'company', label:'Registered to a company' },
];
const VEHICLE_PHOTO = ['vehicle_photo', 'Photo of the vehicle showing the plate', 'Upload a clear JPG or PNG.'];
const VEHICLE_DOCUMENTS = [
  ['official_receipt', 'Vehicle Official Receipt (OR)'],
  ['registration_certificate', 'Vehicle Certificate of Registration (CR)'],
];
const RESIDENT_DOCUMENTS = [
  ['driver_license', 'Valid driver’s license of the owner or driver'],
  ['resident_id', 'Valid government-issued ID of the resident'],
  ['residency_proof', 'Proof of residency', 'A lot title, lease contract, or HOA membership record.'],
];
const OWNERSHIP_DOCUMENTS = {
  authorized: [['authorization_letter','Owner authorization letter'],['owner_id','Copy of the vehicle owner’s valid ID']],
  company: [['company_authorization','Company authorization or certificate']],
};
const EXTENSIONS = { 'image/jpeg':'jpg', 'image/png':'png', 'application/pdf':'pdf' };
const MAX_FILE_SIZE = 10 * 1024 * 1024;

function validFile(bytes, type) {
  if (bytes.length < 8 || bytes.length > MAX_FILE_SIZE) return false;
  if (type==='image/jpeg') return bytes[0]===255 && bytes[1]===216 && bytes[2]===255;
  if (type==='image/png') return [137,80,78,71,13,10,26,10].every((byte,index)=>bytes[index]===byte);
  return type==='application/pdf' && [37,80,68,70,45].every((byte,index)=>bytes[index]===byte);
}

export function VehicleApplication({ membership, vehicle, onSubmitted }) {
  const { colors, typography, spacing, radii } = useV2Theme();
  const [draft, setDraft] = useState(() => ({
    plate_number:vehicle?.plate_number||'', make:vehicle?.make||'', model:vehicle?.model||'',
    color:vehicle?.color||'', vehicle_type:vehicle?.vehicle_type||'car',
    registration_ownership:vehicle?.registration_ownership||'resident',
  }));
  const [batch, setBatch] = useState(null);
  const [files, setFiles] = useState({});
  const [photoPreview, setPhotoPreview] = useState(null);
  const [uploading, setUploading] = useState(null);
  const [sending, setSending] = useState(false);
  const [errorText, setErrorText] = useState('');
  const edit = (key,value) => setDraft(old=>({...old,[key]:value}));
  const vehicleDocuments = [...VEHICLE_DOCUMENTS, ...(OWNERSHIP_DOCUMENTS[draft.registration_ownership] || [])];
  const required = [VEHICLE_PHOTO, ...vehicleDocuments, ...RESIDENT_DOCUMENTS];
  const complete = required.every(([key])=>files[key]);
  const blocked = Boolean(uploading || sending);
  const validDetails = /^[A-Z0-9 -]{3,24}$/.test(draft.plate_number.trim().toUpperCase()) &&
    draft.make.trim().length>=2 && draft.model.trim().length>0 && draft.color.trim().length>=2;

  async function upload(key) {
    if (blocked) return;
    setUploading(key);
    setErrorText('');
    try {
      const types = key==='vehicle_photo'?['image/jpeg','image/png']:Object.keys(EXTENSIONS);
      const picked = await DocumentPicker.getDocumentAsync({type:types,copyToCacheDirectory:true});
      if (picked.canceled || !picked.assets?.length) return;
      const asset = picked.assets[0];
      if (!types.includes(asset.mimeType) || (asset.size && asset.size>MAX_FILE_SIZE))
        throw new Error('Choose a supported file up to 10 MB.');
      const bytes = await new File(asset.uri).bytes();
      if (!validFile(bytes,asset.mimeType)) throw new Error('The file contents do not match its type or exceed 10 MB.');

      let batchId = batch;
      if (!batchId) {
        const {data,error} = await supabase.rpc('hoa_begin_vehicle_evidence',{p_property:membership.property_id});
        if (error) throw error;
        batchId = data;
        setBatch(batchId);
      }
      const suffix = String(Date.now())+Math.random().toString(36).slice(2,10);
      const path = ['vehicle-application',membership.subdivision_id,membership.user_id,batchId,
        key+'-'+suffix+'.'+EXTENSIONS[asset.mimeType]].join('/');
      const { error } = await supabase.storage.from('hoa-private').upload(path,bytes,{contentType:asset.mimeType,upsert:false});
      if (error) throw error;
      setFiles(old=>({...old,[key]:path}));
      if (key==='vehicle_photo') setPhotoPreview(asset.uri);
    } catch (error) {
      setErrorText(error?.message || 'The document could not be uploaded.');
    } finally { setUploading(null); }
  }

  async function submit() {
    if (blocked||!validDetails||!complete||!batch) return;
    setSending(true);
    setErrorText('');
    try {
      const { error } = await supabase.rpc('hoa_submit_vehicle_application', {
        p_property:membership.property_id,p_vehicle:vehicle?.id||null,p_plate:draft.plate_number.trim(),
        p_type:draft.vehicle_type,p_make:draft.make.trim(),p_model:draft.model.trim(),p_color:draft.color.trim(),
        p_ownership:draft.registration_ownership,p_batch:batch,
        p_documents:Object.fromEntries(required.map(([key])=>[key,files[key]])),
      });
      if (error) throw error;
      setFiles({});
      setBatch(null);
      setPhotoPreview(null);
      if (!vehicle) setDraft(old=>({...old,plate_number:'',make:'',model:'',color:''}));
      await onSubmitted?.();
      Alert.alert('Vehicle application submitted','The HOA will review your vehicle details and private documents.');
    } catch (error) { setErrorText(error?.message || 'The application could not be submitted.'); }
    finally { setSending(false); }
  }

  function renderUpload([key,label,help], preview) {
    return <View key={key} style={{gap:spacing.sm,borderTopWidth:1,borderTopColor:colors.border,paddingTop:spacing.md}}>
      <Text style={[typography.label,{color:colors.text}]}>{label}</Text>
      {help?<Text style={[typography.caption,{color:colors.textSecondary}]}>{help}</Text>:null}
      {preview?<Image source={{uri:preview}} accessibilityLabel="Uploaded vehicle and plate photo" resizeMode="contain"
        style={{width:'100%',aspectRatio:16/9,backgroundColor:colors.surfaceAlt,borderRadius:radii.md}}/>:null}
      {files[key]?<Badge label="Uploaded" tone="success"/>:null}
      <Button title={files[key]?'Replace '+(key==='vehicle_photo'?'vehicle photo':label):'Upload '+label} variant="secondary"
        loading={uploading===key} disabled={blocked} onPress={()=>upload(key)}/>
    </View>;
  }

  return <ResidentFormStack>
    <Text accessibilityRole="header" style={[typography.sectionTitle,{color:colors.text}]}>Vehicle information</Text>
    <ResidentSelect label="Vehicle type" value={draft.vehicle_type} options={VEHICLE_TYPES}
      disabled={blocked} onChange={value=>edit('vehicle_type',value)}/>
    {[['plate_number','Plate number',24],['make','Make',80],['model','Model',80],['color','Color',40]].map(([key,label,maxLength])=>
      <FormField key={key} label={label} value={draft[key]} onChangeText={value=>edit(key,value)}
        editable={!blocked} maxLength={maxLength} autoCapitalize={key==='plate_number'?'characters':'words'}/>)}
    <ResidentSelect label="Registered owner" value={draft.registration_ownership} options={OWNERSHIP}
      disabled={blocked} onChange={value=>edit('registration_ownership',value)}/>
    {renderUpload(VEHICLE_PHOTO,photoPreview)}
    <Text accessibilityRole="header" style={[typography.sectionTitle,{color:colors.text}]}>Vehicle documents</Text>
    <Text style={[typography.body,{color:colors.textSecondary}]}>
      Upload JPG, PNG, or PDF files up to 10 MB each. Your documents are private and available to HOA reviewers after submission.
    </Text>
    {vehicleDocuments.map(document=>renderUpload(document))}
    <Text accessibilityRole="header" style={[typography.sectionTitle,{color:colors.text}]}>Resident documents</Text>
    {RESIDENT_DOCUMENTS.map(document=>renderUpload(document))}
    {errorText?<Text accessibilityRole="alert" style={[typography.body,{color:colors.status.danger.text}]}>{errorText}</Text>:null}
    <Button title={vehicle?'Resubmit for review':'Submit vehicle and sticker request'}
      loading={sending} disabled={blocked||!complete||!validDetails} onPress={submit}/>
  </ResidentFormStack>;
}
