// LifeLedger resident approval status UI patch — 2026-11-10
// LifeLedger resident guided verification patch — 2026-11-10
// LifeLedger UI polish (presentation-only), patch 2026-11-09
import { translate } from '../language';
import { liveStyleSheet, C, SPACE } from '../theme';
import { QuickStartCard } from '../uiPolish';
import { adminColors, adminRadii, adminSizing, adminTypography } from '../design/adminDesignTokens';
import {
  HOAButton as Button, HOACard as Card, HOAInput as Input, HOAHeading as Heading,
  HOAMuted as Muted, HOAStrong as StrongText, HOAStatus as StatusText,
  HOAEmpty, HOAStat, HOAOnlineOnlyNotice, useHOAConnectivity,
} from '../components/HOAAdminPrimitives';
import React, { useEffect, useRef, useState } from 'react';
import { View, Text as NativeText, ScrollView, TouchableOpacity, ActivityIndicator, Alert, StyleSheet, Share, Linking, Image } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useIsFocused } from '@react-navigation/native';
import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import QRCode from 'react-native-qrcode-svg';
import * as Notifications from 'expo-notifications';

// Foreground display; OS handles remote push when app is closed.
Notifications.setNotificationHandler({handleNotification:async()=>({
 shouldShowBanner:true,shouldShowList:true,shouldPlaySound:false,shouldSetBadge:false
})});
import { supabase } from '../lib/supabase';
import { ResidentVerificationForm, validateResidentAddress, validateResidentDetails } from './ResidentVerificationForm';
import { usePortalMode } from './portalState';
import { ResidentApprovalStatusScreen } from './ResidentApprovalStatusScreen';
import { ResidentCommunityRequests, ResidentPropertyLocation } from '../v2/screens/ResidentCommunity';
import { GuardShuttlePanel } from '../v2/screens/ShuttleScreen';
import { Screen, useScreenRefresh } from '../v2/components/Screen';
import { AppHeader } from '../components/AppHeader';
import { AnnouncementCard, CollectionCard, announcementReadAt, visibleAnnouncement, useAnnouncementClock } from '../v2/components/CommunityCards';
import { GuardNotices, OperationPhotoGallery } from '../v2/components/OperationMedia';
import { ResidentNotifications } from '../v2/screens/ResidentNotifications';
import { COMMUNITY_NAME, COMMUNITY_REGISTRY_NAME } from './community';
import { formatResidentDate, manilaDateKey, visitorValidity } from './residentDates';
import { collectionTimeLabel } from '../v2/services/collectionSchedule';
import { ResidentDateField, ResidentFormStack, ResidentSelect, SectionTabs, residentLabel } from '../v2/components/ResidentFormControls';
import { Button as FormButton } from '../v2/components/Button';
import { FormField } from '../v2/components/Forms';
import { FacilityReservations, FACILITY_FIELDS, BOOKING_FIELDS } from '../v2/screens/FacilityReservations';
import { VehicleApplication } from '../v2/screens/VehicleApplication';
import {
 ChargeEntry, loadPayMongoOption, loadServicePayMongoOptions, PayMongoCheckout, ReceiptHistory, ServiceFeePayment,
} from '../v2/screens/ResidentPayments';
import { residentChargeStatus } from './residentPayments';
import { downloadResidentStatement } from '../v2/services/residentReceiptDownload';


// Apply a semantic default to legacy bare Text nodes so HOA forms remain readable in dark mode.
const Text = ({style, ...props}) => <NativeText {...props} style={[{color:C.ink},style]}/>;

const styles = liveStyleSheet(() => StyleSheet.create({
  page: { flex:1, backgroundColor:C.bg, paddingHorizontal:SPACE.lg, paddingTop:SPACE.lg },
  card: { backgroundColor:C.card, borderColor:C.line, borderWidth:adminSizing.borderWidth,
    borderRadius:adminRadii.lg, padding:SPACE.lg, marginBottom:SPACE.lg },
  title: { ...adminTypography.pageTitle, color:C.ink, marginBottom:SPACE.lg },
  muted: { ...adminTypography.body, color:C.muted, marginVertical:SPACE.xs },
  line: { paddingVertical:SPACE.md, gap:SPACE.xs, borderBottomWidth:adminSizing.borderWidth, borderBottomColor:C.line },
}));
function CameraScanner({isOpen,onScan,onClose,onOpen,openLabel,cancelLabel,disabled}){
 const isFocused=useIsFocused();
 return isOpen&&isFocused?<View style={{gap:SPACE.sm}}>
  <CameraView style={{height:adminSizing.cameraPreviewHeight,borderRadius:adminRadii.md,overflow:'hidden'}} facing="back"
   barcodeScannerSettings={{barcodeTypes:['qr']}} onBarcodeScanned={({data})=>onScan(data)}/>
  <Button title={cancelLabel} onPress={onClose}/>
 </View>:<Button title={openLabel} onPress={onOpen} disabled={disabled}/>;
}
function report(error,title='HOA request failed'){
  const detail=String(error?.message||error||'Something went wrong.');
  const hint=/network|fetch|timeout|offline|connection/i.test(detail)
    ? 'Check your internet connection, then try again.'
    : /visitor qr format|invalid or revoked visitor credential|outside the allowed visit time|not within its authorized time window/i.test(detail)
    ? 'This visitor QR is invalid, revoked, expired, or outside its allowed time window. Ask the resident to issue a new pass.'
    : /visitor pass has already been used for entry/i.test(detail)
    ? 'This visitor QR has already been used for entry. Use the open visitor list to record the visitor exit.'
    : /permission denied|row.level security|not authorized|not allowed|forbidden/i.test(detail)
    ? 'Your account does not have access to this operation. Confirm your HOA membership or contact an administrator.'
    : null;
  Alert.alert(title,hint||detail);
}
function peso(value){return '₱'+Number(value||0).toFixed(2);}
function shortDate(value){return value?formatResidentDate(value):'—';}
const todayLocal = manilaDateKey;
const DAY_MS = 86400000;
const ANNOUNCEMENT_FIELDS = 'id,title,body,phase_id,published_at,expires_at,pinned,priority,hoa_announcement_reads(read_at)';
// Supabase performs authorization; this helper only propagates RPC errors.
async function callHoa(name,args){
 const {data,error}=await supabase.rpc(name,args);
 if(error)throw error;
 return data;
}
async function authenticatedUser(){const {data:{user},error}=await supabase.auth.getUser();if(error)throw error;if(!user)throw new Error('Sign in to your LifeLedger account first.');return user;}
async function privateUpload(kind,subdivisionId,userId,referenceId,document){
 const picked=await DocumentPicker.getDocumentAsync({copyToCacheDirectory:true,type:['image/jpeg','image/png','application/pdf']});
 if(picked.canceled||!picked.assets?.length)return null;
 const asset=picked.assets[0];
 const acceptable=['image/jpeg','image/png','application/pdf'];
 if(!acceptable.includes(asset.mimeType)||(asset.size&&asset.size>10*1024*1024))throw new Error('Choose a JPG, PNG or PDF file under 10 MB.');
 // Filename is server-independent and has no path supplied by the uploader.
 const extension=asset.mimeType==='application/pdf'?'pdf':asset.mimeType==='image/png'?'png':'jpg';
 const prefix=document?`${document.key}-`:'';
 const filename=`${prefix}${Date.now()}-${Math.random().toString(36).slice(2,12)}.${extension}`;
 const path=`${kind}/${subdivisionId}/${userId}/${referenceId}/${filename}`;
 const bytes=await new File(asset.uri).bytes();
 if(bytes.length>10*1024*1024)throw new Error('This file is larger than 10 MB.');
 const {error:uploadError}=await supabase.storage.from('hoa-private').upload(path,bytes,{contentType:asset.mimeType,upsert:false});
 if(uploadError)throw uploadError;
 const originalName=asset.name?.trim()||translate("Uploaded document");
 const displayName=document?`${document.title} - ${originalName}`:originalName;
 const {error:metaError}=await supabase.from('hoa_private_attachments').insert({
  subdivision_id:subdivisionId,uploader_id:userId,kind,reference_id:referenceId,
  object_path:path,display_name:displayName.slice(0,200)
 });
 if(metaError)throw new Error('File was uploaded but its record could not be saved. Contact HOA support. '+metaError.message);
 return originalName;
}

// Delivery/construction gate passes extend the existing visitor/vehicle system;
// all mutations are revalidated by audited Supabase RPCs (migration 027).
const DELIVERY_FORM = {
 purpose:'construction',plate_number:'',contractor_name:'',contact_person:'',contractor_contact:'',
 driver_name:'',driver_license:'',driver_contact:'',helpers:'0',trips_allowed:'1',
 valid_from:'',valid_until:'',declared_weight_kg:''
};
const DELIVERY_LINE = {material_id:'',quantity:'1',notes:''};
function HOADeliveryResidentPanel({membership,section,onHistory,onStepChange}){
 const [classes,setClasses]=useState([]),[materials,setMaterials]=useState([]),[passes,setPasses]=useState([]),[invoices,setInvoices]=useState([]);
 const [working,setWorking]=useState(false),[issued,setIssued]=useState(null),[form,setForm]=useState(DELIVERY_FORM);
 const [step,setStep]=useState(1);
 const [selectedClass,setSelectedClass]=useState(''),[lines,setLines]=useState([DELIVERY_LINE]);
 const [paymentDrafts,setPaymentDrafts]=useState({}),[payMongoOptions,setPayMongoOptions]=useState({});
 const update=(key,value)=>setForm(s=>({...s,[key]:value}));
 async function load(){
  if(!membership?.property_id||membership.status!=='active')return;
  const sid=membership.subdivision_id;
  const [c,m,p,i]=await Promise.all([
   supabase.from('hoa_delivery_vehicle_classes').select('id,name,active,allowed,fee_per_trip,deposit_amount,max_weight_kg').eq('subdivision_id',sid).order('name'),
   supabase.from('hoa_delivery_materials').select('id,name,default_unit,unit_weight_kg,active,prohibited').eq('subdivision_id',sid).order('name'),
   supabase.from('hoa_delivery_passes').select('id,pass_no,plate_number,purpose,status,payment_state,valid_from,valid_until,total_amount,review_note').eq('property_id',membership.property_id).order('created_at',{ascending:false}).limit(35),
   supabase.from('hoa_delivery_invoices').select('pass_id,status,receipt_no').eq('property_id',membership.property_id).limit(35)
  ]);
  for(const x of [c,m,p,i])if(x.error)throw x.error;
  const passRows=p.data||[];
  const options=await loadServicePayMongoOptions('delivery',passRows.filter(pass=>Number(pass.total_amount)>0).map(pass=>pass.id));
  if(options) setPayMongoOptions(options);
  setClasses(c.data||[]);setMaterials(m.data||[]);setPasses(passRows);setInvoices(i.data||[]);
 }
 useEffect(()=>{load().catch(e=>report(e,'Delivery passes unavailable'))},[membership?.id]);
 useScreenRefresh(()=>load().catch(e=>report(e,'Delivery passes unavailable')));
 async function run(fn){if(working)return;setWorking(true);try{await fn();await load();}catch(e){report(e,'Delivery gate pass');}finally{setWorking(false);}}
 function editLine(i,key,value){setLines(prev=>prev.map((x,j)=>j===i?{...x,[key]:value}:x));}
 const allowed=classes.filter(x=>x.active&&x.allowed),catalog=materials.filter(x=>x.active&&!x.prohibited);
 async function submit(){await run(async()=>{
  if(!allowed.some(item=>item.id===selectedClass)||!form.plate_number.trim())throw new Error('Choose a vehicle category and enter its plate number.');
  if(!lines.length||lines.some(line=>!catalog.some(item=>item.id===line.material_id)
    ||!Number.isFinite(Number(line.quantity))||Number(line.quantity)<=0)){
   throw new Error('Select a material and enter a positive quantity for each item.');
  }
  if(!form.valid_from||!form.valid_until||Date.parse(form.valid_until)<=Date.parse(form.valid_from)){
   throw new Error('Choose an entry window with an end after the start.');
  }
  const payload={...form,class_id:selectedClass,
   requester_name:membership.full_name||'Resident',requester_contact:membership.phone||form.contractor_contact,
   helpers:Number(form.helpers)||0,trips_allowed:Number(form.trips_allowed)||1};
  await callHoa('hoa_delivery_create_pass',{p_subdivision:membership.subdivision_id,p_property:membership.property_id,
   p_data:payload,p_materials:lines.map(l=>({...l,quantity:Number(l.quantity),unit:materials.find(m=>m.id===l.material_id)?.default_unit||'pcs'}))});
  setForm(DELIVERY_FORM);setLines([DELIVERY_LINE]);setSelectedClass('');setStep(1);onHistory?.();
  Alert.alert(translate("Gate pass requested"),'Follow the review and add supporting files under My Gate Passes.');
 });}
 async function qr(pass){await run(async()=>{
  const result=await callHoa('hoa_delivery_issue_qr',{p_pass:pass.id});setIssued({...result,id:pass.id});
  Alert.alert(translate("QR ready"),'Share the pass securely with your delivery driver. Creating a new pass code replaces the previous code.');
 });}
 function editPaymentDraft(id,changes){
  setPaymentDrafts(previous=>({...previous,[id]:{...previous[id],...changes}}));
 }
 async function claim(pass){await run(async()=>{
  const draft=paymentDrafts[pass.id];
  const reference=(draft?.reference||'').trim();
  if(reference.length<5)throw new Error('Enter a payment reference with at least five characters.');
  await callHoa('hoa_delivery_submit_payment',{p_pass:pass.id,p_method:draft?.method||'bank',p_reference:reference});
  editPaymentDraft(pass.id,{reference:''});Alert.alert(translate("Claim submitted"),'HOA must independently verify payment before gate entry.');
 });}
 async function upload(pass){await run(async()=>{
  const picked=await DocumentPicker.getDocumentAsync({type:['image/jpeg','image/png','application/pdf'],copyToCacheDirectory:true});
  if(picked.canceled||!picked.assets?.length)return;
  const asset=picked.assets[0],kind=['construction','renovation'].includes(pass.purpose)?'building_permit':'hoa_approval';
  const ext=asset.mimeType==='application/pdf'?'pdf':asset.mimeType==='image/png'?'png':asset.mimeType==='image/jpeg'?'jpg':null;
  if(!ext||asset.size>10*1024*1024)throw new Error('Use PDF/JPG/PNG up to 10 MB');
  const user=await authenticatedUser();const path=`delivery/${membership.subdivision_id}/${user.id}/${pass.id}/${Date.now()}-${Math.random().toString(16).slice(2)}.${ext}`;
  const bytes=await new File(asset.uri).bytes();
  const {error}=await supabase.storage.from('hoa-delivery').upload(path,bytes,{contentType:asset.mimeType,upsert:false});if(error)throw error;
  await callHoa('hoa_delivery_register_file',{p_pass:pass.id,p_kind:kind,p_path:path,p_filename:asset.name.slice(0,200)});
  Alert.alert(translate("Uploaded"),'HOA can review the permit or approval file privately.');
 });}
 if(!membership?.property_id||membership.status!=='active')return null;
 const vehicleClass=allowed.find(c=>c.id===selectedClass);
 const renderFields=fields=>fields.map(([key,label,keyboardType])=><Input key={key} label={label}
  value={form[key]} keyboardType={keyboardType} onChangeText={value=>update(key,value)}/>);
 return <>
 {(section==='delivery'||section==='all')&&<Card title={step===1?translate("Vehicle and purpose"):translate("Delivery details")}>
  {allowed.length===0?<HOAEmpty message="The HOA has not published any vehicle categories for gate passes."/>
   :step===1?<>
    <Muted>Step 1 of 2. Enter the vehicle details for the delivery or construction pass.</Muted>
    <ResidentSelect label={translate("Vehicle category")} value={selectedClass} onChange={setSelectedClass}
     options={allowed.map(c=>({value:c.id,label:c.name+' · '+peso(c.fee_per_trip)+' per trip'}))}/>
    {vehicleClass?<Muted>{translate("Deposit")} {peso(vehicleClass.deposit_amount)} · Maximum {vehicleClass.max_weight_kg} kilograms</Muted>:null}
    <Input label={translate("Plate number")} value={form.plate_number} autoCapitalize="characters" onChangeText={value=>update('plate_number',value)}/>
    <ResidentSelect label={translate("Purpose")} value={form.purpose} onChange={value=>update('purpose',value)}
     options={['construction','renovation','repair','furniture','moving','waste','other']}/>
    <Button title={translate("Continue")} disabled={!vehicleClass||!form.plate_number.trim()} onPress={()=>{setStep(2);onStepChange();}}/>
   </>:<>
    <Muted>Step 2 of 2. Add contacts, the delivery window, and the materials to bring in.</Muted>
    <Heading>{translate("Company and driver")}</Heading>
    {renderFields([
     ['contractor_name','Contractor or delivery company'],['contact_person','Company contact person'],
     ['contractor_contact','Company phone number','phone-pad'],['driver_name','Driver full name'],
     ['driver_license','Driver license number'],['driver_contact','Driver phone number','phone-pad'],
    ])}
    <Heading>{translate("Delivery window")}</Heading>
    <ResidentDateField label={translate("Window starts")} value={form.valid_from} onChange={value=>update('valid_from',value)}
     minDate={todayLocal()} maxDate={manilaDateKey(Date.now()+90*DAY_MS)} withTime/>
    <ResidentDateField label={translate("Window ends")} value={form.valid_until} onChange={value=>update('valid_until',value)}
     minDate={form.valid_from?manilaDateKey(form.valid_from):todayLocal()}
     maxDate={form.valid_from?manilaDateKey(Date.parse(form.valid_from)+14*DAY_MS):undefined} withTime/>
    {renderFields([['trips_allowed','Number of trips','number-pad'],['helpers','Number of helpers','number-pad'],
     ['declared_weight_kg','Declared weight in kilograms','decimal-pad']])}
    <Heading>{translate("Materials")}</Heading>
    {!catalog.length?<Muted>Ask the HOA office to publish permitted materials before requesting a pass.</Muted>:null}
    {lines.map((line,i)=><View key={i} style={styles.line}>
     <ResidentSelect label={'Material '+(i+1)} value={line.material_id}
      onChange={v=>editLine(i,'material_id',v)} options={catalog.map(m=>({value:m.id,label:m.name}))}/>
     <Input label={translate("Quantity")} value={line.quantity} onChangeText={v=>editLine(i,'quantity',v)} keyboardType="decimal-pad"/>
     <Input label={translate("Material notes (optional)")} value={line.notes} onChangeText={v=>editLine(i,'notes',v)}/>
     {lines.length>1?<Button title={translate("Remove material")} variant="secondary" disabled={working} onPress={()=>setLines(prev=>prev.filter((_,j)=>j!==i))}/>:null}
    </View>)}
    <Button title={translate("Add another material")} variant="secondary" disabled={working||lines.length>=50||!catalog.length}
     onPress={()=>setLines(prev=>[...prev,DELIVERY_LINE])}/>
    <Button title={translate("Submit gate pass request")} disabled={working||!catalog.length} onPress={submit}/>
    <Button title={translate("Back to vehicle and purpose")} variant="secondary" disabled={working} onPress={()=>{setStep(1);onStepChange();}}/>
   </>}
 </Card>}
 {(section==='deliveryHistory'||section==='all')&&<Card title={translate("My Gate Passes")}>
  {issued?.token?<View style={styles.line}>
   <Heading>{issued.pass_no} · {issued.plate}</Heading>
   <View style={{padding:SPACE.md,backgroundColor:adminColors.light.surface,alignItems:'center'}}><QRCode value={issued.token} size={adminSizing.qrCodeSize} ecl="M"/></View>
   <Button title={translate("Share delivery QR code")} onPress={()=>Share.share({message:`LifeLedger HOA delivery gate pass ${issued.pass_no}\n${issued.token}\nValid to ${issued.until}`}).catch(e=>report(e))}/>
   <Button title={translate("Hide this QR")} onPress={()=>setIssued(null)}/>
  </View>:null}
  {passes.map(pass=><View key={pass.id} style={styles.line}>
   <StrongText>{pass.pass_no} · {pass.plate_number} · {residentLabel(pass.status)}</StrongText>
   <Muted>{formatResidentDate(pass.valid_from,true)} – {formatResidentDate(pass.valid_until,true)}</Muted>
   <Muted>{translate("Charge:")} {peso(pass.total_amount)} · {residentLabel(pass.payment_state)}</Muted>
   {pass.review_note?<Muted>{translate("HOA note:")} {pass.review_note}</Muted>:null}
   <Button title="Upload construction permit / HOA approval" disabled={working} onPress={()=>upload(pass)}/>
   <ServiceFeePayment kind="delivery" id={pass.id} option={payMongoOptions[pass.id]} onRefresh={load} disabled={working}>
    {pass.status==='approved'&&pass.payment_state==='unpaid'?<>
     <ResidentSelect label={translate("Manual payment method")} value={paymentDrafts[pass.id]?.method||'bank'}
      onChange={method=>editPaymentDraft(pass.id,{method})}
      options={['cash',{value:'bank',label:'Bank transfer'},'gcash','maya']}/>
     <Input label={translate("Official payment reference")} value={paymentDrafts[pass.id]?.reference||''}
      onChangeText={reference=>editPaymentDraft(pass.id,{reference})}/>
     <Button title={translate("Submit payment reference")} disabled={working} onPress={()=>claim(pass)}/>
    </>:null}
   </ServiceFeePayment>
   {['verified','waived','account_approved'].includes(pass.payment_state)&&['approved','paid'].includes(pass.status)?
    <Button title={translate("Issue / reissue delivery QR")} disabled={working} onPress={()=>qr(pass)}/>:null}
   {invoices.find(i=>i.pass_id===pass.id)?.receipt_no?<Muted>{translate("Receipt:")} {invoices.find(i=>i.pass_id===pass.id).receipt_no}</Muted>:null}
  </View>)}
  {!passes.length?<HOAEmpty message="No delivery passes submitted for this household."/>:null}
 </Card>}
 </>;
}

function GuardCodeEntry({children,hasCode,title,onVerify,disabled,label='Enter code'}){
 const [manual,setManual]=useState(false);
 return <>
  <Button title={translate(manual?"Hide manual entry":label)} variant="secondary" onPress={()=>setManual(value=>!value)}/>
  {manual?children:null}
  {manual||hasCode?<Button title={title} disabled={disabled||!hasCode} onPress={onVerify}/>:null}
 </>;
}

function HOADeliveryGuardPanel({member,scanning,onOpenScanner,onCloseScanner,showLookup,showInside}){
 const [token,setToken]=useState(''),[observed,setObserved]=useState(''),[info,setInfo]=useState(null);
 const [inside,setInside]=useState([]),[working,setWorking]=useState(false),[entryNotes,setEntryNotes]=useState('');
 const [manualQuery,setManualQuery]=useState(''),[manualResults,setManualResults]=useState([]);
 const [searchOpen,setSearchOpen]=useState(false);
 async function refresh(){if(!member||!showInside)return;const rows=await callHoa('hoa_delivery_inside',{p_subdivision:member.subdivision_id});setInside(rows||[]);}
 useEffect(()=>{refresh().catch(e=>report(e,'Delivery gate records'))},[member?.subdivision_id,showInside]);
 useScreenRefresh(()=>refresh().catch(e=>report(e,'Delivery gate records')));
 async function run(fn){if(working)return;setWorking(true);try{await fn();await refresh();}catch(e){report(e,'Delivery gate verification');}finally{setWorking(false);}}
 async function verify(){await run(async()=>{const result=await callHoa('hoa_delivery_lookup',{p_token:token.trim()});
  setInfo(result);setObserved(result.plate);});}
 async function enter(){await run(async()=>{
  if(info?.state!=='allowed')throw new Error('A valid, paid, unused pass is required. Scan and verify again.');
  await callHoa('hoa_delivery_checkin',{p_token:token.trim(),p_observed_plate:observed.trim(),p_notes:entryNotes.trim()});
  Alert.alert(translate("Entry recorded"),'Verified truck entered. Security account and time were saved.');setToken('');setInfo(null);setEntryNotes('');
 });}
 async function leave(id){await run(async()=>{const note=await new Promise(resolve=>Alert.alert(translate("Confirm truck exit"),
  'Inspect the plate, materials and road condition. Record departure after the vehicle physically exits.',
  [{text:translate("Cancel"),onPress:()=>resolve(false),style:'cancel'},{text:'Record exit',onPress:()=>resolve(true)}]));
  if(!note)return;await callHoa('hoa_delivery_checkout',{p_trip:id,p_notes:'Vehicle physically departed',p_damage:null});
  Alert.alert(translate("Exit recorded"),'Inspection recorded. Administrator may reconcile any road/damage deposit.');
 });}
 async function manualSearch(){await run(async()=>{
  if(manualQuery.trim().length<3)throw new Error('Enter at least 3 plate or pass-number characters');
  const rows=await callHoa('hoa_delivery_guard_search',{p_subdivision:member.subdivision_id,p_query:manualQuery.trim()});
  setManualResults(rows||[]);
 });}
 async function manualEntry(pass){await run(async()=>{
  await callHoa('hoa_delivery_manual_checkin',{p_pass:pass.pass_id,p_observed_plate:observed.trim(),
   p_notes:'Manual ID and vehicle verification at security gate'});
  Alert.alert(translate("Manual entry recorded"),'A guard-authorized, audited trip was recorded.');
  setManualResults([]);setManualQuery('');setObserved('');
 });}
 if(!member||(!showLookup&&!showInside))return null;
 return <Card title={translate(showLookup?"Delivery and construction passes":"Delivery trucks inside now")}>
  {showLookup?<>
  <CameraScanner isOpen={scanning} onScan={data=>{onCloseScanner();setToken(data);setInfo(null);}}
   onClose={onCloseScanner} onOpen={onOpenScanner} disabled={working}
   openLabel={translate("Scan delivery QR")} cancelLabel={translate("Cancel scan")}/>
  <GuardCodeEntry hasCode={!!token.trim()} title={translate("Verify delivery pass")} disabled={working||scanning} onVerify={verify}>
   <Input label={translate("Pass code")} autoCapitalize="none" autoCorrect={false} placeholder="LLDEL-…" value={token}
    onChangeText={v=>{setToken(v);setInfo(null);}}/>
  </GuardCodeEntry>
  {info?<View style={styles.line}>
   <Heading>{info.pass_no} · {info.plate}</Heading>
   <StatusText>{info.state==='allowed'?'ALLOWED — check physical vehicle':'DENIED / NOT READY: '+info.state}</StatusText>
   <Muted>{info.vehicle_class} · Driver: {info.driver} · Company: {info.contractor}</Muted>
   <Muted>{translate("Valid")} {new Date(info.window_start).toLocaleString()} – {new Date(info.window_end).toLocaleString()}</Muted>
   <Muted>{translate("Trips used")} {info.trips_used} / {info.trips_allowed}</Muted>
   {(info.materials||[]).map((m,i)=><Muted key={i}>{translate("Cargo:")} {m.name} · {m.qty} {m.unit}</Muted>)}
   {info.state==='allowed'?<>
    <Input label={translate("Observed plate number")} value={observed} onChangeText={setObserved} autoCapitalize="characters"/>
    <Input label={translate("Inspection notes (optional)")} value={entryNotes} onChangeText={setEntryNotes}/>
    <Button title={translate("Record entry")} disabled={working} onPress={()=>Alert.alert(translate("Authorize entry?"),
     'Plate, driver, class and cargo must match this approved pass.',[
     {text:translate("Cancel"),style:'cancel'},{text:'Record entry',onPress:enter}])}/>
   </>:null}
  </View>:null}
  <Button title={translate(searchOpen?"Hide pass search":"Find pass by plate")} variant="secondary"
   onPress={()=>setSearchOpen(value=>!value)}/>
  {searchOpen?<>
  <Input label={translate("Plate or pass number")} value={manualQuery} onChangeText={v=>{setManualQuery(v);setManualResults([]);}}/>
  <Button title={translate("Find pass")} disabled={working||manualQuery.trim().length<3} onPress={manualSearch}/>
  {manualResults.map(pass=><View key={pass.pass_id} style={styles.line}>
   <StrongText>{pass.pass_no} · {pass.plate_number} · {pass.status}</StrongText>
   <Muted>{pass.vehicle_class} · Driver {pass.driver_name} · {pass.payment_state}</Muted>
   <Muted>{pass.trips_used} of {pass.trips_allowed} trips used · {new Date(pass.valid_from).toLocaleString()} to {new Date(pass.valid_until).toLocaleString()}</Muted>
   <Input label={translate("Observed plate (must match)")} value={observed} onChangeText={setObserved} autoCapitalize="characters"/>
   <Button title={translate("Record manual entry")} disabled={working||observed.trim().toUpperCase()!==pass.plate_number}
    onPress={()=>Alert.alert(translate("Manual authorization"),'Have you checked the physical plate, driver identity, cargo and permit?',[
     {text:translate("Cancel"),style:'cancel'},{text:'Authorize',onPress:()=>manualEntry(pass)}])}/>
  </View>)}
  </>:null}
  </>:null}
  {showInside?<>
  {showLookup?<Heading>{translate("Delivery trucks inside now")}</Heading>:null}
  {inside.map(t=><View key={t.trip_id} style={styles.line}>
   <StrongText>{t.plate_number} · {t.vehicle_class}</StrongText>
   <Muted>{t.pass_no} · Entered {new Date(t.entered_at).toLocaleString()}</Muted>
   <Button title={translate("Record EXIT after inspection")} disabled={working} onPress={()=>leave(t.trip_id)}/>
  </View>)}
  {!inside.length?<Muted>{translate("No delivery trucks currently inside.")}</Muted>:null}
  </>:null}
 </Card>;
}

export function HOAEntryScreen(){
 const choose=usePortalMode(s=>s.choose);
 return <ScrollView style={styles.page}><Text style={styles.title}>LifeLedger HOA</Text>
  <Muted>HOA resident and security services have their own sign-in experience. HOA permissions are always verified by the backend.</Muted>
  <Button title={translate("Open resident portal")} onPress={()=>choose('resident').catch(e=>report(e))}/>
  <Button title={translate("Open security guard portal")} onPress={()=>choose('guard').catch(e=>report(e))}/>
  <Muted>Your personal finance workspace remains separate from the HOA portal.</Muted>
 </ScrollView>;
}


// Optional manual bank/e-wallet QR for EXISTING HOA Dues charges. A receipt upload
// never settles a charge until the Admin verifies the external account independently.
function HOAOnlinePayNow({charge,membership,onRefresh}){
 const [open,setOpen]=useState(false),[working,setWorking]=useState(false),[methods,setMethods]=useState([]);
 const [methodId,setMethodId]=useState(''),[qrURL,setQrURL]=useState(null),[past,setPast]=useState(null);
 const [sender,setSender]=useState(''),[bankRef,setBankRef]=useState(''),[paidAt,setPaidAt]=useState('');
 const [proofs,setProofs]=useState([]),[errorText,setErrorText]=useState('');
 const method=methods.find(m=>m.id===methodId);
 const reference='HOA-'+String(charge.id).toUpperCase();
 async function load(){
  const [a,b]=await Promise.all([
   supabase.from('hoa_online_payment_methods').select('id,method_type,name,provider,account_name,account_number,qr_path,instructions,sort_order,min_amount,max_amount')
    .eq('subdivision_id',membership.subdivision_id).eq('active',true).is('archived_at',null).neq('method_type','cash').order('sort_order'),
   supabase.from('hoa_online_payment_submissions')
    .select('id,status,bank_reference,review_note,requested_amount,paid_amount,method_id,created_at')
    .eq('charge_id',charge.id).order('created_at',{ascending:false}).limit(1)
  ]);
  for(const r of [a,b])if(r.error)throw r.error;
  setMethods(a.data||[]);setPast(b.data?.[0]||null);
  setMethodId(old=>a.data?.some(x=>x.id===old)?old:a.data?.[0]?.id||'');
 }
 useEffect(()=>{if(open)load().catch(e=>setErrorText(e.message));},[open,charge.id]);
 useScreenRefresh(async()=>{
  if(open&&!working)await load().catch(e=>setErrorText(e.message));
 });
 useEffect(()=>{
  let current=true;
  setQrURL(null);
  if(!open||!method?.qr_path)return;
  supabase.storage.from('hoa-online-qr').createSignedUrl(method.qr_path,120).then(({data,error})=>{
    if(current&&data?.signedUrl&&!error)setQrURL(data.signedUrl);
  });
  return()=>{current=false;};
 },[open,methodId,method?.qr_path]);
 async function pickProof(){
  const picked=await DocumentPicker.getDocumentAsync({copyToCacheDirectory:true,multiple:true,
   type:['image/jpeg','image/png','application/pdf']});
  if(picked.canceled)return;
  const selected=picked.assets||[];
  if(selected.length>5||!selected.length)throw new Error('Select 1–5 receipts.');
  for(const f of selected)if(!['image/jpeg','image/png','application/pdf'].includes(f.mimeType)||
    !f.size||f.size>10*1024*1024)throw new Error('Each proof must be JPG, PNG or PDF, maximum 10 MB.');
  setProofs(selected);
 }
 async function uploadFiles(id){
  const user=await authenticatedUser();
  for(const f of proofs){
   const bytes=await new File(f.uri).bytes();
   if(bytes.length>10*1024*1024||bytes.length<8)throw new Error('Receipt file is invalid or too large');
   const mime=f.mimeType;
   const valid=mime==='image/jpeg'&&bytes[0]===255&&bytes[1]===216||
     mime==='image/png'&&bytes[0]===137&&bytes[1]===80&&bytes[2]===78&&bytes[3]===71||
     mime==='application/pdf'&&bytes[0]===37&&bytes[1]===80&&bytes[2]===68&&bytes[3]===70;
   if(!valid)throw new Error('The selected receipt content does not match its file type');
   const ext=mime==='application/pdf'?'pdf':mime==='image/png'?'png':'jpg';
   const path=`proof/${membership.subdivision_id}/${user.id}/${id}/${Date.now()}-${Math.random().toString(36).slice(2,14)}.${ext}`;
   const {error:uploadError}=await supabase.storage.from('hoa-online-proofs').upload(path,bytes,{contentType:mime,upsert:false});
   if(uploadError)throw uploadError;
   await callHoa('hoa_online_register_evidence',{p_submission:id,p_path:path,p_filename:f.name.slice(0,200),p_hash:null});
  }
 }
 async function submit(){
  if(working)return;setErrorText('');setWorking(true);
  try{
   if(proofs.length===0)throw new Error('Select a transfer receipt or screenshot first');
   let submissionId=past?.status==='draft_upload'||past?.status==='needs_resubmission'?past.id:null;
   if(!submissionId){
    if(!methodId)throw new Error('No official HOA payment method is active');
    if(!sender.trim()||!bankRef.trim())throw new Error('Enter the sender and payment reference.');
    if(!Number.isFinite(Date.parse(paidAt))||Date.parse(paidAt)>Date.now())throw new Error('Choose the date and time the payment was made.');
    submissionId=await callHoa('hoa_online_create_payment',{
      p_charge:charge.id,p_method:methodId,p_reference:bankRef.trim(),p_amount:Number(charge.amount),
      p_paid_at:paidAt,p_sender:sender.trim()
    });
    setPast({id:submissionId,status:'draft_upload'});
   }
   await uploadFiles(submissionId);
   await callHoa('hoa_online_finalize_payment',{p_submission:submissionId});
   setProofs([]);await load();await onRefresh?.();
   Alert.alert(translate("Proof submitted"),'Your HOA payment is pending independent verification. Keep the original transfer receipt.');
  }catch(err){setErrorText(err.message);Alert.alert(translate("Payment not completed"),err.message+'\nYou may retry without repeating a successful bank transfer.');}
  finally{setWorking(false);}
 }
 async function cancel(){
  if(!past||working)return;Alert.alert(translate("Cancel payment request?"),
   'This only cancels verification, not the transfer at your bank.',[
    {text:'Keep request',style:'cancel'},
    {text:translate("Cancel request"),style:'destructive',onPress:async()=>{
     setWorking(true);try{await callHoa('hoa_online_cancel_payment',{p_submission:past.id,p_reason:'Cancelled by resident after submitting'});await load();await onRefresh?.();}
     catch(e){report(e,'Unable to cancel');}finally{setWorking(false);}
    }}]);
 }
 const resubmission=past?.status==='needs_resubmission';
 const resumeDraft=past?.status==='draft_upload';
 const canSubmit=charge.status==='unpaid'||resumeDraft||resubmission;
 return <View style={{marginVertical:SPACE.sm}}>
  <Button title={open?translate("Close online payment"):'Pay Now — Official QR / bank transfer'} onPress={()=>setOpen(v=>!v)}/>
  {open?<View style={[styles.card,{padding:SPACE.lg,marginTop:SPACE.sm}]}>
    <StrongText>{peso(charge.amount)} · Due {shortDate(charge.due_date)}</StrongText>
    <Muted style={{color:C.muted}}>Only pay to the accounts shown here. HOA will never ask you to send money to another account.</Muted>
    <Muted>Use this unique invoice memo/reference in the transfer: {reference}</Muted>
    {past?<View style={styles.line}>
      <StatusText>{translate("Previous submission:")} {residentLabel(past.status)}</StatusText>
      {past.review_note?<Muted>{translate("Staff note:")} {past.review_note}</Muted>:null}
    </View>:null}
    {charge.status==='pending_verification'&&!resubmission&&!resumeDraft?<Muted>Your payment is under review. Do not transfer money a second time.</Muted>:null}
    {past?.status==='rejected'&&charge.status==='unpaid'?<Button
      title="Resubmit corrected receipt for the SAME transfer"
      disabled={working} onPress={async()=>{
        setWorking(true);try{
          await callHoa('hoa_online_reopen_rejected',{p_submission:past.id});await load();await onRefresh?.();
          Alert.alert(translate("Resubmission ready"),translate("Upload new evidence of the same bank transfer. Do not send the money again."));
        }catch(e){report(e,'Unable to reopen rejected proof');}finally{setWorking(false);}
      }}/>:null}
    {canSubmit?<>
      {!resumeDraft&&!resubmission?<>
        <Heading>{translate("Official payment destination")}</Heading>
        {methods.length?<ResidentSelect label={translate("Payment method")} value={methodId} onChange={setMethodId}
          options={methods.map(m=>({value:m.id,label:[m.name,m.provider].filter(Boolean).join(' · ')}))}/>
          :<Muted>No active online payment methods. Contact your HOA office.</Muted>}
        {method?<>
          <Text selectable style={{fontWeight:'700'}}>{method.account_name} · {method.account_number}</Text>
          <Button title="Share official payment account details" onPress={()=>Share.share({message:
            `HOA payment destination: ${method.name}\n${method.account_name}\n${method.account_number}\nInvoice memo: ${reference}`
          }).catch(e=>report(e))}/>
          <Muted>Provider: {method.provider||method.method_type}</Muted>
          {qrURL?<TouchableOpacity onPress={()=>Linking.openURL(qrURL)}>
            <Image accessibilityLabel={translate("Official HOA payment QR")} source={{uri:qrURL}}
              resizeMode="contain" style={{width:'100%',height:adminSizing.qrImageHeight,backgroundColor:adminColors.light.surface,borderRadius:adminRadii.md}}/>
            <Muted>Tap QR to enlarge or save with your phone.</Muted>
          </TouchableOpacity>:<View style={{height:adminSizing.emptyPreviewHeight,alignItems:'center',justifyContent:'center'}}>
            <Muted>QR unavailable. Use the written account details or ask the HOA office.</Muted>
          </View>}
          <Muted>{method.instructions||'Include the invoice memo with your transfer.'}</Muted>
        </>:null}
        <Input placeholder="Sender / bank account holder name" value={sender} onChangeText={setSender} maxLength={150}/>
        <Input placeholder="Bank / wallet transaction reference" value={bankRef} onChangeText={setBankRef} maxLength={120}/>
        <ResidentDateField label={translate("Payment date and time")} value={paidAt} onChange={setPaidAt} maxDate={todayLocal()} withTime/>
      </>:<Muted>Resume upload for your existing transfer. Do not send another payment.</Muted>}
      <Button title={'Choose receipt images/PDFs'+(proofs.length?` (${proofs.length} selected)`:'')} disabled={working} onPress={()=>pickProof().catch(e=>report(e))}/>
      {proofs.map((f,i)=><View key={i} style={{minHeight:adminSizing.mobileTouchTarget,marginVertical:SPACE.xs}}>
        <Muted>{f.name} · {((f.size||0)/1024).toFixed(0)} KB</Muted>
        {f.mimeType?.startsWith('image/')?<Image source={{uri:f.uri}}
          resizeMode="contain" style={{width:'100%',height:adminSizing.proofPreviewHeight,backgroundColor:adminColors.light.surface,borderRadius:adminRadii.sm}}/>:null}
      </View>)}
      <Button title={working?translate("Uploading receipt…"):resubmission?translate("Resubmit new receipt"):resumeDraft?translate("Complete pending receipt upload"):translate("Submit receipt for verification")}
        disabled={working||!proofs.length||(!methodId&&!resumeDraft&&!resubmission)} onPress={submit}/>
      {past&&['draft_upload','needs_resubmission'].includes(past.status)?
        <Button variant="danger" title={translate("Cancel payment request")} disabled={working} onPress={cancel}/>:null}
    </>:null}
    {past?.status==='pending'?<Button variant="danger" title={translate("Cancel pending verification")} disabled={working} onPress={cancel}/>:null}
    {errorText?<Text style={{color:C.danger,marginTop:SPACE.sm}}>{errorText}</Text>:null}
  </View>:null}
 </View>;
}

export function HOAResidentScreen({
 section='all', header=<AppHeader title={translate("HOA services")} subtitle={COMMUNITY_NAME} icon="business-outline"/>, announcementId, sectionTabs, onSelectSection, initialFacilityId,
}){
 const { online: hoaOnline, retry: retryHOAConnection } = useHOAConnectivity();
 const [loading,setLoading]=useState(true),[signedIn,setSignedIn]=useState(true),[working,setWorking]=useState(false),[membership,setMembership]=useState(null);
 const [propertyRecord,setPropertyRecord]=useState(null),[timeZone,setTimeZone]=useState(null);
 const [property,setProperty]=useState(''),[matchedAddress,setMatchedAddress]=useState(null),[address,setAddress]=useState({phase:'',block:'',lot:''}),[name,setName]=useState(''),[phone,setPhone]=useState('');
 const [announcements,setAnnouncements]=useState([]),[alerts,setAlerts]=useState([]),[schedules,setSchedules]=useState([]),[charges,setCharges]=useState([]),[feeTypes,setFeeTypes]=useState([]),[documents,setDocuments]=useState([]);
 const [requests,setRequests]=useState([]),[docType,setDocType]=useState(''),[purpose,setPurpose]=useState(''),[paymentRefs,setPaymentRefs]=useState({});
 const [payMongoOption,setPayMongoOption]=useState(null);
 const [stickerCheckoutOptions,setStickerCheckoutOptions]=useState({});
 const [documentCheckoutOptions,setDocumentCheckoutOptions]=useState({});
 const [attachments,setAttachments]=useState([]),[promptText,setPromptText]=useState({});
 const [issuedDocuments,setIssuedDocuments]=useState([]);
 const [visitorPasses,setVisitorPasses]=useState([]),[issuedVisitor,setIssuedVisitor]=useState(null);
 const [visitorName,setVisitorName]=useState(''),[visitorPurpose,setVisitorPurpose]=useState('Visit'),[visitorPlate,setVisitorPlate]=useState('');
 const [myVehicles,setMyVehicles]=useState([]),[myStickers,setMyStickers]=useState([]);
 const [electionNotices,setElectionNotices]=useState([]),[electionCandidates,setElectionCandidates]=useState([]),[pastOfficers,setPastOfficers]=useState([]);
 const [electionEligibility,setElectionEligibility]=useState({}),[practiceChoices,setPracticeChoices]=useState({});
 const [vehiclePaymentRefs,setVehiclePaymentRefs]=useState({}),[correctionId,setCorrectionId]=useState(null);
 const [receipts,setReceipts]=useState([]),[serviceTickets,setServiceTickets]=useState([]),[facilities,setFacilities]=useState([]),[bookings,setBookings]=useState([]);
 const [moreReceipts,setMoreReceipts]=useState(false),[loadingReceipts,setLoadingReceipts]=useState(false);
 const [inbox,setInbox]=useState([]),[markingAll,setMarkingAll]=useState(false);
 const announcementNow=useAnnouncementClock(section==='all'||section==='announcements');
 const [expandedAnnouncement,setExpandedAnnouncement]=useState(null);
 const openedLink=useRef(null);
 const serviceScroll=useRef(null);
 const [ticketCategory,setTicketCategory]=useState('repair'),[ticketTitle,setTicketTitle]=useState(''),[ticketDetails,setTicketDetails]=useState(''),[ticketLocation,setTicketLocation]=useState('');
 const [visitDate,setVisitDate]=useState(todayLocal),[visitDays,setVisitDays]=useState(1);
 const showsDues=section==='dues'||section==='all';
 const showsStickerFees=section==='vehiclesHistory'||section==='all';
 const showsDocumentFees=section==='documentsHistory'||section==='all';
 const prop=propertyRecord?.id===membership?.property_id ? propertyRecord : null;
 function scrollToTop(){serviceScroll.current?.scrollTo({y:0,animated:false});}
 useEffect(scrollToTop,[section]);
 function clearProtectedResidentData(){
  setIssuedDocuments([]);setMyVehicles([]);setMyStickers([]);setInbox([]);setAnnouncements([]);
  setElectionNotices([]);setElectionCandidates([]);setPastOfficers([]);
  setElectionEligibility({});setPracticeChoices({});
  setPayMongoOption(null);
  setStickerCheckoutOptions({});
  setDocumentCheckoutOptions({});
 }
 async function load({background=false}={}){if(!background)setLoading(true);try{
  const user=await authenticatedUser();setSignedIn(true);
  const ms=await supabase.from('hoa_memberships').select('id,subdivision_id,property_id,user_id,role,status,full_name')
   .eq('user_id',user.id).eq('role','resident').maybeSingle();
  if(ms.error)throw ms.error;
  const m=ms.data;
  setMembership(m);
  if(!m){clearProtectedResidentData();return;}
  if(m.status!=='active'){clearProtectedResidentData();
   const ea=await supabase.from('hoa_private_attachments').select('id,display_name,kind,reference_id,object_path')
    .eq('kind','residency').eq('reference_id',m.id).eq('subdivision_id',m.subdivision_id)
    .eq('uploader_id',user.id).order('uploaded_at',{ascending:false});
   if(ea.error)throw ea.error;setAttachments(ea.data||[]);return;
  }
  const [a,c,f,t,r,al,at,sch,vp,issued,vehicles,stickers,electionRows,candidateRows,officerRows,registeredProperty,subdivision,selectedAnnouncement]=await Promise.all([
   supabase.from('hoa_announcements').select(ANNOUNCEMENT_FIELDS).eq('subdivision_id',m.subdivision_id).order('pinned',{ascending:false}).order('published_at',{ascending:false}).limit(25),
   supabase.from('hoa_charges').select('id,fee_type_id,amount,due_date,status').eq('property_id',m.property_id).order('due_date',{ascending:true}),
   supabase.from('hoa_fee_types').select('id,name').eq('subdivision_id',m.subdivision_id),
   supabase.from('hoa_document_types').select('id,name,requirements,fee,active,template_path,template_filename').eq('subdivision_id',m.subdivision_id),
   supabase.from('hoa_document_requests').select('id,type_id,purpose,status,staff_note,created_at').eq('subdivision_id',m.subdivision_id).eq('resident_id',user.id).order('created_at',{ascending:false}).limit(40),
   supabase.from('hoa_collection_alerts').select('id,phase_id,event_type,title,body,created_at').eq('subdivision_id',m.subdivision_id).order('created_at',{ascending:false}).limit(20),
   supabase.from('hoa_private_attachments').select('id,kind,reference_id,display_name,object_path').eq('subdivision_id',m.subdivision_id).eq('uploader_id',user.id),
   supabase.from('hoa_collection_schedules').select('id,phase_id,day_of_week,scheduled_time').eq('subdivision_id',m.subdivision_id).eq('active',true),
   supabase.from('hoa_visitor_passes').select('id,visitor_name,purpose,vehicle_plate,valid_from,valid_until,status,created_at,hoa_visitor_entries(entered_at,exited_at)').eq('subdivision_id',m.subdivision_id).eq('resident_id',user.id).order('created_at',{ascending:false}).limit(30),
   supabase.from('hoa_issued_documents').select('request_id,object_path,filename,uploaded_at,released_at').eq('subdivision_id',m.subdivision_id).eq('resident_id',user.id).limit(40),
   supabase.from('hoa_vehicles').select('id,plate_number,vehicle_type,make,model,color,status,review_note,fee_amount,payment_status,registration_ownership,evidence_batch_id,created_at').eq('subdivision_id',m.subdivision_id).eq('resident_id',user.id).order('created_at',{ascending:false}).limit(40),
   supabase.from('hoa_vehicle_stickers').select('id,vehicle_id,serial,issued_at,expires_at,revoked_at').eq('subdivision_id',m.subdivision_id).order('issued_at',{ascending:false}).limit(100),
   supabase.from('hoa_elections').select('id,title,scheduled_on,description,status').eq('subdivision_id',m.subdivision_id).eq('status','announced').order('scheduled_on',{ascending:false}).limit(25),
   supabase.from('hoa_election_candidates').select('id,election_id,full_name,position,profile,status').eq('subdivision_id',m.subdivision_id).eq('status','qualified').limit(200),
   supabase.rpc('hoa_public_officer_directory',{p_subdivision:m.subdivision_id}),
   supabase.from('hoa_properties').select('id,block,lot,subdivision_id,phase_id').eq('id',m.property_id).maybeSingle(),
   supabase.from('hoa_subdivisions').select('timezone').eq('id',m.subdivision_id).maybeSingle(),
   announcementId ? supabase.from('hoa_announcements').select(ANNOUNCEMENT_FIELDS)
     .eq('subdivision_id',m.subdivision_id).eq('id',announcementId).maybeSingle() : null,
  ]);
  for(const result of [a,c,f,t,r,al,at,sch,vp,issued,vehicles,stickers,electionRows,candidateRows,officerRows,registeredProperty,subdivision,selectedAnnouncement])if(result?.error)throw result.error;
  setPropertyRecord(registeredProperty.data);
  setTimeZone(subdivision.data?.timezone);
  const selected=selectedAnnouncement?.data;
  const announcementRows=selected?[selected,...(a.data||[]).filter(row=>row.id!==selected.id)]:a.data||[];
  setAnnouncements(previous=>{
   const saved=new Map(previous.map(row=>[row.id,announcementReadAt(row)]));
   return announcementRows.map(row=>saved.get(row.id)&&!announcementReadAt(row)
    ? {...row,hoa_announcement_reads:[{read_at:saved.get(row.id)}]} : row);
  });
  setCharges(c.data||[]);setFeeTypes(f.data||[]);setDocuments(t.data||[]);
  setRequests(r.data||[]);setAlerts(al.data||[]);setAttachments(at.data||[]);setSchedules(sch.data||[]);setVisitorPasses(vp.data||[]);setIssuedDocuments(issued.data||[]);setMyVehicles(vehicles.data||[]);setMyStickers(stickers.data||[]);
  setElectionNotices(electionRows.data||[]);setElectionCandidates(candidateRows.data||[]);setPastOfficers(officerRows.data||[]);
  // Only the signed-in resident's own voter status is exposed by this RPC.
  // No ballots are ever submitted or stored by the preview below.
  const eligibilityResults=await Promise.all((electionRows.data||[]).map(async e=>{
   const data=await callHoa('hoa_my_election_eligibility',{p_election:e.id});return [e.id,data];
  }));
  setElectionEligibility(Object.fromEntries(eligibilityResults));
  const [rec,tickets,facilityRows,bookingRows,notificationRows,paymentOption,stickerOptions,documentOptions]=await Promise.all([
   m.property_id ? supabase.rpc('hoa_resident_payment_history',{p_property:m.property_id}):{data:[]},
   supabase.from('hoa_service_tickets').select('id,category,title,details,location_details,status,priority,staff_note,created_at').eq('subdivision_id',m.subdivision_id).eq('resident_id',user.id).order('created_at',{ascending:false}).limit(50),
   supabase.from('hoa_facilities').select(FACILITY_FIELDS).eq('subdivision_id',m.subdivision_id).order('name'),
   supabase.from('hoa_facility_bookings').select(BOOKING_FIELDS).eq('subdivision_id',m.subdivision_id).eq('resident_id',user.id).order('created_at',{ascending:false}).limit(50),
   supabase.from('hoa_notification_inbox').select('id,category,source_id,title,body,read_at,created_at').eq('subdivision_id',m.subdivision_id).eq('user_id',user.id).order('created_at',{ascending:false}).limit(70),
   showsDues ? loadPayMongoOption() : null,
   showsStickerFees ? loadServicePayMongoOptions('vehicle',(vehicles.data||[]).filter(v=>Number(v.fee_amount)>0).map(v=>v.id)) : {},
   showsDocumentFees ? loadServicePayMongoOptions('document',(r.data||[]).map(request=>request.id)) : {},
  ]);
  for(const x of [rec,tickets,facilityRows,bookingRows,notificationRows])if(x.error)throw x.error;
  setReceipts(rec.data||[]);setMoreReceipts(rec.data?.length===50);setServiceTickets(tickets.data||[]);setFacilities(facilityRows.data||[]);setBookings(bookingRows.data||[]);
  setPayMongoOption(paymentOption);
  if(stickerOptions) setStickerCheckoutOptions(stickerOptions);
  if(documentOptions) setDocumentCheckoutOptions(documentOptions);
  setInbox(previous=>{
   const saved=new Map(previous.map(row=>[row.id,row.read_at]));
   return (notificationRows.data||[]).map(row=>({...row,read_at:row.read_at||saved.get(row.id)||null}));
  });
  const available=(t.data||[]).filter(x=>x.active);
  setDocType(old=>available.some(x=>x.id===old)?old:(available[0]?.id||''));
 }catch(e){if(String(e.message).includes('Sign in'))setSignedIn(false);report(e,'Unable to load resident services');}finally{setLoading(false);}}
 useEffect(()=>{if(hoaOnline === true) load()},[hoaOnline,announcementId,showsDues,showsStickerFees,showsDocumentFees]);
 async function run(fn,{reload=true}={}){
  if(working)return;
  setWorking(true);
  try{await fn();if(reload)await load({background:true});}
  catch(e){report(e);}finally{setWorking(false);}
 }
 function updateAddress(field,value){setAddress(prev=>({...prev,[field]:value}));setProperty('');setMatchedAddress(null);}
 async function findAddress(){
  if(working)return;
  setWorking(true);
  try{
   const addressProblem=validateResidentAddress(address);
   if(addressProblem)throw new Error(addressProblem);
   const data=await callHoa('hoa_find_property_for_application',{
    p_subdivision_name:COMMUNITY_REGISTRY_NAME,p_phase_name:address.phase.trim(),
    p_block:address.block.trim(),p_lot:address.lot.trim()
   });
   if(!data?.property_id)throw new Error(data?.reason==='ambiguous'?'More than one property matches this address. Confirm your registered phase, block, and lot with the HOA office.':'Registered property not found. Confirm your address with the HOA office.');
   setProperty(data.property_id);
   setMatchedAddress(data);
  }catch(e){report(e,'Unable to verify address');}finally{setWorking(false);}
 }
 async function apply(){await run(async()=>{
  if(!property||!matchedAddress)throw new Error('Verify your registered address first.');
  const detailsProblem=validateResidentDetails(name,phone);
  if(detailsProblem)throw new Error(detailsProblem);
  await callHoa('hoa_apply_resident',{p_property:property,p_name:name.trim(),p_phone:phone.trim()});
 });}
 async function uploadEvidence(m,document){await run(async()=>{
  const user=await authenticatedUser();const file=await privateUpload('residency',m.subdivision_id,user.id,m.id,document);
  if(file)Alert.alert(translate("Evidence uploaded"),`${file} was added for private HOA verification.`);
 });}
 async function requestDocument(){await run(async()=>{
  if(!docType||purpose.trim().length<5)throw new Error('Choose a document and explain your purpose (at least 5 characters).');
  await callHoa('hoa_request_document',{p_type:docType,p_purpose:purpose.trim()});setPurpose('');onSelectSection?.('documentsHistory');Alert.alert(translate("Document requested"),translate("You can attach supporting files under My Document Requests."));
 });}
 async function openDocumentTypePdf(type){await run(async()=>{
  if(!type?.active||!type.template_path)throw new Error('There is no PDF form available for this document.');
  const {data,error}=await supabase.storage.from('hoa-document-templates').createSignedUrl(type.template_path,90);
  if(error)throw error;
  await Linking.openURL(data.signedUrl);
 });}
 async function openIssuedDocumentPdf(file){await run(async()=>{
  if(!file?.object_path||!file.released_at)throw new Error('The requested document has not been released yet.');
  const {data,error}=await supabase.storage.from('hoa-issued-documents').createSignedUrl(file.object_path,60);
  if(error)throw error;
  await Linking.openURL(data.signedUrl);
 });}
 async function uploadDocument(r){await run(async()=>{
  const user=await authenticatedUser();const file=await privateUpload('document',membership.subdivision_id,user.id,r.id);
  if(file)Alert.alert(translate("Document attached"),file);
 });}
 async function createTicket(){await run(async()=>{
  if(!membership?.property_id)throw new Error('A verified address is required.');
  await callHoa('hoa_create_service_ticket',{p_property:membership.property_id,p_category:ticketCategory,p_title:ticketTitle.trim(),p_details:ticketDetails.trim(),p_location:ticketLocation.trim()});setTicketTitle('');setTicketDetails('');setTicketLocation('');onSelectSection?.('requestsHistory');Alert.alert(translate("Request sent"),translate("Follow the HOA review under My Service Requests."));
 });}
 async function loadOlderReceipts(){
  if(loadingReceipts||!membership?.property_id)return;
  setLoadingReceipts(true);
  try{
   const page=await callHoa('hoa_resident_payment_history',{p_property:membership.property_id,p_offset:receipts.length});
   setReceipts(rows=>{
    const seen=new Set(rows.map(row=>row.id));
    return [...rows,...(page||[]).filter(row=>!seen.has(row.id))];
   });
   setMoreReceipts(page?.length===50);
  }catch(error){report(error,'Unable to load older payments');}
  finally{setLoadingReceipts(false);}
 }
 async function markResidentUpdates({notice,announcement}={}){
  if(!membership?.subdivision_id)return;
  const all=!notice&&!announcement;
  if(all&&markingAll)return;
  if(all)setMarkingAll(true);
  // Preserve the snapshot at the start of Mark All so items arriving
  // while the request is in flight retain their own unread state.
  const knownNotices=all?new Set(inbox.map(row=>row.id)):null;
  const knownAnnouncements=all?new Set(announcements.map(row=>row.id)):null;
  const announcementId=announcement?.id||(notice?.category==='announcement'?notice.source_id:null);
  try{
   await callHoa('hoa_mark_resident_updates_read',{
    p_subdivision:membership.subdivision_id,p_notification:notice?.id||null,p_announcement:announcement?.id||null
   });
   const readAt=new Date().toISOString();
   setInbox(rows=>rows.map(row=>!row.read_at&&(
    knownNotices?.has(row.id)||row.id===notice?.id
     ||(announcementId&&row.category==='announcement'&&row.source_id===announcementId)
   )?{...row,read_at:readAt}:row));
   setAnnouncements(rows=>rows.map(row=>!announcementReadAt(row)&&(
    knownAnnouncements?.has(row.id)||row.id===announcementId
   )?{...row,hoa_announcement_reads:[{read_at:readAt}]}:row));
  }catch(e){report(e,'Unable to mark updates as read');}
  finally{if(all)setMarkingAll(false);}
 }
 function openAnnouncement(row){
  if(!visibleAnnouncement(row))return;
  setExpandedAnnouncement(row.id);
  if(!announcementReadAt(row))markResidentUpdates({announcement:row});
 }
 useEffect(()=>{
  if(!announcementId||section!=='announcements'){openedLink.current=null;return;}
  if(loading||openedLink.current===announcementId)return;
  const row=announcements.find(item=>item.id===announcementId&&(!item.phase_id||item.phase_id===prop?.phase_id));
  if(row){
   openedLink.current=announcementId;
   openAnnouncement(row);
  }
 },[announcementId,announcements,loading,prop?.phase_id,section]);
 async function submitPayment(c){await run(async()=>{
  const ref=(paymentRefs[c.id]||'').trim();if(ref.length<5)throw new Error('Enter a valid bank/cash payment reference.');
  await callHoa('hoa_submit_payment_claim',{p_charge:c.id,p_reference:ref});setPaymentRefs(prev=>({...prev,[c.id]:''}));
  Alert.alert(translate("Payment submitted"),translate("Your payment is pending independent verification by HOA staff."));
 });}
 async function uploadCommunityEvidence(requestId){
  const user=await authenticatedUser();
  return privateUpload('community_request',membership.subdivision_id,user.id,requestId);
 }
 async function uploadVehicleProof(v){await run(async()=>{
  const user=await authenticatedUser();
  const file=await privateUpload('vehicle',membership.subdivision_id,user.id,v.id);
  if(file)Alert.alert(translate("Proof uploaded"),`${file} is stored privately for HOA reviewers.`);
 });}
 async function submitVehiclePayment(v){await run(async()=>{
  const reference=(vehiclePaymentRefs[v.id]||'').trim();
  if(reference.length<5)throw new Error('Provide a valid payment reference (5 or more characters).');
  await callHoa('hoa_submit_vehicle_payment',{p_vehicle:v.id,p_reference:reference});
  setVehiclePaymentRefs(old=>({...old,[v.id]:''}));
  Alert.alert(translate("Payment reference submitted"),translate("The HOA must independently confirm receipt before issuing a sticker."));
 });}
 async function issueVisitor(){await run(async()=>{
  if(!membership?.id || membership.status!=='active')throw new Error('Verified resident access is required.');
  const {validFrom,validUntil}=visitorValidity(visitDate,visitDays);
  const data=await callHoa('hoa_issue_visitor_pass',{
   p_membership:membership.id,p_visitor_name:visitorName.trim(),p_purpose:visitorPurpose.trim(),
   p_vehicle_plate:visitorPlate.trim(),p_valid_from:validFrom,p_valid_until:validUntil
  });
  setIssuedVisitor(data);setVisitorName('');setVisitorPlate('');
  Alert.alert(translate("Visitor QR created"),translate("Show this QR or share the pass code with your visitor now. The private QR cannot be recovered later."));
 });}
 async function revokeVisitor(pass){await run(async()=>{
  await callHoa('hoa_revoke_visitor_pass',{p_pass:pass.id});
  if(issuedVisitor?.id===pass.id)setIssuedVisitor(null);
  Alert.alert(translate("QR revoked"),translate("This visitor pass will no longer authorize new entry."));
 });}
 async function shareVisitor(){if(!issuedVisitor?.qr_token)return;
  try{await Share.share({message:`LifeLedger HOA Visitor Pass for ${issuedVisitor.visitor_name}\nValid: ${formatResidentDate(issuedVisitor.valid_from,true)} – ${formatResidentDate(issuedVisitor.valid_until,true)}\nShow this one-time visitor QR/code to subdivision security:\n${issuedVisitor.qr_token}`});}
  catch(e){report(e,'Unable to share visitor pass');}}
 if(hoaOnline !== true) return <Screen header={header} onRefresh={retryHOAConnection}>
  <HOAOnlineOnlyNotice online={hoaOnline} onRetry={retryHOAConnection}/>
 </Screen>;
 if(loading)return <Screen header={header}><ActivityIndicator size="large"/><Muted>{translate("Loading HOA records…")}</Muted></Screen>;
 if(signedIn && membership && membership.status !== 'active') {
  // HOA approval is read from the existing protected membership query on each load.
  // No unapproved resident services are mounted here.
  return <ResidentApprovalStatusScreen
   header={header}
   membership={membership}
   attachments={attachments}
   working={working}
   onUploadEvidence={document => uploadEvidence(membership,document)}
   onCommunityUpload={uploadCommunityEvidence}
   onRefresh={()=>load({background:true})}
  />;
 }
 const visibleAnnouncements=announcements.filter(row=>visibleAnnouncement(row,announcementNow)&&(!row.phase_id||row.phase_id===prop?.phase_id));
 const phaseSchedules=schedules.filter(row=>row.phase_id===prop?.phase_id);
 const phaseAlerts=alerts.filter(row=>row.phase_id===prop?.phase_id);
 return <Screen header={header} scrollRef={serviceScroll} onRefresh={()=>load({background:true})} refreshDisabled={working} contentStyle={{gap:0}}>
 {(section==='all'||section==='home') && signedIn ? <QuickStartCard context={membership?.status==='active'?'resident-active':'resident-application'}
  title={membership?.status==='active'?translate("Make the most of HOA services"):translate("Apply for HOA access")}
  steps={membership?.status==='active'
   ? ['Review HOA announcements and collection schedules.', 'Check dues and payment instructions before paying.', 'Request documents, passes, or facilities as needed.']
   : ['Find your registered phase, block, and lot.', 'Submit your residency application with accurate details.', translate("Upload a photo ID and proof of residency for HOA review.")]} /> : null}
 {!signedIn?<Card title={translate("LifeLedger sign-in required")}><Muted>Sign in with a confirmed Supabase/LifeLedger account before applying for an HOA membership.</Muted></Card>:<>
 {!membership?<Card title={translate("Verify your residency")}
  help={`Use your registered address in ${COMMUNITY_NAME}. HOA staff review your application.`}>
  <ResidentVerificationForm
    address={address} updateAddress={updateAddress} matchedAddress={matchedAddress}
    working={working} findAddress={findAddress} property={property}
    name={name} setName={setName} phone={phone} setPhone={setPhone}
    submitApplication={apply}
  />
 </Card>:<>
  {sectionTabs&&onSelectSection?<SectionTabs choices={sectionTabs.map(([id,label])=>[id,translate(label)])} value={section} onChange={onSelectSection} style={{marginBottom:SPACE.lg}}/>:null}
  {(section==='all' || section==='home') && (<Card title={translate("HOA home")}><Muted>{translate("Welcome,")} {membership.full_name||'resident'} · Block {prop?.block||'—'}, Lot {prop?.lot||'—'}</Muted>
   <View style={{flexDirection:'row',flexWrap:'wrap',gap:SPACE.sm,marginVertical:SPACE.md}}>
    <HOAStat label={translate("Unpaid dues")} value={charges.filter(c=>c.status==='unpaid').length}/>
    <HOAStat label={translate("Open requests")} value={requests.filter(r=>!['released','rejected','cancelled'].includes(r.status)).length}/>
    <HOAStat label={translate("Unread notifications")} value={inbox.filter(n=>!n.read_at).length}/>
   </View>
   <Muted>Collection and HOA updates appear in the app. Manage phone alerts in Settings.</Muted></Card>)}
  {(section==='all' || section==='elections') && (<Card title="Election Notices and Candidates">
   <Muted>Election announcements and candidates are for information only. Official electronic voting is not activated; follow your HOA's authorized election process and notices.</Muted>
   {electionNotices.length?electionNotices.map(e=><View key={e.id} style={styles.line}>
    <StrongText>{e.title} · {shortDate(e.scheduled_on)}</StrongText>
    {e.description?<Muted>{e.description}</Muted>:null}
    <StatusText>Your voter register status: {residentLabel(electionEligibility[e.id]||'not_reviewed')}</StatusText>
    <Muted>HOA Election Committee must review voting rights under the association bylaws. A verified resident is not automatically an eligible voter.</Muted>
    {electionCandidates.filter(c=>c.election_id===e.id).map(c=><View key={c.id} style={{paddingVertical:SPACE.xs}}>
     <Text>{c.full_name} — {c.position}</Text>
     {c.profile?<Muted>{c.profile}</Muted>:null}
    </View>)}

   </View>):<HOAEmpty message="No HOA election announcement is currently published."/>}
  </Card>)}
  {(section==='all' || section==='practiceBallot') && (<Card title={translate("Practice Ballot")}>
   <Muted>Try choosing candidates for each position. Practice selections stay on this screen and are never submitted or counted.</Muted>
   {electionNotices.length?electionNotices.map(e=>{
    const candidates=electionCandidates.filter(c=>c.election_id===e.id);
    const positions=[...new Set(candidates.map(candidate=>candidate.position))];
    return <View key={e.id} style={styles.line}>
     <Heading>{e.title}</Heading>
     {positions.length?<>
      {positions.map(position=><ResidentSelect key={position} label={position}
       value={practiceChoices[e.id+':'+position]}
       onChange={id=>setPracticeChoices(old=>({...old,[e.id+':'+position]:id}))}
       options={candidates.filter(candidate=>candidate.position===position).map(c=>({value:c.id,label:c.full_name}))}/>)}
      <Button title="Clear practice selections" onPress={()=>setPracticeChoices(old=>Object.fromEntries(
       Object.entries(old).filter(([key])=>!key.startsWith(e.id+':'))
      ))}/>
     </>:<Muted>The HOA has not published candidates for this election.</Muted>}
    </View>;
   }):<HOAEmpty message="No practice ballot is available."/>}
  </Card>)}
  {(section==='all' || section==='officers') && (<Card title="Past & current HOA officers">
   <Muted>Records provided and maintained by the HOA administration. Source references are displayed when available; these entries are not independent election certifications.</Muted>
   {pastOfficers.length?pastOfficers.map(o=><View key={o.id} style={styles.line}>
    <StrongText>{o.full_name} — {o.position}</StrongText>
    <Text>Term: {shortDate(o.term_start)} to {o.term_end?shortDate(o.term_end):'Present / not recorded'}</Text>
    <Muted>{o.selection_method} · Source: {o.source_reference||'Not provided'}</Muted>
   </View>):<HOAEmpty message="No past officers have been published by the HOA yet."/>}
  </Card>)}
  {(section==='all' || section==='notifications') && <View style={{gap:SPACE.md,marginBottom:SPACE.lg}}>
   <ResidentNotifications inbox={inbox} timeZone={timeZone} markingAll={markingAll}
    onOpen={notice=>markResidentUpdates({notice})} onMarkAll={()=>markResidentUpdates()}
    onViewRequest={onSelectSection?()=>onSelectSection('communityRequests'):undefined}/>
  </View>}
  {(section==='all' || section==='announcements') && <View style={{gap:SPACE.md,marginBottom:SPACE.lg}}>
   {announcementId&&!visibleAnnouncements.some(row=>row.id===announcementId)
    ? <Muted>This announcement is no longer available.</Muted> : null}
   {visibleAnnouncements.length
    ? visibleAnnouncements.map(row=><AnnouncementCard key={row.id} announcement={row} timeZone={timeZone} subdivision={membership.subdivision_id}
      expanded={expandedAnnouncement===row.id}
      onReadMore={()=>expandedAnnouncement===row.id?setExpandedAnnouncement(null):openAnnouncement(row)}/>)
    : <HOAEmpty message={translate("No announcements.")}/>}
  </View>}
  {(section==='all' || section==='garbage') && <View style={{marginBottom:SPACE.lg}}>
   <CollectionCard schedules={phaseSchedules} events={phaseAlerts} phaseId={prop?.phase_id} timeZone={timeZone}/>
  </View>}
  {(section==='all' || section==='garbage') && (<Card title={translate("Scheduled garbage collection")}>
   {phaseSchedules.length?phaseSchedules.map(s=><Text key={s.id} style={styles.line}>{["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"][s.day_of_week]} · {collectionTimeLabel(new Date('2000-01-01T'+s.scheduled_time.slice(0,5)+':00Z'))}</Text>):<HOAEmpty message="No collection schedule has been published for your phase."/>}
  </Card>)}
  {(section==='all' || section==='collectionUpdates') && (<Card title={translate("Collection updates")}>
   {phaseAlerts.length?phaseAlerts.map(a=><View key={a.id} style={styles.line}><StrongText>{a.title}</StrongText><Text>{a.body}</Text><Muted>{shortDate(a.created_at)}</Muted></View>):<HOAEmpty message="No collection updates for your phase."/>}
  </Card>)}
  {showsDues && <ResidentFormStack>
   {charges.length ? [...charges].sort((a,b)=>(a.due_date||'9999').localeCompare(b.due_date||'9999')).map(c=>{
    const testCheckout=payMongoOption?.charge_id===c.id;
    const checkoutPending=testCheckout&&['creating','open','review'].includes(payMongoOption.state);
    return <ChargeEntry key={c.id} charge={c} description={feeTypes.find(f=>f.id===c.fee_type_id)?.name||translate("HOA fee")}
     status={residentChargeStatus(c,todayLocal())} pendingLabel={checkoutPending
      ?(payMongoOption.state==='review'?'PayMongo payment needs HOA review':'Awaiting PayMongo confirmation'):undefined}>
     {testCheckout?<PayMongoCheckout charge={c} state={payMongoOption.state} onRefresh={()=>load({background:true})}/>:null}
     {c.status==='unpaid'&&!checkoutPending?<ResidentFormStack>
      <FormField label={translate("Payment reference")} value={paymentRefs[c.id]||''} onChangeText={v=>setPaymentRefs(prev=>({...prev,[c.id]:v}))}/>
      <FormButton title={translate("Submit payment for verification")} variant="secondary" disabled={working} onPress={()=>submitPayment(c)}/>
     </ResidentFormStack>:null}
     {!checkoutPending&&(c.status==='unpaid'||c.status==='pending_verification')&&membership?.status==='active'?
      <HOAOnlinePayNow charge={c} membership={membership} onRefresh={load}/>:null}
    </ChargeEntry>;
   }):<HOAEmpty message={translate("No dues assigned to this lot.")}/>}
   <Button title={translate("Share account statement")} onPress={()=>Share.share({message:[
    `LifeLedger HOA statement — ${membership.full_name||'Resident'} · Block ${prop?.block||'—'} Lot ${prop?.lot||'—'}`,
    ...charges.map(c=>`${feeTypes.find(f=>f.id===c.fee_type_id)?.name||'Fee'}: ${peso(c.amount)} due ${shortDate(c.due_date)} [${c.status}]`),
    `Total unpaid / pending: ${peso(charges.filter(c=>['unpaid','pending_verification'].includes(c.status)).reduce((x,c)=>x+Number(c.amount),0))}`,
    ...receipts.filter(r=>r.receipt_number).map(r=>`Verified receipt ${r.receipt_number}: ${peso(r.amount)} on ${shortDate(r.issued_at)}`),
    'Reference only. Obtain an official signed receipt from HOA administration where required.'
   ].join('\n')})}/>
   <Muted>For manual payments, use an official HOA channel and submit your transaction reference for verification.</Muted>
  </ResidentFormStack>}
  {(section==='all'||section==='dues'||section==='receipts')&&membership?.property_id?<Card title={translate("Property account statement")}>
    <Button title={translate("Save account statement as PDF")} disabled={working} onPress={()=>run(async()=>{
      if(await downloadResidentStatement(membership.subdivision_id,membership.property_id)){
        Alert.alert(translate("Statement saved"),translate("The PDF was saved in your selected folder."));
      }
    })}/>
  </Card>:null}
  {(section==='all' || section==='receipts') && <ReceiptHistory receipts={receipts} hasMore={moreReceipts}
    loading={loadingReceipts} onLoadMore={loadOlderReceipts}/>}
  {(section==='all' || section==='requests') && (<Card title="Maintenance requests & complaints">
   <Muted>Report repairs, drainage, streetlights, common-area issues and other HOA concerns. Check My Service Requests for updates.</Muted>
   <ResidentSelect label={translate("Request category")} value={ticketCategory} onChange={setTicketCategory}
    options={[{value:'repair',label:'Maintenance and repairs'},'complaint','other']}/>
   <Input placeholder={translate("Issue title")} maxLength={140} value={ticketTitle} onChangeText={setTicketTitle}/>
   <Input placeholder={translate("Exact location (optional)")} maxLength={250} value={ticketLocation} onChangeText={setTicketLocation}/>
   <Input placeholder={translate("Describe the issue")} multiline maxLength={3000} value={ticketDetails} onChangeText={setTicketDetails}/>
   <Button title={translate("Submit service request")} disabled={working||ticketTitle.trim().length<5||ticketDetails.trim().length<10} onPress={createTicket}/>
  </Card>)}
  {(section==='all' || section==='requestsHistory') && (<Card title={translate("My Service Requests")}>
   {!serviceTickets.length?<HOAEmpty message="No maintenance requests submitted yet."/>:null}
   {serviceTickets.map(t=><View key={t.id} style={styles.line}>
    <StrongText>{t.title}</StrongText><StatusText>{residentLabel(t.status)}</StatusText>
    <Muted>{translate("Priority")} {residentLabel(t.priority)} · {shortDate(t.created_at)}</Muted>
    {t.staff_note?<Text>{translate("HOA response:")} {t.staff_note}</Text>:null}
    {attachments.filter(a=>a.kind==='service'&&a.reference_id===t.id).map(a=><Text key={a.id} style={styles.muted}>{translate("Evidence:")} {a.display_name}</Text>)}
    {['submitted','in_progress'].includes(t.status)?<Button title={translate("Add issue photo / PDF evidence")} disabled={working} onPress={()=>run(async()=>{
     const user=await authenticatedUser();await privateUpload('service',membership.subdivision_id,user.id,t.id);
    })}/>:null}
   </View>)}
  </Card>)}
  {['all','bookings','bookingsHistory'].includes(section) && <FacilityReservations section={section} membership={membership}
   facilities={facilities} bookings={bookings} initialFacilityId={initialFacilityId} onRefresh={()=>load({background:true})}
   onHistory={onSelectSection?()=>onSelectSection('bookingsHistory'):undefined}/>}
  {(section==='all' || section==='vehicles') && <Card title={translate("Register a Vehicle")}>
   <VehicleApplication membership={membership} onStepChange={section==='vehicles'?scrollToTop:undefined} onSubmitted={async()=>{
    await load({background:true});onSelectSection?.('vehiclesHistory');
   }}/>
  </Card>}
  {(section==='all' || section==='vehiclesHistory') && (<Card title={translate("My Vehicle Applications")}>
   {myVehicles.length?myVehicles.map(v=>{
    const sticker=myStickers.find(s=>s.vehicle_id===v.id&&!s.revoked_at)||myStickers.find(s=>s.vehicle_id===v.id);
    const stickerState=sticker?(sticker.revoked_at?'Revoked':sticker.expires_at&&new Date(sticker.expires_at)<=new Date()?'Expired':'Active'):'Not issued';
    return <View key={v.id} style={styles.line}>
      <StrongText>{v.plate_number} · {v.make} {v.model}</StrongText>
      <Text>{translate("Vehicle:")} {residentLabel(v.vehicle_type)}, {v.color} · Application: {residentLabel(v.status)}</Text>
      <Text>Sticker: {sticker?.serial||'—'} · {stickerState}</Text>
      {sticker?.expires_at?<Muted>{translate("Expires")} {shortDate(sticker.expires_at)}</Muted>:null}
      {v.review_note?<Muted>{translate("HOA review:")} {v.review_note}</Muted>:null}
      {v.status==='pending'?<>
       {attachments.filter(a=>a.kind==='vehicle'&&a.reference_id===v.id&&
        (!v.evidence_batch_id||a.object_path?.split('/')[3]===v.evidence_batch_id)).map(a=>
        <Text key={a.id} style={styles.muted}>Uploaded: {a.display_name}</Text>)}
       {!v.registration_ownership?<Button title="Upload vehicle proof (PDF / photo)" disabled={working}
        onPress={()=>uploadVehicleProof(v)}/>:null}
      </>:null}
      {v.status==='rejected'?<>
       {correctionId===v.id?<VehicleApplication membership={membership} vehicle={v} onSubmitted={async()=>{
        await load({background:true});setCorrectionId(null);
       }}/>:<Button title={translate("Correct application")} disabled={working} onPress={()=>setCorrectionId(v.id)}/>}
      </>:null}
      {v.status==='approved'&&v.fee_amount>0?<>
       <Muted>{translate("Sticker fee:")} {peso(v.fee_amount)} · Payment: {residentLabel(v.payment_status)}</Muted>
       <ServiceFeePayment kind="vehicle" id={v.id} option={stickerCheckoutOptions[v.id]}
        onRefresh={()=>load({background:true})} disabled={working}>
        {['unpaid','rejected'].includes(v.payment_status)?<>
         <Input label={translate("Official HOA payment reference")} value={vehiclePaymentRefs[v.id]||''}
          onChangeText={x=>setVehiclePaymentRefs(old=>({...old,[v.id]:x}))}/>
         <Button title="Submit sticker payment for verification" disabled={working} onPress={()=>submitVehiclePayment(v)}/>
        </>:null}
       </ServiceFeePayment>
      </>:null}
      {v.status==='approved'&&(!v.fee_amount||v.payment_status==='verified')&&!sticker?<StatusText>Approved — await physical sticker issuance at the HOA office.</StatusText>:null}
    </View>;
   }):<HOAEmpty message={translate("No registered vehicles yet.")}/>}
   <Muted>Sticker QR codes are printed and issued by the HOA office; they are not recreated in the resident app. Verify vehicle details at the gate.</Muted>
  </Card>)}
  {(section==='all' || section==='visitor') && (<Card title={translate("Visitor QR Pass")}>
   <Muted>Create a single-entry pass for your visitor. The guard records the actual arrival when your visitor checks in.</Muted>
   {issuedVisitor?.qr_token?<View style={[styles.line,{alignItems:'center'}]}>
    <Heading>{translate("Pass ready:")} {issuedVisitor.visitor_name}</Heading>
    <View style={{padding:SPACE.md,backgroundColor:adminColors.light.surface}}><QRCode value={issuedVisitor.qr_token} size={adminSizing.qrCodeSize} ecl="M"/></View>
    <Muted>{translate("Valid until")} {formatResidentDate(issuedVisitor.valid_until,true)}</Muted>
    <Button title={translate("Share pass code with visitor")} onPress={shareVisitor}/>
    <Muted>Save a screenshot now. Leaving this QR view means the original code cannot be retrieved.</Muted>
    <Button title={translate("Hide issued QR on this device")} onPress={()=>setIssuedVisitor(null)}/>
   </View>:null}
   <Input placeholder={translate("Visitor full name")} maxLength={120} value={visitorName} onChangeText={setVisitorName}/>
   <Input placeholder={translate("Purpose (e.g. family visit)")} maxLength={250} value={visitorPurpose} onChangeText={setVisitorPurpose}/>
   <Input placeholder={translate("Vehicle plate (optional)")} maxLength={30} value={visitorPlate} onChangeText={setVisitorPlate}/>
   <ResidentDateField label={translate("Visit date")} value={visitDate} onChange={setVisitDate}
    minDate={todayLocal()} maxDate={manilaDateKey(Date.now()+30*DAY_MS)}/>
   <ResidentSelect label={translate("Pass duration")} value={visitDays} onChange={setVisitDays}
    options={Array.from({length:7},(_,index)=>({value:index+1,label:(index+1)+(index===0?' day':' days')}))}/>
   <Muted>Passes for today start immediately. Future passes start at midnight on the selected date.</Muted>
   <Button title={translate("Generate visitor QR")} disabled={working||!visitorName.trim()} onPress={issueVisitor}/>
  </Card>)}
  {(section==='all' || section==='visitorHistory') && (<Card title={translate("My Recent Visitors")}>
   {visitorPasses.length?visitorPasses.map(v=>{
    const entry=Array.isArray(v.hoa_visitor_entries)?v.hoa_visitor_entries[0]:v.hoa_visitor_entries;
    const passStatus=entry?.exited_at?'Departed':entry?.entered_at?'Arrived'
     :v.status==='issued'&&Date.parse(v.valid_until)<=Date.now()?'Expired':residentLabel(v.status);
    return <View key={v.id} style={styles.line}>
    <StrongText>{v.visitor_name}</StrongText><StatusText>{passStatus}</StatusText>
    <Muted>{translate("Pass valid from")} {formatResidentDate(v.valid_from,true)} to {formatResidentDate(v.valid_until,true)}</Muted>
    {entry?.entered_at?<Text>{translate("Arrived at the gate")} {formatResidentDate(entry.entered_at,true)}</Text>:null}
    {entry?.exited_at?<Muted>{translate("Departed")} {formatResidentDate(entry.exited_at,true)}</Muted>:null}
    <Muted>{v.purpose}{v.vehicle_plate?` · ${v.vehicle_plate}`:''}</Muted>
    {v.status==='issued'&&new Date(v.valid_until)>new Date()?<Button variant="danger" title={translate("Revoke this visitor QR")} disabled={working} onPress={()=>Alert.alert(translate("Revoke pass"),translate("This QR will no longer allow a new entry."),[{text:translate("Cancel"),style:'cancel'},{text:translate("Revoke"),style:'destructive',onPress:()=>revokeVisitor(v)}])}/>:null}
   </View>;
   }):<HOAEmpty message={translate("No passes issued yet.")}/>}
  </Card>)}
  {(section==='all'||section==='delivery'||section==='deliveryHistory') &&
   <HOADeliveryResidentPanel membership={membership} section={section} onStepChange={scrollToTop} onHistory={onSelectSection?()=>onSelectSection('deliveryHistory'):undefined}/>}
  {(section==='all'||section==='home'||section==='communityRequests')&&<ResidentPropertyLocation
   key={membership.id} propertyId={membership.property_id} property={prop} subdivision={membership.subdivision_id}/>}
  {(section==='all'||section==='communityRequests')&&<ResidentCommunityRequests
   membership={membership} property={prop} onUpload={uploadCommunityEvidence} allowCreate/>}
  {(section==='documents'||section==='documentsHistory')&&<View style={{gap:SPACE.md}}>
    <Card title={translate("Verified payment receipts")}><Muted>Save PDFs for payments verified for your account.</Muted></Card>
    <ReceiptHistory receipts={receipts.filter(row=>row.receipt_number)} hasMore={moreReceipts}
      loading={loadingReceipts} onLoadMore={loadOlderReceipts}/>
    {onSelectSection?<Button title="Community requests and profile corrections" variant="secondary"
      onPress={()=>onSelectSection('communityRequests')}/>:null}
  </View>}
  {(section==='all' || section==='documents') && (<Card title={translate("Request an HOA document")}>
   <View style={styles.line}>
    <Muted>{translate("Registered address")}</Muted>
    <StrongText>{COMMUNITY_NAME}{prop?` · Block ${prop.block}, Lot ${prop.lot}`:''}</StrongText>
   </View>
   <ResidentSelect label={translate("Document type")} value={docType} onChange={setDocType}
    options={documents.filter(d=>d.active).map(d=>({value:d.id,label:d.name+' · '+peso(d.fee)}))}/>
   {documents.find(d=>d.id===docType)?.requirements?<Muted>{translate("Requirements:")} {documents.find(d=>d.id===docType).requirements}</Muted>:null}
   <ResidentFormStack>
    {documents.find(d=>d.id===docType&&d.active&&d.template_path)?<FormButton title={translate("View PDF form")} variant="secondary"
     disabled={working} onPress={()=>openDocumentTypePdf(documents.find(d=>d.id===docType))}/>:null}
    <FormField label={translate("Reason for request")} multiline maxLength={1000} value={purpose} onChangeText={setPurpose} editable={!working}/>
    <FormButton title={translate("Submit document request")} disabled={working||!docType||purpose.trim().length<5} onPress={requestDocument}/>
   </ResidentFormStack>
   <Muted>An HOA construction clearance is not a government-issued building permit.</Muted>
  </Card>)}
  {(section==='all' || section==='documentsHistory') && (<Card title={translate("My Document Requests")}>
   {requests.length?requests.map(r=><View key={r.id} style={styles.line}>
    <StrongText>{documents.find(t=>t.id===r.type_id)?.name||translate("Document request")}</StrongText><StatusText>{residentLabel(r.status)}</StatusText>
    <Text>{r.purpose}</Text>{r.staff_note?<Muted>{translate("HOA response:")} {r.staff_note}</Muted>:null}
    {Number(documentCheckoutOptions[r.id]?.amount)>0?<Muted>{translate("Document fee")} {peso(documentCheckoutOptions[r.id].amount)}</Muted>:null}
    <ServiceFeePayment kind="document" id={r.id} option={documentCheckoutOptions[r.id]}
     onRefresh={()=>load({background:true})} disabled={working}/>
    {attachments.filter(a=>a.kind==='document'&&a.reference_id===r.id).map(a=><Text key={a.id} style={styles.muted}>{translate("Attachment:")} {a.display_name}</Text>)}
    {r.status==='released'&&issuedDocuments.some(d=>d.request_id===r.id&&d.released_at)?<>
     <StatusText>Your completed HOA document is available.</StatusText>
     <Button title={`Open / Download issued PDF: ${issuedDocuments.find(d=>d.request_id===r.id)?.filename||'HOA document'}`}
      disabled={working} onPress={()=>openIssuedDocumentPdf(issuedDocuments.find(d=>d.request_id===r.id))}/>
    </>:null}
    {r.status==='approved'?<Muted>Approved — waiting for HOA staff to upload the completed PDF.</Muted>:null}
    {r.status==='ready'?<Muted>Completed PDF prepared — waiting for final staff release.</Muted>:null}
    {['submitted','needs_info'].includes(r.status)?<Button title={translate("Attach supporting file")} disabled={working} onPress={()=>uploadDocument(r)}/>:null}
    {r.status==='needs_info'?<><Input placeholder={translate("Updated explanation")} multiline value={promptText[r.id]||r.purpose} onChangeText={v=>setPromptText(s=>({...s,[r.id]:v}))}/><Button title={translate("Resubmit for review")} disabled={working} onPress={()=>run(async()=>{const text=(promptText[r.id]||r.purpose).trim();await callHoa('hoa_resubmit_document',{p_request:r.id,p_purpose:text});})}/></>:null}
   </View>):<HOAEmpty message={translate("No previous requests.")}/>}
  </Card>)}
 </>}
 </>}
 </Screen>;
}

const GUARD_TITLES={scan:'Scan passes',inside:'Inside the subdivision',passes:'Gate passes',incidents:'Incidents'};
const GUARD_SCAN_TYPES=[['visitor','Visitor'],['sticker','Vehicle'],['truck','Collection truck'],['delivery','Delivery']];

export function HOAGuardScreen({section='all',onAccessRefresh,scanRequest}){
 const [assignment,setAssignment]=useState(null);
 const member=assignment?.status==='active'?assignment:null;
 const focused=useIsFocused();
 const canUseCamera=focused&&!!member;
 const cameraAvailable=useRef(canUseCamera);
 cameraAvailable.current=canUseCamera;
 const cameraRequesting=useRef(false),lastScanRequest=useRef(null);
 const [loading,setLoading]=useState(true),[signedIn,setSignedIn]=useState(false),[working,setWorking]=useState(false);
 const [invite,setInvite]=useState(''),[token,setToken]=useState(''),[vehicle,setVehicle]=useState(null);
 const [scanner,setScanner]=useState(null);
 const [scanType,setScanType]=useState('visitor');
 const [permission,requestPermission]=useCameraPermissions();
 const [visits,setVisits]=useState([]),[trucks,setTrucks]=useState([]),[phases,setPhases]=useState([]),[visitId,setVisitId]=useState(''),[phaseId,setPhaseId]=useState('');
 const [visitorToken,setVisitorToken]=useState(''),[visitorDetails,setVisitorDetails]=useState(null),[openVisitors,setOpenVisitors]=useState([]);
 const [stickerToken,setStickerToken]=useState(''),[stickerPlate,setStickerPlate]=useState(''),[stickerDetails,setStickerDetails]=useState(null),[openVehicleVisits,setOpenVehicleVisits]=useState([]);
 const [guardShifts,setGuardShifts]=useState([]),[guardIncidents,setGuardIncidents]=useState([]);
 const [guardIncidentKind,setGuardIncidentKind]=useState('security'),[guardIncidentDetails,setGuardIncidentDetails]=useState(''),[handoverNotes,setHandoverNotes]=useState('');
 const [dutyView,setDutyView]=useState('');
 const activeShift=guardShifts.find(shift=>!shift.ended_at);
 const showInside=section==='all'||section==='inside';
 const showScanner=type=>section==='all'||(section==='scan'&&scanType===type);
 async function load({background=false}={}){if(!background)setLoading(true);try{
  const user=await authenticatedUser();setSignedIn(true);
  const result=await supabase.from('hoa_memberships').select('id,subdivision_id,status,role')
   .eq('user_id',user.id).eq('role','guard').maybeSingle();
  if(result.error)throw result.error;
  setAssignment(result.data);
  const m=result.data?.status==='active'?result.data:null;
  if(!m){setVisits([]);setTrucks([]);setPhases([]);setOpenVisitors([]);setOpenVehicleVisits([]);setVehicle(null);setVisitorDetails(null);setStickerDetails(null);}
  if(m){const [v,t,p]=await Promise.all([
   supabase.from('hoa_truck_visits').select('id,truck_id,entered_at,exited_at').eq('subdivision_id',m.subdivision_id).is('exited_at',null).order('entered_at',{ascending:false}),
   supabase.from('hoa_trucks').select('id,plate_number,description').eq('subdivision_id',m.subdivision_id),
   supabase.from('hoa_phases').select('id,name').eq('subdivision_id',m.subdivision_id)]);
   for(const z of [v,t,p])if(z.error)throw z.error;
   setVisits(v.data||[]);setTrucks(t.data||[]);setPhases(p.data||[]);
   const {data:open,error:openError}=await supabase.rpc('hoa_list_open_visitors',{p_subdivision:m.subdivision_id});
   if(openError)throw openError;setOpenVisitors(open||[]);
   const {data:vehicleVisits,error:vehicleVisitsError}=await supabase.rpc('hoa_list_open_vehicle_visits',{p_subdivision:m.subdivision_id});
   if(vehicleVisitsError)throw vehicleVisitsError;setOpenVehicleVisits(vehicleVisits||[]);
   setVisitId(old=>v.data?.find(x=>x.id===old)?.id||v.data?.[0]?.id||'');setPhaseId(old=>p.data?.find(x=>x.id===old)?.id||p.data?.[0]?.id||'');
   const [shiftRows,incidentRows]=await Promise.all([
    supabase.from('hoa_guard_shifts').select('id,started_at,ended_at,handover_notes').eq('subdivision_id',m.subdivision_id).eq('guard_id',user.id).order('started_at',{ascending:false}).limit(40),
    supabase.from('hoa_guard_incidents').select('id,kind,details,occurred_at').eq('subdivision_id',m.subdivision_id).eq('reported_by',user.id).order('occurred_at',{ascending:false}).limit(40)
   ]);
   if(shiftRows.error)throw shiftRows.error;if(incidentRows.error)throw incidentRows.error;
   setGuardShifts(shiftRows.data||[]);setGuardIncidents(incidentRows.data||[]);
  }
 }catch(e){setSignedIn(false);report(e,'Unable to verify security access');}finally{setLoading(false);}}
 useEffect(()=>{load()},[]);
 useEffect(()=>{if(!canUseCamera)setScanner(null);},[canUseCamera]);
 useEffect(()=>{
  if(section!=='scan'||!canUseCamera||!scanRequest||working||scanRequest===lastScanRequest.current)return;
  lastScanRequest.current=scanRequest;
  void openScanner(scanType);
 },[section,canUseCamera,scanRequest,working,scanType]);
 async function run(fn){if(working)return;setWorking(true);try{await fn();await load({background:true});}catch(e){report(e);}finally{setWorking(false);}}
 async function claim(){await run(async()=>{
  if(!invite.trim())throw new Error('Enter your one-time invitation code.');
  const data=await callHoa('hoa_claim_staff_invitation',{p_code:invite.trim()});
  setInvite('');Alert.alert(translate("Invitation activated"),data.role==='guard'?translate("Your guard account is now active."):translate("This invitation grants secretary access. Use the admin website instead of the guard portal."));
  if(data.role==='guard')await onAccessRefresh?.();
 });}
 async function validate(){await run(async()=>{
  const data=await callHoa('hoa_lookup_truck',{p_token:token.trim()});
  setVehicle(data);Alert.alert(translate("Truck credential found"),translate("Verify the plate and contractor against the physical truck BEFORE logging entry."));
 });}
 async function checkin(){await run(async()=>{
  if(!vehicle||!token)throw new Error('Scan and verify the truck credential first.');
  const data=await callHoa('hoa_checkin_truck',{p_token:token.trim()});
  setVehicle(null);setToken('');setVisitId(data);
  Alert.alert(translate("Truck gate entry recorded"),translate("The backend logged this visit and created applicable scheduled-phase in-app notices."));
 });}
 async function checkout(id){await run(async()=>{await callHoa('hoa_checkout_truck',{p_visit:id});Alert.alert(translate("Exit recorded"),translate("Truck visit closed."));});}
 async function phaseEvent(kind){await run(async()=>{
  if(!visitId||!phaseId)throw new Error('Choose an open truck visit and subdivision phase.');
  await callHoa('hoa_record_phase_event',{p_visit:visitId,p_phase:phaseId,p_event:kind});
  Alert.alert(translate("Collection status recorded"),kind==='phase_started'?translate("Residents of this phase can now see collection started."):translate("Residents of this phase can now see collection completed."));
 });}
 async function openScanner(type){
  if(!cameraAvailable.current||cameraRequesting.current)return;
  cameraRequesting.current=true;
  try{
   const allowed=permission?.granted||(await requestPermission()).granted;
   if(!cameraAvailable.current)return;
   if(!allowed)return Alert.alert(translate("Camera permission required"),translate("Allow camera access or use manual entry."));
   if(type==='truck')setVehicle(null);
   if(type==='sticker')setStickerDetails(null);
   if(type==='visitor')setVisitorDetails(null);
   setScanner(type);
  }catch(error){report(error,translate("Unable to open the camera"));}
  finally{cameraRequesting.current=false;}
 }
 async function verifyVisitor(){await run(async()=>{
  const data=await callHoa('hoa_lookup_visitor_pass',{p_token:visitorToken.trim()});setVisitorDetails(data);
  Alert.alert(translate("Visitor pass verified"),'Check the visitor identity and any vehicle plate against the person at the gate.');
 });}
 async function enterVisitor(){await run(async()=>{
  if(visitorDetails?.state!=='ready')throw new Error('Verify an unused visitor pass first.');
  await callHoa('hoa_checkin_visitor',{p_token:visitorToken.trim()});
  setVisitorDetails(null);setVisitorToken('');Alert.alert(translate("Visitor entered"),translate("Entry time and guard recorded."));
 });}
 async function leaveVisitor(id){await run(async()=>{
  await callHoa('hoa_checkout_visitor',{p_visit:id});Alert.alert(translate("Visitor exited"),translate("Exit time and guard recorded."));
 });}
 async function verifySticker(){await run(async()=>{
  if(!member)throw new Error('An active guard assignment is required.');
  const data=await callHoa('hoa_lookup_vehicle',{
   p_subdivision:member.subdivision_id,p_token:stickerToken.trim()||null,p_plate:stickerToken.trim()?null:stickerPlate.trim()
  });
  setStickerDetails(data);
  Alert.alert(data.authorized?translate("Registered sticker active"):translate("Vehicle not authorized"),data.authorized?'Match the physical plate, make, model, color and sticker serial BEFORE logging entry.':'Do not authorize vehicle entry from this sticker. Confirm with HOA administration.');
 });}
 async function enterVehicle(){await run(async()=>{
  if(!stickerDetails?.authorized)throw new Error('A currently valid sticker is required for gate entry.');
  await callHoa('hoa_checkin_vehicle',{p_vehicle:stickerDetails.vehicle_id,p_sticker:stickerDetails.sticker_id});setStickerDetails(null);setStickerToken('');setStickerPlate('');
  Alert.alert(translate("Vehicle entered"),'Entry time and guard account have been recorded.');
 });}
 async function leaveVehicle(visit){await run(async()=>{
  await callHoa('hoa_checkout_vehicle',{p_visit:visit.id});
  Alert.alert(translate("Vehicle exited"),'Departure time and guard account have been recorded.');
 });}
 async function startDuty(){await run(async()=>{await callHoa('hoa_start_guard_shift',{p_subdivision:member.subdivision_id});Alert.alert(translate("Duty started"),'Your shift start time was recorded.');});}
 async function endDuty(shift){await run(async()=>{
  await callHoa('hoa_end_guard_shift',{p_shift:shift.id,p_handover:handoverNotes.trim()});
  setHandoverNotes('');setDutyView('shifts');Alert.alert(translate("Handover saved"),translate("Your duty shift has been closed."));
 });}
 async function reportDutyIncident(shift){await run(async()=>{
  await callHoa('hoa_report_guard_incident',{p_shift:shift.id,p_kind:guardIncidentKind,p_details:guardIncidentDetails.trim()});
  setGuardIncidentDetails('');setDutyView('incidents');Alert.alert(translate("Incident recorded"),translate("Authorized staff can view your incident report."));
 });}
 return <Screen header={<AppHeader title={translate(GUARD_TITLES[section]||'Guard account')} subtitle={COMMUNITY_NAME} icon="shield-checkmark-outline"/>}
  onRefresh={async()=>{await load({background:true});await onAccessRefresh?.();}} refreshDisabled={working} contentStyle={{gap:0}}>
 {(section==='all'||section==='home') && signedIn ? <QuickStartCard context={member?'guard-active':'guard-invite'} title={translate("Your security shift checklist")}
  steps={member ? ['Start your shift before accepting arrivals.', 'Scan and verify QR codes against the person or vehicle.', 'Record check-in and check-out; finish with a handover.']
   : ['Sign in with the account invited by your HOA.', 'Claim the staff invitation code.', 'Wait for your active guard assignment before opening the gate.']} /> : null}
 {loading?<ActivityIndicator/>:!signedIn?<Card title={translate("Sign-in required")}><Text>{translate("Sign in to LifeLedger first. Only HOA-invited guards may enter the security portal.")}</Text></Card>:
 !member?<Card title={translate("Activate your security invitation")}
  help={`Use the invitation issued by ${COMMUNITY_NAME} for your confirmed email.`}>
  {['suspended','rejected'].includes(assignment?.status)?<StatusText>Your guard assignment is inactive. Contact the HOA administrator about restoring access.</StatusText>:null}
  <Muted>A confirmed email matching the invitation is required.</Muted>
  <Input autoCapitalize="none" autoCorrect={false} placeholder="LLSTAFF-…" value={invite} onChangeText={setInvite}/>
  <Button title={translate("Claim guard invitation")} disabled={working} onPress={claim}/>
 </Card>:<>
 {(section==='all' || section==='incidents' || section==='profile') && (<Card title={translate("Duty and incidents")}>
  {activeShift?<StatusText>{translate("On duty since")} {formatResidentDate(activeShift.started_at,true)}</StatusText>
   :<Button title={translate("Start security shift")} disabled={working} onPress={startDuty}/>}
  <SectionTabs choices={[
    ...(activeShift?[['report',translate("Report incident")],['handover',translate("End shift")]]:[]),
    ['shifts',translate("Shift history")],['incidents',translate("Incident history")],
  ]} value={dutyView} onChange={next=>setDutyView(current=>current===next?'':next)}/>
  {activeShift&&dutyView==='report'?<>
   <ResidentSelect label={translate("Incident category")} value={guardIncidentKind} onChange={setGuardIncidentKind}
    options={['security','visitor','vehicle','emergency','other']}/>
   <Input label={translate("Incident details")} placeholder={translate("At least 10 characters")} multiline
    value={guardIncidentDetails} onChangeText={setGuardIncidentDetails}/>
   <Button title={translate("Save incident report")} disabled={working||guardIncidentDetails.trim().length<10} onPress={()=>reportDutyIncident(activeShift)}/>
  </>:null}
  {activeShift&&dutyView==='handover'?<>
   <Input label={translate("Handover notes")} placeholder={translate("At least 10 characters")} multiline
    value={handoverNotes} onChangeText={setHandoverNotes}/>
   <Button title={translate("End duty and submit handover")} disabled={working||handoverNotes.trim().length<10}
    onPress={()=>Alert.alert(translate("End your shift?"),translate("This will record your end time and handover."),[
      {text:translate("Cancel"),style:'cancel'},{text:translate("End shift"),onPress:()=>endDuty(activeShift)},
    ])}/>
  </>:null}
  {dutyView==='shifts'?(guardShifts.some(s=>s.ended_at)
   ?guardShifts.filter(x=>x.ended_at).slice(0,8).map(s=><View key={s.id} style={styles.line}>
     <Text>{formatResidentDate(s.started_at,true)} – {formatResidentDate(s.ended_at,true)}</Text>
     {s.handover_notes?<Muted>{s.handover_notes}</Muted>:null}
    </View>)
   :<Muted>{translate("No completed shifts yet.")}</Muted>):null}
  {dutyView==='incidents'?(guardIncidents.length?guardIncidents.slice(0,8).map(i=><View key={i.id} style={styles.line}>
   <Text>{i.kind} · {shortDate(i.occurred_at)}</Text><Text>{i.details}</Text>
   <OperationPhotoGallery subdivision={member.subdivision_id} purpose="incident_evidence" target={i.id} writable label={translate("Incident photos")}/>
  </View>):<Muted>{translate("No incident reports yet.")}</Muted>):null}
 </Card>)}
 {(section==='all'||section==='incidents'||section==='passes')&&<GuardNotices key={member.subdivision_id} subdivision={member.subdivision_id}/>}
 {section==='scan'?<SectionTabs choices={GUARD_SCAN_TYPES.map(([id,label])=>[id,translate(label)])} value={scanType}
  onChange={type=>{setScanner(null);setScanType(type);}} style={{marginBottom:SPACE.lg}}/>:null}
 {showScanner('truck')&&(<Card title={translate("Collection truck")}>
  <CameraScanner isOpen={scanner==='truck'} onScan={data=>{setScanner(null);setToken(data);setVehicle(null);}}
   onClose={()=>setScanner(null)} onOpen={()=>openScanner('truck')} disabled={working}
   openLabel={translate("Scan truck QR")} cancelLabel={translate("Cancel scan")}/>
  <GuardCodeEntry hasCode={!!token.trim()} title={translate("Verify truck")} disabled={working||scanner==='truck'} onVerify={validate}>
   <Input label={translate("Truck code")} autoCapitalize="none" autoCorrect={false} placeholder="LLTRUCK-…" value={token}
    onChangeText={v=>{setToken(v);setVehicle(null);}}/>
  </GuardCodeEntry>
  {vehicle?<View style={styles.line}><Heading>{translate("Plate:")} {vehicle.plate_number}</Heading><Text>{translate("Contractor / vehicle:")} {vehicle.description||translate("Not specified")}</Text>
   <Muted>{translate("Match the plate and contractor before entry.")}</Muted>
   <Button title={translate("Record entry")} disabled={working} onPress={checkin}/>
  </View>:null}
 </Card>)}
 {showScanner('sticker')&&(<Card title={translate("Vehicle sticker")}>
  <CameraScanner isOpen={scanner==='sticker'} onScan={data=>{setScanner(null);setStickerToken(data);setStickerDetails(null);}}
   onClose={()=>setScanner(null)} onOpen={()=>openScanner('sticker')} disabled={working}
   openLabel={translate("Scan vehicle sticker QR")} cancelLabel={translate("Cancel scan")}/>
  <GuardCodeEntry label="Enter code or plate" hasCode={!!(stickerToken.trim()||stickerPlate.trim())}
   title={translate("Verify sticker")} disabled={working||scanner==='sticker'} onVerify={verifySticker}>
   <Input label={translate("Sticker code")} placeholder="LLSTICK-…" autoCapitalize="none" autoCorrect={false}
    value={stickerToken} onChangeText={v=>{setStickerToken(v);setStickerDetails(null);}}/>
   <Input label={translate("Registered plate")} autoCapitalize="characters" autoCorrect={false}
    value={stickerPlate} onChangeText={v=>{setStickerPlate(v);setStickerDetails(null);}}/>
  </GuardCodeEntry>
  {stickerDetails?<View style={styles.line}>
   <Heading>{stickerDetails.plate_number} · {stickerDetails.make} {stickerDetails.model}</Heading>
   <Text>{translate("Color:")} {stickerDetails.color} · Type: {stickerDetails.vehicle_type}</Text>
   <Text>Sticker: {stickerDetails.serial||translate("Not issued")} · Status: {stickerDetails.sticker_status}</Text>
   <Text>{translate("Registered location:")} {stickerDetails.phase} · Block {stickerDetails.block}, Lot {stickerDetails.lot}</Text>
   <StatusText>{stickerDetails.authorized?'ACTIVE – confirm actual vehicle details':'NOT AUTHORIZED – do not grant access from sticker'}</StatusText>
   {stickerDetails.authorized?<Button title={translate("Record entry")} disabled={working} onPress={()=>Alert.alert(translate("Confirm physical vehicle"),translate("Have you compared the plate, vehicle and sticker with the vehicle at the gate?"), [{text:translate("Cancel"),style:'cancel'},{text:translate("Confirm entry"),onPress:enterVehicle}])}/>:null}
  </View>:null}
 </Card>)}
 {showInside?<Card title={translate("Vehicles inside")}>
  {openVehicleVisits.length?openVehicleVisits.map(v=><View key={v.id} style={styles.line}>
   <StrongText>{v.plate_number} · {v.make} {v.model}</StrongText>
   <Muted>{v.serial} · Entered {new Date(v.entered_at).toLocaleString()}</Muted>
   <Button title={translate("Record exit")} disabled={working} onPress={()=>Alert.alert(translate("Confirm vehicle exit"),translate("Is this vehicle physically leaving the gate?"), [{text:translate("Cancel"),style:'cancel'},{text:translate("Confirm exit"),onPress:()=>leaveVehicle(v)}])}/>
  </View>):<Muted>{translate("No vehicles inside.")}</Muted>}
 </Card>:null}
 {(section==='scan'||showInside||section==='passes')&&<HOADeliveryGuardPanel member={member}
  showLookup={showScanner('delivery')||section==='passes'} showInside={showInside} scanning={scanner==='delivery'}
  onOpenScanner={()=>openScanner('delivery')} onCloseScanner={()=>setScanner(null)}/>}
 {(section==='all'||section==='inside'||section==='passes') && <GuardShuttlePanel member={member}/>}
 {showScanner('visitor')&&(<Card title={translate("Visitor pass")}>
  <CameraScanner isOpen={scanner==='visitor'} onScan={data=>{setScanner(null);setVisitorToken(data);setVisitorDetails(null);}}
   onClose={()=>setScanner(null)} onOpen={()=>openScanner('visitor')} disabled={working}
   openLabel={translate("Scan visitor QR")} cancelLabel={translate("Cancel scan")}/>
  <GuardCodeEntry hasCode={!!visitorToken.trim()} title={translate("Verify visitor pass")} disabled={working||scanner==='visitor'} onVerify={verifyVisitor}>
   <Input label={translate("Pass code")} placeholder="LLVISIT-…" autoCapitalize="none" autoCorrect={false} value={visitorToken}
    onChangeText={v=>{setVisitorToken(v);setVisitorDetails(null);}}/>
  </GuardCodeEntry>
  {visitorDetails?<View style={styles.line}>
   <Heading>{visitorDetails.visitor_name}</Heading>
   <Text>Destination: Phase {visitorDetails.phase} · Block {visitorDetails.block} · Lot {visitorDetails.lot}</Text>
   <Text>{translate("Purpose:")} {visitorDetails.purpose}</Text>
   <Text>{translate("Vehicle:")} {visitorDetails.vehicle_plate||'Not provided'}</Text>
   <Text>{translate("Valid:")} {new Date(visitorDetails.valid_from).toLocaleString()} – {new Date(visitorDetails.valid_until).toLocaleString()}</Text>
   <StatusText>Status: {visitorDetails.state}</StatusText>
   {visitorDetails.state==='ready'?<Button title={translate("Record entry")} disabled={working} onPress={()=>Alert.alert(translate("Confirm visitor entry"),translate("Have you checked the actual person/vehicle at the gate?"), [{text:translate("Cancel"),style:'cancel'},{text:translate("Confirm entry"),onPress:enterVisitor}])}/>:<Muted>{translate("This QR has already been used. Use the open visitor list to record an exit.")}</Muted>}
  </View>:null}
 </Card>)}
 {showInside&&(<Card title={translate("Visitors currently inside")}>
  {openVisitors.length?openVisitors.map(v=><View key={v.id} style={styles.line}>
   <StrongText>{v.visitor_name} · Block {v.block}, Lot {v.lot}</StrongText>
   <Muted>{v.vehicle_plate||translate("No vehicle plate")} · Entered {new Date(v.entered_at).toLocaleString()}</Muted>
   <Button title={translate("Record exit")} disabled={working} onPress={()=>Alert.alert(translate("Confirm departure"),translate("Is this visitor physically leaving the subdivision?"), [{text:translate("Cancel"),style:'cancel'},{text:translate("Confirm exit"),onPress:()=>leaveVisitor(v.id)}])}/>
  </View>):<Muted>No visitors currently recorded inside.</Muted>}
 </Card>)}
 {showInside&&(<Card title={translate("Open truck visits")}>
  {visits.length?visits.map(v=><View key={v.id} style={styles.line}>
   <Text>{trucks.find(t=>t.id===v.truck_id)?.plate_number||translate("Registered truck")} · {shortDate(v.entered_at)}</Text>
   <Button title={translate("Record exit")} disabled={working} onPress={()=>Alert.alert(translate("Confirm exit"),translate("Is the truck physically leaving the gate?"),[
    {text:translate("Cancel"),style:'cancel'},{text:'Confirm',onPress:()=>checkout(v.id)}])}/>
  </View>):<Muted>{translate("No trucks currently checked in.")}</Muted>}
 </Card>)}
 {showInside&&(<Card title={translate("Collection status")}>
  <Muted>{translate("Confirm the phase with the collection team.")}</Muted>
  <ResidentSelect label={translate("Truck visit")} value={visitId} onChange={setVisitId}
   options={visits.map(visit=>({value:visit.id,preserveLabel:true,
    label:(trucks.find(t=>t.id===visit.truck_id)?.plate_number||'Registered Truck')+' · '+formatResidentDate(visit.entered_at,true)}))}/>
  <ResidentSelect label="Phase" value={phaseId} onChange={setPhaseId}
   options={phases.map(phase=>({value:phase.id,label:phase.name}))}/>
  <Button title={translate("Confirm collection started")} disabled={working||!visitId||!phaseId} onPress={()=>phaseEvent('phase_started')}/>
  <Button title={translate("Confirm collection completed")} disabled={working||!visitId||!phaseId} onPress={()=>phaseEvent('phase_completed')}/>
 </Card>)}
 </>}
 </Screen>;
}
