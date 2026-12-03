// LifeLedger resident approval status UI patch — 2026-11-10
// LifeLedger resident guided verification patch — 2026-11-10
// LifeLedger UI polish (presentation-only), patch 2026-11-09
import { liveStyleSheet, C, SPACE, TYPE, RADII, LAYOUT } from '../theme';
import { QuickStartCard } from '../uiPolish';
import { adminColors, adminRadii, adminSizing, adminTypography } from '../design/adminDesignTokens';
import {
  HOAButton as Button, HOACard as Card, HOAInput as Input, HOAHeading as Heading,
  HOAMuted as Muted, HOAStrong as StrongText, HOAStatus as StatusText,
  HOAChoice as Choice, HOAEmpty, HOAStat, HOAOnlineOnlyNotice, useHOAConnectivity,
} from '../components/HOAAdminPrimitives';
import React, { useEffect, useState } from 'react';
import { View, Text as NativeText, TextInput, ScrollView, TouchableOpacity, ActivityIndicator, Alert, StyleSheet, Share, Platform, Linking, Image, AppState } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { useIsFocused } from '@react-navigation/native';
import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import QRCode from 'react-native-qrcode-svg';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Foreground display; OS handles remote push when app is closed.
Notifications.setNotificationHandler({handleNotification:async()=>({
 shouldShowBanner:true,shouldShowList:true,shouldPlaySound:false,shouldSetBadge:false
})});
import { supabase } from '../lib/supabase';
import { ResidentVerificationForm, validateResidentAddress, validateResidentDetails } from './ResidentVerificationForm';
import { usePortalMode } from './portalState';
import { ResidentApprovalStatusScreen } from './ResidentApprovalStatusScreen';
import { GuardShuttlePanel } from '../v2/screens/ShuttleScreen';


// Apply a semantic default to legacy bare Text nodes so HOA forms remain readable in dark mode.
const Text = ({style, ...props}) => <NativeText {...props} style={[{color:C.ink},style]}/>;

const styles = liveStyleSheet(() => StyleSheet.create({
  page: { flex:1, backgroundColor:C.bg, paddingHorizontal:SPACE.lg, paddingTop:SPACE.lg },
  card: { backgroundColor:C.card, borderColor:C.line, borderWidth:adminSizing.borderWidth,
    borderRadius:adminRadii.lg, padding:SPACE.lg, marginBottom:SPACE.lg },
  title: { ...adminTypography.pageTitle, color:C.ink, marginBottom:SPACE.lg },
  field: { minHeight:adminSizing.mobileTouchTarget, backgroundColor:C.inputBackground, color:C.ink,
    borderWidth:adminSizing.borderWidth, borderColor:C.inputBorder, borderRadius:adminRadii.md,
    paddingHorizontal:SPACE.md, paddingVertical:SPACE.sm, marginVertical:SPACE.xs,
    ...adminTypography.input },
  muted: { ...adminTypography.body, color:C.muted, marginVertical:SPACE.xs },
  line: { paddingVertical:SPACE.md, borderBottomWidth:adminSizing.borderWidth, borderBottomColor:C.line },
}));
function CameraScanner({isOpen,onScan,onClose,onOpen,openLabel,cancelLabel}){
 const isFocused=useIsFocused();
 return isOpen&&isFocused?<>
  <CameraView style={{height:adminSizing.cameraPreviewHeight,borderRadius:adminRadii.md,overflow:'hidden'}} facing="back"
   barcodeScannerSettings={{barcodeTypes:['qr']}} onBarcodeScanned={({data})=>onScan(data)}/>
  <Button title={cancelLabel} onPress={onClose}/>
 </>:<Button title={openLabel} onPress={onOpen}/>;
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
function shortDate(value){return value?String(value).slice(0,10):'—';}
function todayLocal(){const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;}
// Supabase performs authorization; this helper only propagates RPC errors.
async function callHoa(name,args){
 const {data,error}=await supabase.rpc(name,args);
 if(error)throw error;
 return data;
}
async function authenticatedUser(){const {data:{user},error}=await supabase.auth.getUser();if(error)throw error;if(!user)throw new Error('Sign in to your LifeLedger account first.');return user;}
async function privateUpload(kind,subdivisionId,userId,referenceId){
 const picked=await DocumentPicker.getDocumentAsync({copyToCacheDirectory:true,type:['image/jpeg','image/png','application/pdf']});
 if(picked.canceled||!picked.assets?.length)return null;
 const asset=picked.assets[0];
 const acceptable=['image/jpeg','image/png','application/pdf'];
 if(!acceptable.includes(asset.mimeType)||(asset.size&&asset.size>10*1024*1024))throw new Error('Choose a JPG, PNG or PDF file under 10 MB.');
 // Filename is server-independent and has no path supplied by the uploader.
 const extension=asset.mimeType==='application/pdf'?'pdf':asset.mimeType==='image/png'?'png':'jpg';
 const filename=`${Date.now()}-${Math.random().toString(36).slice(2,12)}.${extension}`;
 const path=`${kind}/${subdivisionId}/${userId}/${referenceId}/${filename}`;
 const bytes=await new File(asset.uri).bytes();
 if(bytes.length>10*1024*1024)throw new Error('This file is larger than 10 MB.');
 const {error:uploadError}=await supabase.storage.from('hoa-private').upload(path,bytes,{contentType:asset.mimeType,upsert:false});
 if(uploadError)throw uploadError;
 const {error:metaError}=await supabase.from('hoa_private_attachments').insert({
  subdivision_id:subdivisionId,uploader_id:userId,kind,reference_id:referenceId,
  object_path:path,display_name:asset.name.slice(0,200)
 });
 if(metaError)throw new Error('File was uploaded but its record could not be saved. Contact HOA support. '+metaError.message);
 return asset.name;
}

// Delivery/construction gate passes extend the existing visitor/vehicle system;
// all mutations are revalidated by audited Supabase RPCs (migration 027).
function HOADeliveryResidentPanel({membership}){
 const [classes,setClasses]=useState([]),[materials,setMaterials]=useState([]),[passes,setPasses]=useState([]),[invoices,setInvoices]=useState([]);
 const [working,setWorking]=useState(false),[issued,setIssued]=useState(null),[form,setForm]=useState({
  purpose:'construction',plate_number:'',contractor_name:'',contact_person:'',contractor_contact:'',
  driver_name:'',driver_license:'',driver_contact:'',helpers:'0',trips_allowed:'1',
  valid_from:'',valid_until:'',declared_weight_kg:''
 });
 const [selectedClass,setSelectedClass]=useState(''),[lines,setLines]=useState([{material_id:'',quantity:'1',notes:''}]);
 const [payMethod,setPayMethod]=useState('bank'),[payRef,setPayRef]=useState('');
 const update=(key,value)=>setForm(s=>({...s,[key]:value}));
 async function load(){
  if(!membership?.property_id||membership.status!=='active')return;
  const sid=membership.subdivision_id;
  const [c,m,p,i]=await Promise.all([
   supabase.from('hoa_delivery_vehicle_classes').select('id,name,active,allowed,fee_per_trip,deposit_amount,max_weight_kg').eq('subdivision_id',sid).order('name'),
   supabase.from('hoa_delivery_materials').select('id,name,default_unit,unit_weight_kg,active,prohibited').eq('subdivision_id',sid).order('name'),
   supabase.from('hoa_delivery_passes').select('id,pass_no,plate_number,status,payment_state,valid_from,valid_until,total_amount,review_note').eq('property_id',membership.property_id).order('created_at',{ascending:false}).limit(35),
   supabase.from('hoa_delivery_invoices').select('pass_id,status,receipt_no').eq('property_id',membership.property_id).limit(35)
  ]);
  for(const x of [c,m,p,i])if(x.error)throw x.error;
  setClasses(c.data||[]);setMaterials(m.data||[]);setPasses(p.data||[]);setInvoices(i.data||[]);
 }
 useEffect(()=>{load().catch(e=>report(e,'Delivery passes unavailable'))},[membership?.id]);
 async function run(fn){if(working)return;setWorking(true);try{await fn();await load();}catch(e){report(e,'Delivery gate pass');}finally{setWorking(false);}}
 function editLine(i,key,value){setLines(prev=>prev.map((x,j)=>j===i?{...x,[key]:value}:x));}
 const allowed=classes.filter(x=>x.active&&x.allowed),catalog=materials.filter(x=>x.active&&!x.prohibited);
 async function submit(){await run(async()=>{
  if(!selectedClass||!lines.length||lines.some(x=>!x.material_id||Number(x.quantity)<=0))throw new Error('Select an allowed truck and at least one valid material.');
  if(!form.valid_from||!form.valid_until)throw new Error('Enter start/end as YYYY-MM-DDTHH:mm');
  const date=s=>new Date(s.trim()+':00+08:00').toISOString();
  const payload={...form,class_id:selectedClass,valid_from:date(form.valid_from),valid_until:date(form.valid_until),
   requester_name:membership.full_name||'Resident',requester_contact:membership.phone||form.contractor_contact,
   helpers:Number(form.helpers)||0,trips_allowed:Number(form.trips_allowed)||1};
  await callHoa('hoa_delivery_create_pass',{p_subdivision:membership.subdivision_id,p_property:membership.property_id,
   p_data:payload,p_materials:lines.map(l=>({...l,quantity:Number(l.quantity),unit:materials.find(m=>m.id===l.material_id)?.default_unit||'pcs'}))});
  Alert.alert('Submitted','HOA staff will review your delivery window and construction documents before approving the pass.');
 });}
 async function qr(pass){await run(async()=>{
  const result=await callHoa('hoa_delivery_issue_qr',{p_pass:pass.id});setIssued({...result,id:pass.id});
  Alert.alert('QR ready','Keep this token or share it securely with your delivery driver. Reissuing revokes the previous token.');
 });}
 async function claim(pass){await run(async()=>{
  if(payRef.trim().length<5)throw new Error('Enter the bank, GCash/Maya or cash reference (5+ characters).');
  await callHoa('hoa_delivery_submit_payment',{p_pass:pass.id,p_method:payMethod,p_reference:payRef.trim()});
  setPayRef('');Alert.alert('Claim submitted','HOA must independently verify payment before gate entry.');
 });}
 async function upload(pass){await run(async()=>{
  const picked=await DocumentPicker.getDocumentAsync({type:['image/jpeg','image/png','application/pdf'],copyToCacheDirectory:true});
  if(picked.canceled||!picked.assets?.length)return;
  const asset=picked.assets[0],kind=['construction','renovation'].includes(form.purpose)?'building_permit':'hoa_approval';
  const ext=asset.mimeType==='application/pdf'?'pdf':asset.mimeType==='image/png'?'png':asset.mimeType==='image/jpeg'?'jpg':null;
  if(!ext||asset.size>10*1024*1024)throw new Error('Use PDF/JPG/PNG up to 10 MB');
  const user=await authenticatedUser();const path=`delivery/${membership.subdivision_id}/${user.id}/${pass.id}/${Date.now()}-${Math.random().toString(16).slice(2)}.${ext}`;
  const bytes=await new File(asset.uri).bytes();
  const {error}=await supabase.storage.from('hoa-delivery').upload(path,bytes,{contentType:asset.mimeType,upsert:false});if(error)throw error;
  await callHoa('hoa_delivery_register_file',{p_pass:pass.id,p_kind:kind,p_path:path,p_filename:asset.name.slice(0,200)});
  Alert.alert('Uploaded','HOA can review the permit or approval file privately.');
 });}
 if(!membership?.property_id||membership.status!=='active')return null;
 return <Card title="Delivery & Construction Gate Pass">
  <Muted>Temporary construction/Elf truck gate passes are not ordinary visitor QR codes. Submit a request, await HOA approval and verified payment, then issue your secure QR.</Muted>
  {allowed.length?<>
   <Heading>Request a delivery</Heading>
   {allowed.map(c=><Choice key={c.id} selected={selectedClass===c.id} onPress={()=>setSelectedClass(c.id)}>{c.name} · {peso(c.fee_per_trip)} / trip · Deposit {peso(c.deposit_amount)} · Max {c.max_weight_kg} kg</Choice>)}
   {[
    ['plate_number','Plate number'],['contractor_name','Contractor or delivery company'],
    ['contact_person','Contractor contact person'],['contractor_contact','Contact phone'],
    ['driver_name','Driver full name'],['driver_license','Driver license number'],['driver_contact','Driver contact'],
    ['valid_from','Entry (YYYY-MM-DDTHH:mm, Manila time)'],['valid_until','Last exit (YYYY-MM-DDTHH:mm, Manila time)'],
    ['trips_allowed','Trips allowed'],['helpers','Number of helpers'],['declared_weight_kg','Declared weight in kg']
   ].map(([key,title])=><View key={key}><Muted>{title}</Muted><Input value={form[key]} onChangeText={t=>update(key,t)}
    placeholder={title} autoCapitalize={key==='plate_number'?'characters':'sentences'} /></View>)}
   <Muted>Purpose</Muted>
   {['construction','renovation','repair','furniture','moving','waste','other'].map(p=><Choice key={p} selected={form.purpose===p} onPress={()=>update('purpose',p)}>{p}</Choice>)}
   <Heading>Materials</Heading>
   {lines.map((line,i)=><View key={i} style={styles.line}>
    {catalog.map(m=><Choice key={m.id} selected={m.id===line.material_id} onPress={()=>editLine(i,'material_id',m.id)}>{m.name}</Choice>)}
    <Input value={line.quantity} onChangeText={v=>editLine(i,'quantity',v)} keyboardType="decimal-pad" placeholder="Quantity"/>
    <Input value={line.notes} onChangeText={v=>editLine(i,'notes',v)} placeholder="Material description / notes"/>
    <Button title="Remove material row" disabled={working||lines.length===1} onPress={()=>setLines(prev=>prev.filter((_,j)=>j!==i))}/>
   </View>)}
   <Button title="Add another material" disabled={working} onPress={()=>setLines(prev=>[...prev,{material_id:'',quantity:'1',notes:''}])}/>
   <Button title="Submit gate pass request" disabled={working||!selectedClass} onPress={submit}/>
  </>:<Muted>Vehicle classes are not yet enabled by HOA administration. Ask the HOA to configure local rules and rates.</Muted>}
  <Heading>My delivery passes</Heading>
  {issued?.token?<View style={styles.line}>
   <Heading>{issued.pass_no} · {issued.plate}</Heading>
   <View style={{padding:SPACE.md,backgroundColor:adminColors.light.surface,alignItems:'center'}}><QRCode value={issued.token} size={adminSizing.qrCodeSize} ecl="M"/></View>
   <Muted>{issued.token}</Muted>
   <Button title="Share delivery QR code" onPress={()=>Share.share({message:`LifeLedger HOA delivery gate pass ${issued.pass_no}\n${issued.token}\nValid to ${issued.until}`}).catch(e=>report(e))}/>
   <Button title="Hide this QR" onPress={()=>setIssued(null)}/>
  </View>:null}
  {passes.map(pass=><View key={pass.id} style={styles.line}>
   <StrongText>{pass.pass_no} · {pass.plate_number} · {pass.status}</StrongText>
   <Muted>{new Date(pass.valid_from).toLocaleString()} – {new Date(pass.valid_until).toLocaleString()}</Muted>
   <Muted>Charge: {peso(pass.total_amount)} · {pass.payment_state}</Muted>
   {pass.review_note?<Muted>HOA note: {pass.review_note}</Muted>:null}
   <Button title="Upload construction permit / HOA approval" disabled={working} onPress={()=>upload(pass)}/>
   {pass.status==='approved'&&pass.payment_state==='unpaid'?<>
    {['cash','bank','gcash','maya'].map(method=><Choice key={method} selected={payMethod===method} onPress={()=>setPayMethod(method)}>{method}</Choice>)}
    <Input placeholder="Official payment reference" value={payRef} onChangeText={setPayRef}/>
    <Button title="Submit payment reference" disabled={working} onPress={()=>claim(pass)}/>
   </>:null}
   {['verified','waived','account_approved'].includes(pass.payment_state)&&['approved','paid'].includes(pass.status)?
    <Button title="Issue / reissue delivery QR" disabled={working} onPress={()=>qr(pass)}/>:null}
   {invoices.find(i=>i.pass_id===pass.id)?.receipt_no?<Muted>Receipt: {invoices.find(i=>i.pass_id===pass.id).receipt_no}</Muted>:null}
  </View>)}
  {!passes.length?<HOAEmpty message="No delivery passes submitted for this household." onAction={load}/>:null}
  <Button title="Refresh delivery passes" disabled={working} onPress={()=>load().catch(e=>report(e))}/>
 </Card>;
}

function HOADeliveryGuardPanel({member,requestPermission,permission}){
 const [token,setToken]=useState(''),[observed,setObserved]=useState(''),[info,setInfo]=useState(null),[scanOpen,setScanOpen]=useState(false);
 const [inside,setInside]=useState([]),[working,setWorking]=useState(false),[entryNotes,setEntryNotes]=useState('');
 const [manualQuery,setManualQuery]=useState(''),[manualResults,setManualResults]=useState([]);
 async function refresh(){if(!member)return;const rows=await callHoa('hoa_delivery_inside',{p_subdivision:member.subdivision_id});setInside(rows||[]);}
 useEffect(()=>{refresh().catch(e=>report(e,'Delivery gate records'))},[member?.subdivision_id]);
 async function run(fn){if(working)return;setWorking(true);try{await fn();await refresh();}catch(e){report(e,'Delivery gate verification');}finally{setWorking(false);}}
 async function verify(){await run(async()=>{const result=await callHoa('hoa_delivery_lookup',{p_token:token.trim()});
  setInfo(result);setObserved(result.plate);});}
 async function enter(){await run(async()=>{
  if(info?.state!=='allowed')throw new Error('A valid, paid, unused pass is required. Scan and verify again.');
  await callHoa('hoa_delivery_checkin',{p_token:token.trim(),p_observed_plate:observed.trim(),p_notes:entryNotes.trim()});
  Alert.alert('Entry recorded','Verified truck entered. Security account and time were saved.');setToken('');setInfo(null);setEntryNotes('');
 });}
 async function leave(id){await run(async()=>{const note=await new Promise(resolve=>Alert.alert('Confirm truck exit',
  'Inspect the plate, materials and road condition. Record departure after the vehicle physically exits.',
  [{text:'Cancel',onPress:()=>resolve(false),style:'cancel'},{text:'Record exit',onPress:()=>resolve(true)}]));
  if(!note)return;await callHoa('hoa_delivery_checkout',{p_trip:id,p_notes:'Vehicle physically departed',p_damage:null});
  Alert.alert('Exit recorded','Inspection recorded. Administrator may reconcile any road/damage deposit.');
 });}
 async function manualSearch(){await run(async()=>{
  if(manualQuery.trim().length<3)throw new Error('Enter at least 3 plate or pass-number characters');
  const rows=await callHoa('hoa_delivery_guard_search',{p_subdivision:member.subdivision_id,p_query:manualQuery.trim()});
  setManualResults(rows||[]);
 });}
 async function manualEntry(pass){await run(async()=>{
  await callHoa('hoa_delivery_manual_checkin',{p_pass:pass.pass_id,p_observed_plate:observed.trim(),
   p_notes:'Manual ID and vehicle verification at security gate'});
  Alert.alert('Manual entry recorded','A guard-authorized, audited trip was recorded.');
  setManualResults([]);setManualQuery('');setObserved('');
 });}
 if(!member)return null;
 return <Card title="Delivery & Construction Truck Gate">
  <Muted>Scan an LLDEL QR to verify payment, plate number, approved dates, permitted materials and remaining trips. Never authorize a vehicle from the QR picture alone.</Muted>
  <CameraScanner isOpen={scanOpen} onScan={data=>{setScanOpen(false);setToken(data);setInfo(null);}}
   onClose={()=>setScanOpen(false)} onOpen={async()=>{if(!permission?.granted){const x=await requestPermission();if(!x.granted)return Alert.alert('Camera required','Use manual token entry instead.');}setScanOpen(true);}}
   openLabel="Scan delivery/construction QR" cancelLabel="Cancel delivery scan"/>
  <Input autoCapitalize="none" autoCorrect={false} placeholder="LLDEL- QR token" value={token} onChangeText={v=>{setToken(v);setInfo(null);}}/>
  <Button title="Verify delivery pass" disabled={working||!token.trim()} onPress={verify}/>
  {info?<View style={styles.line}>
   <Heading>{info.pass_no} · {info.plate}</Heading>
   <StatusText>{info.state==='allowed'?'ALLOWED — check physical vehicle':'DENIED / NOT READY: '+info.state}</StatusText>
   <Muted>{info.vehicle_class} · Driver: {info.driver} · Company: {info.contractor}</Muted>
   <Muted>Valid {new Date(info.window_start).toLocaleString()} – {new Date(info.window_end).toLocaleString()}</Muted>
   <Muted>Trips used {info.trips_used} / {info.trips_allowed}</Muted>
   {(info.materials||[]).map((m,i)=><Muted key={i}>Cargo: {m.name} · {m.qty} {m.unit}</Muted>)}
   {info.state==='allowed'?<>
    <Input placeholder="Observed plate number" value={observed} onChangeText={setObserved} autoCapitalize="characters"/>
    <Input placeholder="Gate inspection notes (optional)" value={entryNotes} onChangeText={setEntryNotes}/>
    <Button title="Confirm physical check and record ENTRY" disabled={working} onPress={()=>Alert.alert('Authorize entry?',
     'Plate, driver, class and cargo must match this approved pass.',[
     {text:'Cancel',style:'cancel'},{text:'Record entry',onPress:enter}])}/>
   </>:null}
  </View>:null}
  <Heading>Manual fallback: search by plate or gate pass number</Heading>
  <Input placeholder="Plate or DL- pass number (at least 3 chars)" value={manualQuery} onChangeText={v=>{setManualQuery(v);setManualResults([]);}}/>
  <Button title="Find authorized truck pass" disabled={working||manualQuery.length<3} onPress={manualSearch}/>
  {manualResults.map(pass=><View key={pass.pass_id} style={styles.line}>
   <StrongText>{pass.pass_no} · {pass.plate_number} · {pass.status}</StrongText>
   <Muted>{pass.vehicle_class} · Driver {pass.driver_name} · {pass.payment_state}</Muted>
   <Muted>{pass.trips_used} of {pass.trips_allowed} trips used · {new Date(pass.valid_from).toLocaleString()} to {new Date(pass.valid_until).toLocaleString()}</Muted>
   <Input placeholder="Observed plate (must match)" value={observed} onChangeText={setObserved} autoCapitalize="characters"/>
   <Button title="Record MANUAL entry after ID and vehicle check" disabled={working||observed.trim().toUpperCase()!==pass.plate_number}
    onPress={()=>Alert.alert('Manual authorization','Have you checked the physical plate, driver identity, cargo and permit?',[
     {text:'Cancel',style:'cancel'},{text:'Authorize',onPress:()=>manualEntry(pass)}])}/>
  </View>)}
  <Heading>Delivery trucks inside now</Heading>
  {inside.map(t=><View key={t.trip_id} style={styles.line}>
   <StrongText>{t.plate_number} · {t.vehicle_class}</StrongText>
   <Muted>{t.pass_no} · Entered {new Date(t.entered_at).toLocaleString()}</Muted>
   <Button title="Record EXIT after inspection" disabled={working} onPress={()=>leave(t.trip_id)}/>
  </View>)}
  {!inside.length?<Muted>No delivery trucks currently inside.</Muted>:null}
  <Button title="Refresh delivery gate status" disabled={working} onPress={()=>refresh().catch(e=>report(e))}/>
 </Card>;
}

export function HOAEntryScreen(){
 const choose=usePortalMode(s=>s.choose);
 return <ScrollView style={styles.page}><Text style={styles.title}>LifeLedger HOA</Text>
  <Muted>HOA resident and security services have their own sign-in experience. HOA permissions are always verified by the backend.</Muted>
  <Button title="Open resident portal" onPress={()=>choose('resident').catch(e=>report(e))}/>
  <Button title="Open security guard portal" onPress={()=>choose('guard').catch(e=>report(e))}/>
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
    if(!sender.trim()||!bankRef.trim()||!paidAt.trim())throw new Error('Enter the sender, bank reference and payment date/time');
    if(!/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(paidAt.trim()))throw new Error('Use YYYY-MM-DD HH:mm in Philippine time');
    const when=new Date(paidAt.trim().replace(' ','T')+':00+08:00');
    if(!Number.isFinite(when.getTime()))throw new Error('Invalid payment date/time');
    submissionId=await callHoa('hoa_online_create_payment',{
      p_charge:charge.id,p_method:methodId,p_reference:bankRef.trim(),p_amount:Number(charge.amount),
      p_paid_at:when.toISOString(),p_sender:sender.trim()
    });
    setPast({id:submissionId,status:'draft_upload'});
   }
   await uploadFiles(submissionId);
   await callHoa('hoa_online_finalize_payment',{p_submission:submissionId});
   setProofs([]);await load();await onRefresh?.();
   Alert.alert('Proof submitted','Your HOA payment is pending independent verification. Keep the original transfer receipt.');
  }catch(err){setErrorText(err.message);Alert.alert('Payment not completed',err.message+'\nYou may retry without repeating a successful bank transfer.');}
  finally{setWorking(false);}
 }
 async function cancel(){
  if(!past||working)return;Alert.alert('Cancel payment request?',
   'This only cancels verification, not the transfer at your bank.',[
    {text:'Keep request',style:'cancel'},
    {text:'Cancel request',style:'destructive',onPress:async()=>{
     setWorking(true);try{await callHoa('hoa_online_cancel_payment',{p_submission:past.id,p_reason:'Cancelled by resident after submitting'});await load();await onRefresh?.();}
     catch(e){report(e,'Unable to cancel');}finally{setWorking(false);}
    }}]);
 }
 const resubmission=past?.status==='needs_resubmission';
 const resumeDraft=past?.status==='draft_upload';
 const canSubmit=charge.status==='unpaid'||resumeDraft||resubmission;
 return <View style={{marginVertical:SPACE.sm}}>
  <Button title={open?'Close online payment':'Pay Now — Official QR / bank transfer'} onPress={()=>setOpen(v=>!v)}/>
  {open?<View style={[styles.card,{padding:SPACE.lg,marginTop:SPACE.sm}]}>
    <StrongText>{peso(charge.amount)} · Due {shortDate(charge.due_date)}</StrongText>
    <Muted style={{color:C.muted}}>Only pay to the accounts shown here. HOA will never ask you to send money to another account.</Muted>
    <Muted>Use this unique invoice memo/reference in the transfer: {reference}</Muted>
    {past?<View style={styles.line}>
      <StatusText>Previous submission: {past.status.replaceAll('_',' ')}</StatusText>
      {past.review_note?<Muted>Staff note: {past.review_note}</Muted>:null}
    </View>:null}
    {charge.status==='pending_verification'&&!resubmission&&!resumeDraft?<Muted>Your payment is under review. Do not transfer money a second time.</Muted>:null}
    {past?.status==='rejected'&&charge.status==='unpaid'?<Button
      title="Resubmit corrected receipt for the SAME transfer"
      disabled={working} onPress={async()=>{
        setWorking(true);try{
          await callHoa('hoa_online_reopen_rejected',{p_submission:past.id});await load();await onRefresh?.();
          Alert.alert('Resubmission ready','Upload new evidence of the same bank transfer. Do not send the money again.');
        }catch(e){report(e,'Unable to reopen rejected proof');}finally{setWorking(false);}
      }}/>:null}
    {canSubmit?<>
      {!resumeDraft&&!resubmission?<>
        <Heading>Official payment destination</Heading>
        {methods.length?methods.map(m=><Choice key={m.id} selected={m.id===methodId} onPress={()=>setMethodId(m.id)}>
          {m.name} · {m.provider}
        </Choice>):<Muted>No active online payment methods. Contact your HOA office.</Muted>}
        {method?<>
          <Text selectable style={{fontWeight:'700'}}>{method.account_name} · {method.account_number}</Text>
          <Button title="Share official payment account details" onPress={()=>Share.share({message:
            `HOA payment destination: ${method.name}\n${method.account_name}\n${method.account_number}\nInvoice memo: ${reference}`
          }).catch(e=>report(e))}/>
          <Muted>Provider: {method.provider||method.method_type}</Muted>
          {qrURL?<TouchableOpacity onPress={()=>Linking.openURL(qrURL)}>
            <Image accessibilityLabel="Official HOA payment QR" source={{uri:qrURL}}
              resizeMode="contain" style={{width:'100%',height:adminSizing.qrImageHeight,backgroundColor:adminColors.light.surface,borderRadius:adminRadii.md}}/>
            <Muted>Tap QR to enlarge or save with your phone.</Muted>
          </TouchableOpacity>:<View style={{height:adminSizing.emptyPreviewHeight,alignItems:'center',justifyContent:'center'}}>
            <Muted>QR unavailable. Use the written account details or ask the HOA office.</Muted>
          </View>}
          <Muted>{method.instructions||'Include the invoice memo with your transfer.'}</Muted>
        </>:null}
        <Input placeholder="Sender / bank account holder name" value={sender} onChangeText={setSender} maxLength={150}/>
        <Input placeholder="Bank / wallet transaction reference" value={bankRef} onChangeText={setBankRef} maxLength={120}/>
        <Input placeholder="Paid date/time (YYYY-MM-DD HH:mm PH time)" value={paidAt} onChangeText={setPaidAt}/>
      </>:<Muted>Resume upload for your existing transfer. Do not send another payment.</Muted>}
      <Button title={'Choose receipt images/PDFs'+(proofs.length?` (${proofs.length} selected)`:'')} disabled={working} onPress={()=>pickProof().catch(e=>report(e))}/>
      {proofs.map((f,i)=><View key={i} style={{minHeight:adminSizing.mobileTouchTarget,marginVertical:SPACE.xs}}>
        <Muted>{f.name} · {((f.size||0)/1024).toFixed(0)} KB</Muted>
        {f.mimeType?.startsWith('image/')?<Image source={{uri:f.uri}}
          resizeMode="contain" style={{width:'100%',height:adminSizing.proofPreviewHeight,backgroundColor:adminColors.light.surface,borderRadius:adminRadii.sm}}/>:null}
      </View>)}
      <Button title={working?'Uploading receipt…':resubmission?'Resubmit new receipt':resumeDraft?'Complete pending receipt upload':'Submit receipt for verification'}
        disabled={working||!proofs.length||(!methodId&&!resumeDraft&&!resubmission)} onPress={submit}/>
      {past&&['draft_upload','needs_resubmission'].includes(past.status)?
        <Button variant="danger" title="Cancel payment request" disabled={working} onPress={cancel}/>:null}
    </>:null}
    {past?.status==='pending'?<Button variant="danger" title="Cancel pending verification" disabled={working} onPress={cancel}/>:null}
    {errorText?<Text style={{color:C.danger,marginTop:SPACE.sm}}>{errorText}</Text>:null}
  </View>:null}
 </View>;
}

export function HOAResidentScreen({section='all'}){
 const { online: hoaOnline, retry: retryHOAConnection } = useHOAConnectivity();
 const [loading,setLoading]=useState(true),[signedIn,setSignedIn]=useState(true),[working,setWorking]=useState(false),[members,setMembers]=useState([]),[selectedId,setSelectedId]=useState(null);
 const [properties,setProperties]=useState([]),[property,setProperty]=useState(''),[matchedAddress,setMatchedAddress]=useState(null),[address,setAddress]=useState({subdivision:'',phase:'',block:'',lot:''}),[name,setName]=useState(''),[phone,setPhone]=useState('');
 const [residentImages,setResidentImages]=useState({});
 const [announcements,setAnnouncements]=useState([]),[alerts,setAlerts]=useState([]),[schedules,setSchedules]=useState([]),[charges,setCharges]=useState([]),[feeTypes,setFeeTypes]=useState([]),[documents,setDocuments]=useState([]);
 const [requests,setRequests]=useState([]),[docType,setDocType]=useState(''),[purpose,setPurpose]=useState(''),[paymentRefs,setPaymentRefs]=useState({});
 const [attachments,setAttachments]=useState([]),[promptText,setPromptText]=useState({});
 const [issuedDocuments,setIssuedDocuments]=useState([]);
 const [visitorPasses,setVisitorPasses]=useState([]),[issuedVisitor,setIssuedVisitor]=useState(null),[pushToken,setPushToken]=useState(null);
 const [visitorName,setVisitorName]=useState(''),[visitorPurpose,setVisitorPurpose]=useState('Visit'),[visitorPlate,setVisitorPlate]=useState('');
 const [myVehicles,setMyVehicles]=useState([]),[myStickers,setMyStickers]=useState([]);
 const [electionNotices,setElectionNotices]=useState([]),[electionCandidates,setElectionCandidates]=useState([]),[pastOfficers,setPastOfficers]=useState([]);
 const [electionEligibility,setElectionEligibility]=useState({}),[practiceChoices,setPracticeChoices]=useState({});
 const [vehicleType,setVehicleType]=useState('car'),[vehicleMake,setVehicleMake]=useState(''),[vehicleModel,setVehicleModel]=useState(''),[vehicleColor,setVehicleColor]=useState(''),[vehiclePlate,setVehiclePlate]=useState('');
 const [vehiclePaymentRefs,setVehiclePaymentRefs]=useState({}),[rejectedVehicleDrafts,setRejectedVehicleDrafts]=useState({});
 const [receipts,setReceipts]=useState([]),[serviceTickets,setServiceTickets]=useState([]),[facilities,setFacilities]=useState([]),[bookings,setBookings]=useState([]);
 const [inbox,setInbox]=useState([]),[notificationPreferences,setNotificationPreferences]=useState({announcement_enabled:true,collection_enabled:true,payment_enabled:true});
 const [ticketCategory,setTicketCategory]=useState('repair'),[ticketTitle,setTicketTitle]=useState(''),[ticketDetails,setTicketDetails]=useState(''),[ticketLocation,setTicketLocation]=useState('');
 const [bookingFacility,setBookingFacility]=useState(''),[bookingStart,setBookingStart]=useState(''),[bookingEnd,setBookingEnd]=useState(''),[bookingPurpose,setBookingPurpose]=useState('');
 const [visitDate,setVisitDate]=useState(todayLocal()),[visitTime,setVisitTime]=useState(()=>{
  const d=new Date(Date.now()+5*60*1000);return `${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`;
 }),[visitHours,setVisitHours]=useState('4');
 const membership=members.find(m=>m.id===selectedId)||members[0]||null;
 const prop=properties.find(p=>p.id===membership?.property_id);
 function clearProtectedResidentData(){
  setResidentImages({});
  setIssuedDocuments([]);setMyVehicles([]);setMyStickers([]);
  setElectionNotices([]);setElectionCandidates([]);setPastOfficers([]);
  setElectionEligibility({});setPracticeChoices({});
 }
 async function load(){setLoading(true);try{
  const user=await authenticatedUser();setSignedIn(true);
  const [ms,pr]=await Promise.all([
   supabase.from('hoa_memberships').select('id,subdivision_id,property_id,role,status,full_name').eq('user_id',user.id).eq('role','resident').order('created_at'),
   supabase.from('hoa_properties').select('id,block,lot,subdivision_id,phase_id').limit(500)]);
  if(ms.error)throw ms.error;if(pr.error)throw pr.error;
  setMembers(ms.data||[]);setProperties(pr.data||[]);
  const cachedToken=await AsyncStorage.getItem(`hoaPush:${user.id}`);
  if(cachedToken){const {data:registered,error:regError}=await supabase.from('hoa_push_tokens').select('id').eq('user_id',user.id).eq('token',cachedToken).limit(1);
   if(regError)throw regError;setPushToken(registered?.length?cachedToken:null);
  } else setPushToken(null);
  const m=(ms.data||[]).find(x=>x.id===selectedId)||ms.data?.[0];setSelectedId(m?.id||null);
  if(!m){clearProtectedResidentData();return;}
  if(m.status!=='active'){clearProtectedResidentData();
   const ea=await supabase.from('hoa_private_attachments').select('id,display_name,kind,reference_id').eq('kind','residency').eq('reference_id',m.id);
   if(ea.error)throw ea.error;setAttachments(ea.data||[]);return;
  }
  const [a,c,f,t,r,al,at,sch,vp,issued,vehicles,stickers,electionRows,candidateRows,officerRows]=await Promise.all([
   supabase.from('hoa_announcements').select('id,title,body,phase_id,published_at').eq('subdivision_id',m.subdivision_id).order('published_at',{ascending:false}).limit(25),
   supabase.from('hoa_charges').select('id,fee_type_id,amount,due_date,status').eq('property_id',m.property_id).order('due_date',{ascending:true}),
   supabase.from('hoa_fee_types').select('id,name').eq('subdivision_id',m.subdivision_id),
   supabase.from('hoa_document_types').select('id,name,requirements,fee,active,template_path,template_filename').eq('subdivision_id',m.subdivision_id),
   supabase.from('hoa_document_requests').select('id,type_id,purpose,status,staff_note,created_at').eq('subdivision_id',m.subdivision_id).eq('resident_id',user.id).order('created_at',{ascending:false}).limit(40),
   supabase.from('hoa_collection_alerts').select('id,phase_id,event_type,title,body,created_at').eq('subdivision_id',m.subdivision_id).order('created_at',{ascending:false}).limit(20),
   supabase.from('hoa_private_attachments').select('id,kind,reference_id,display_name').eq('subdivision_id',m.subdivision_id).eq('uploader_id',user.id),
   supabase.from('hoa_collection_schedules').select('id,phase_id,day_of_week,scheduled_time').eq('subdivision_id',m.subdivision_id).eq('active',true),
   supabase.from('hoa_visitor_passes').select('id,visitor_name,purpose,vehicle_plate,valid_from,valid_until,status,created_at').eq('subdivision_id',m.subdivision_id).eq('resident_id',user.id).order('created_at',{ascending:false}).limit(30),
   supabase.from('hoa_issued_documents').select('request_id,object_path,filename,uploaded_at,released_at').eq('subdivision_id',m.subdivision_id).eq('resident_id',user.id).limit(40),
   supabase.from('hoa_vehicles').select('id,plate_number,vehicle_type,make,model,color,status,review_note,fee_amount,payment_status,created_at').eq('subdivision_id',m.subdivision_id).eq('resident_id',user.id).order('created_at',{ascending:false}).limit(40),
   supabase.from('hoa_vehicle_stickers').select('id,vehicle_id,serial,issued_at,expires_at,revoked_at').eq('subdivision_id',m.subdivision_id).order('issued_at',{ascending:false}).limit(100),
   supabase.from('hoa_elections').select('id,title,scheduled_on,description,status').eq('subdivision_id',m.subdivision_id).eq('status','announced').order('scheduled_on',{ascending:false}).limit(25),
   supabase.from('hoa_election_candidates').select('id,election_id,full_name,position,profile,status').eq('subdivision_id',m.subdivision_id).eq('status','qualified').limit(200),
   supabase.rpc('hoa_public_officer_directory',{p_subdivision:m.subdivision_id})
  ]);
  for(const result of [a,c,f,t,r,al,at,sch,vp,issued,vehicles,stickers,electionRows,candidateRows,officerRows])if(result.error)throw result.error;
  setAnnouncements(a.data||[]);setCharges(c.data||[]);setFeeTypes(f.data||[]);setDocuments(t.data||[]);
  setRequests(r.data||[]);setAlerts(al.data||[]);setAttachments(at.data||[]);setSchedules(sch.data||[]);setVisitorPasses(vp.data||[]);setIssuedDocuments(issued.data||[]);setMyVehicles(vehicles.data||[]);setMyStickers(stickers.data||[]);
  setElectionNotices(electionRows.data||[]);setElectionCandidates(candidateRows.data||[]);setPastOfficers(officerRows.data||[]);
  // Only the signed-in resident's own voter status is exposed by this RPC.
  // No ballots are ever submitted or stored by the preview below.
  const eligibilityResults=await Promise.all((electionRows.data||[]).map(async e=>{
   const data=await callHoa('hoa_my_election_eligibility',{p_election:e.id});return [e.id,data];
  }));
  setElectionEligibility(Object.fromEntries(eligibilityResults));
  const [rec,tickets,facilityRows,bookingRows,notificationRows,pref]=await Promise.all([
   supabase.from('hoa_payment_receipts').select('id,receipt_number,amount,issued_at,property_id').eq('subdivision_id',m.subdivision_id).eq('property_id',m.property_id).order('issued_at',{ascending:false}).limit(50),
   supabase.from('hoa_service_tickets').select('id,category,title,details,location_details,status,priority,staff_note,created_at').eq('subdivision_id',m.subdivision_id).eq('resident_id',user.id).order('created_at',{ascending:false}).limit(50),
   supabase.from('hoa_facilities').select('id,name,description,booking_fee,active').eq('subdivision_id',m.subdivision_id).eq('active',true),
   supabase.from('hoa_facility_bookings').select('id,facility_id,starts_at,ends_at,status,purpose,review_note').eq('subdivision_id',m.subdivision_id).eq('resident_id',user.id).order('created_at',{ascending:false}).limit(50),
   supabase.from('hoa_notification_inbox').select('id,category,title,body,read_at,created_at').eq('subdivision_id',m.subdivision_id).eq('user_id',user.id).order('created_at',{ascending:false}).limit(70),
   supabase.from('hoa_notification_preferences').select('announcement_enabled,collection_enabled,payment_enabled').eq('subdivision_id',m.subdivision_id).eq('user_id',user.id).maybeSingle()
  ]);
  for(const x of [rec,tickets,facilityRows,bookingRows,notificationRows,pref])if(x.error)throw x.error;
  setReceipts(rec.data||[]);setServiceTickets(tickets.data||[]);setFacilities(facilityRows.data||[]);setBookings(bookingRows.data||[]);
  setInbox(notificationRows.data||[]);setNotificationPreferences(pref.data||{announcement_enabled:true,collection_enabled:true,payment_enabled:true});
  // Media is optional: existing resident screens remain functional before the staged migration is applied.
  const mediaTargets=[...(a.data||[]).map(row=>row.id),...(facilityRows.data||[]).map(row=>row.id)];
  const nextImages={};
  if(mediaTargets.length){
   const {data:assets,error:assetError}=await supabase.from('hoa_visual_assets')
    .select('id,target_id,target_type,object_path,caption,created_at')
    .eq('subdivision_id',m.subdivision_id).in('target_id',mediaTargets)
    .order('created_at',{ascending:false}).limit(150);
   if(!assetError){
    // Signed URLs are short-lived and never persisted in AsyncStorage or other device storage.
    const imageResults=await Promise.all((assets||[]).map(async media=>{
     const {data,error}=await supabase.storage.from('hoa-visual-assets').createSignedUrl(media.object_path,300);
     return error||!data?.signedUrl?null:{...media,url:data.signedUrl};
    }));
    for(const photo of imageResults.filter(Boolean)){
     (nextImages[photo.target_id]??=[]).push(photo);
    }
   }
  }
  setResidentImages(nextImages);
  setBookingFacility(old=>facilityRows.data?.some(f=>f.id===old)?old:facilityRows.data?.[0]?.id||'');
  const available=(t.data||[]).filter(x=>x.active);
  setDocType(old=>available.some(x=>x.id===old)?old:(available[0]?.id||''));
 }catch(e){if(String(e.message).includes('Sign in'))setSignedIn(false);report(e,'Unable to load resident services');}finally{setLoading(false);}}
 const residentScreenFocused=useIsFocused();
 useEffect(()=>{
  if(hoaOnline!==true||!residentScreenFocused)return;
  // Refreshes image links on screen focus; avoids storing signed URLs on disk.
  load();
 },[selectedId,hoaOnline,residentScreenFocused]);
 useEffect(()=>{
  if(hoaOnline!==true||!residentScreenFocused)return;
  const subscription=AppState.addEventListener('change',state=>{
   if(state==='active')load().catch(error=>report(error,'Unable to refresh HOA photos'));
  });
  return ()=>subscription.remove();
 },[selectedId,hoaOnline,residentScreenFocused]);

 async function run(fn){if(working)return;setWorking(true);try{await fn();await load();}catch(e){report(e);}finally{setWorking(false);}}
 function updateAddress(field,value){setAddress(prev=>({...prev,[field]:value}));setProperty('');setMatchedAddress(null);}
 async function findAddress(){
  if(working)return;
  setWorking(true);
  try{
   const addressProblem=validateResidentAddress(address);
   if(addressProblem)throw new Error(addressProblem);
   const data=await callHoa('hoa_find_property_for_application',{
    p_subdivision_name:address.subdivision.trim(),p_phase_name:address.phase.trim(),
    p_block:address.block.trim(),p_lot:address.lot.trim()
   });
   if(!data?.property_id)throw new Error(data?.reason==='ambiguous'?'Multiple subdivisions match this address. Ask the HOA to provide a unique subdivision identifier.':'Registered property not found. Confirm your address with the HOA office.');
   setProperty(data.property_id);
   setMatchedAddress(data);
  }catch(e){report(e,'Unable to verify address');}finally{setWorking(false);}
 }
 async function apply(){await run(async()=>{
  if(!property||!matchedAddress)throw new Error('Verify your registered subdivision address first.');
  const detailsProblem=validateResidentDetails(name,phone);
  if(detailsProblem)throw new Error(detailsProblem);
  await callHoa('hoa_apply_resident',{p_property:property,p_name:name.trim(),p_phone:phone.trim()});Alert.alert('Application submitted','Upload residency evidence, then HOA staff must independently verify your address.');
 });}
 async function uploadEvidence(m){await run(async()=>{
  const user=await authenticatedUser();const file=await privateUpload('residency',m.subdivision_id,user.id,m.id);
  if(file)Alert.alert('Evidence uploaded',`${file} was added for private HOA verification.`);
 });}
 async function requestDocument(){await run(async()=>{
  if(!docType||purpose.trim().length<5)throw new Error('Choose a document and explain your purpose (at least 5 characters).');
  await callHoa('hoa_request_document',{p_type:docType,p_purpose:purpose.trim()});setPurpose('');Alert.alert('Submitted','You can upload supporting documents using the new request below.');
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
  if(file)Alert.alert('Document attached',file);
 });}
 async function createTicket(){await run(async()=>{
  if(!membership?.property_id)throw new Error('A verified address is required.');
  await callHoa('hoa_create_service_ticket',{p_property:membership.property_id,p_category:ticketCategory,p_title:ticketTitle.trim(),p_details:ticketDetails.trim(),p_location:ticketLocation.trim()});setTicketTitle('');setTicketDetails('');setTicketLocation('');Alert.alert('Request sent','Your ticket is now available for HOA staff review.');
 });}
 async function requestFacility(){await run(async()=>{
  if(!bookingFacility)throw new Error('Choose a facility.');
  const parseLocal = value => /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(value.trim()) ? new Date(value.trim().replace(' ','T')+':00') : new Date(NaN);
  const start=parseLocal(bookingStart),end=parseLocal(bookingEnd);
  if(!Number.isFinite(+start)||!Number.isFinite(+end))throw new Error('Enter dates in YYYY-MM-DD HH:mm format.');
  await callHoa('hoa_book_facility',{p_facility:bookingFacility,p_property:membership.property_id,p_start:start.toISOString(),p_end:end.toISOString(),p_purpose:bookingPurpose.trim()});setBookingPurpose('');Alert.alert('Reservation submitted','HOA staff must review the request before it is confirmed.');
 });}
 async function cancelFacility(row){await run(async()=>{await callHoa('hoa_cancel_facility_booking',{p_booking:row.id});});}
 async function markNoticeRead(row){await run(async()=>{await callHoa('hoa_mark_notification_read',{p_id:row.id});});}
 async function toggleNotificationPref(name){await run(async()=>{
  const next={...notificationPreferences,[name]:!notificationPreferences[name]};
  await callHoa('hoa_set_notification_preferences',{p_subdivision:membership.subdivision_id,p_announcements:next.announcement_enabled,p_collection:next.collection_enabled,p_payments:next.payment_enabled});
 });}
 async function submitPayment(c){await run(async()=>{
  const ref=(paymentRefs[c.id]||'').trim();if(ref.length<5)throw new Error('Enter a valid bank/cash payment reference.');
  await callHoa('hoa_submit_payment_claim',{p_charge:c.id,p_reference:ref});setPaymentRefs(prev=>({...prev,[c.id]:''}));
  Alert.alert('Payment submitted','Your payment is pending independent verification by HOA staff.');
 });}
 async function enablePush(){await run(async()=>{
  const user=await authenticatedUser();
  if(Platform.OS==='android')await Notifications.setNotificationChannelAsync('hoa-alerts',{
   name:'HOA announcements & collection',importance:Notifications.AndroidImportance.DEFAULT
  });
  let perms=await Notifications.getPermissionsAsync();
  if(!perms.granted)perms=await Notifications.requestPermissionsAsync();
  if(!perms.granted)throw new Error('Notifications permission was not granted. You can still read in-app HOA alerts.');
  const projectId=Constants.expoConfig?.extra?.eas?.projectId;
  if(!projectId)throw new Error('Configure the EAS project ID before enabling remote notifications.');
  const deviceToken=(await Notifications.getExpoPushTokenAsync({projectId})).data;
  await callHoa('hoa_register_push_token',{p_token:deviceToken,p_platform:Platform.OS});
  await AsyncStorage.setItem(`hoaPush:${user.id}`,deviceToken);setPushToken(deviceToken);
  Alert.alert('HOA notifications enabled','This device can receive collection, announcement and payment reminders after the server dispatcher is deployed.');
 });}
 async function disablePush(){await run(async()=>{
  if(!pushToken)return;
  const user=await authenticatedUser();
  await callHoa('hoa_unregister_push_token',{p_token:pushToken});
  await AsyncStorage.removeItem(`hoaPush:${user.id}`);setPushToken(null);
  Alert.alert('HOA push disabled','This device will no longer receive HOA push alerts from LifeLedger.');
 });}
 async function applyVehicle(){await run(async()=>{
  if(!membership||membership.status!=='active')throw new Error('An approved resident membership is required.');
  if(!vehiclePlate.trim()||!vehicleMake.trim()||!vehicleModel.trim()||!vehicleColor.trim())throw new Error('Complete all vehicle details.');
  await callHoa('hoa_apply_vehicle',{
    p_property:membership.property_id,p_plate:vehiclePlate.trim(),p_type:vehicleType,
    p_make:vehicleMake.trim(),p_model:vehicleModel.trim(),p_color:vehicleColor.trim()
  });
  setVehiclePlate('');setVehicleMake('');setVehicleModel('');setVehicleColor('');
  Alert.alert('Application created','Upload proof of registration for staff review. A physical sticker is issued only after approval and any applicable payment.');
 });}
 async function uploadVehicleProof(v){await run(async()=>{
  const user=await authenticatedUser();
  const file=await privateUpload('vehicle',membership.subdivision_id,user.id,v.id);
  if(file)Alert.alert('Proof uploaded',`${file} is stored privately for HOA reviewers.`);
 });}
 async function submitVehiclePayment(v){await run(async()=>{
  const reference=(vehiclePaymentRefs[v.id]||'').trim();
  if(reference.length<5)throw new Error('Provide a valid payment reference (5 or more characters).');
  await callHoa('hoa_submit_vehicle_payment',{p_vehicle:v.id,p_reference:reference});
  setVehiclePaymentRefs(old=>({...old,[v.id]:''}));
  Alert.alert('Payment reference submitted','The HOA must independently confirm receipt before issuing a sticker.');
 });}
 async function resubmitVehicle(v){await run(async()=>{
  const draft=rejectedVehicleDrafts[v.id]||{};
  await callHoa('hoa_resubmit_vehicle',{
   p_vehicle:v.id,p_plate:draft.plate_number||v.plate_number,p_type:draft.vehicle_type||v.vehicle_type,
   p_make:draft.make||v.make,p_model:draft.model||v.model,p_color:draft.color||v.color
  });
  setRejectedVehicleDrafts(prev=>({...prev,[v.id]:{}}));
  Alert.alert('Resubmitted','Your corrected vehicle application is pending review. Update supporting evidence if needed.');
 });}
 async function issueVisitor(){await run(async()=>{
  if(!membership?.id || membership.status!=='active')throw new Error('Verified resident access is required.');
  if(!/^\d{4}-\d{2}-\d{2}$/.test(visitDate)||!/^([01]\d|2[0-3]):[0-5]\d$/.test(visitTime))throw new Error('Use YYYY-MM-DD for the date and 24-hour HH:mm for time.');
  const from=new Date(`${visitDate}T${visitTime}:00`);
  const hours=Number(visitHours);
  if(!Number.isFinite(from.getTime())||!Number.isFinite(hours)||hours<0.25||hours>168)throw new Error('Enter a real date/time and a duration from 0.25 to 168 hours (7 days).');
  const until=new Date(from.getTime()+hours*3600000);
  const data=await callHoa('hoa_issue_visitor_pass',{
   p_membership:membership.id,p_visitor_name:visitorName.trim(),p_purpose:visitorPurpose.trim(),
   p_vehicle_plate:visitorPlate.trim(),p_valid_from:from.toISOString(),p_valid_until:until.toISOString()
  });
  setIssuedVisitor(data);setVisitorName('');setVisitorPlate('');
  Alert.alert('Visitor QR created','Show this QR or share the pass code with your visitor now. The private QR cannot be recovered later.');
 });}
 async function revokeVisitor(pass){await run(async()=>{
  await callHoa('hoa_revoke_visitor_pass',{p_pass:pass.id});
  if(issuedVisitor?.id===pass.id)setIssuedVisitor(null);
  Alert.alert('QR revoked','This visitor pass will no longer authorize new entry.');
 });}
 async function shareVisitor(){if(!issuedVisitor?.qr_token)return;
  try{await Share.share({message:`LifeLedger HOA Visitor Pass for ${issuedVisitor.visitor_name}\nValid: ${new Date(issuedVisitor.valid_from).toLocaleString()} – ${new Date(issuedVisitor.valid_until).toLocaleString()}\nShow this one-time visitor QR/code to subdivision security:\n${issuedVisitor.qr_token}`});}
  catch(e){report(e,'Unable to share visitor pass');}}
 if(hoaOnline !== true) return <HOAOnlineOnlyNotice online={hoaOnline} onRetry={retryHOAConnection}/>;
 if(loading)return <View style={styles.page}><ActivityIndicator size="large"/><Muted>Loading HOA records…</Muted></View>;
 if(signedIn && membership && membership.status !== 'active') {
  // HOA approval is read from the existing protected membership query on each load.
  // No unapproved resident services are mounted here.
  return <ResidentApprovalStatusScreen
   membership={membership}
   memberships={members}
   attachments={attachments}
   working={working}
   onUploadEvidence={() => uploadEvidence(membership)}
   onRefresh={load}
   onSelectMembership={(id) => { setSelectedId(id); setIssuedVisitor(null); }}
  />;
 }

 return <ScrollView style={styles.page} keyboardShouldPersistTaps="handled"
 contentContainerStyle={{paddingBottom:SPACE['2xl'],width:'100%',maxWidth:LAYOUT.contentMaxWidth,alignSelf:'center'}}><Text style={styles.title}>HOA Resident Services</Text>
 {(section==='all'||section==='home') && signedIn ? <QuickStartCard context={membership?.status==='active'?'resident-active':'resident-application'}
  title={membership?.status==='active'?'Make the most of HOA services':'Apply for HOA access'}
  steps={membership?.status==='active'
   ? ['Review HOA announcements and collection schedules.', 'Check dues and payment instructions before paying.', 'Request documents, passes, or facilities as needed.']
   : ['Find your exact subdivision, phase, block, and lot.', 'Submit your residency application with accurate details.', 'Upload evidence if requested and wait for HOA approval.']} /> : null}
 {!signedIn?<Card title="LifeLedger sign-in required"><Muted>Sign in with a confirmed Supabase/LifeLedger account before applying for an HOA membership.</Muted></Card>:<>
 {members.length>1?<Card title="Select your HOA membership">{members.map(m=><Choice key={m.id} selected={m.id===membership?.id} onPress={()=>{setSelectedId(m.id);setIssuedVisitor(null);}}>{m.full_name||'Resident'} · {m.subdivision_id.slice(0,8)} · {m.status}</Choice>)}</Card>:null}
 {!membership?<Card title="Apply for subdivision access"
  help="Use the address as recorded in your HOA property registry. Only HOA staff can approve a resident application.">
  <ResidentVerificationForm
    address={address} updateAddress={updateAddress} matchedAddress={matchedAddress}
    working={working} findAddress={findAddress} property={property}
    name={name} setName={setName} phone={phone} setPhone={setPhone}
    submitApplication={apply}
  />
 </Card>:membership.status!=='active'?<Card title="Verification pending">
  <StatusText>Status: {membership.status}</StatusText>
  <Muted>Upload proof of ownership/tenancy or another HOA-approved supporting document. Reviewers must confirm your residency against authorized records. Avoid uploading unnecessary ID numbers.</Muted>
  {attachments.filter(a=>a.kind==='residency'&&a.reference_id===membership.id).map(a=><Text key={a.id} style={styles.line}>Uploaded: {a.display_name}</Text>)}
  <Button title="Upload residency evidence (PDF / photo)" disabled={working} onPress={()=>uploadEvidence(membership)}/>
  <Muted>An administrator or secretary must approve the application. Rejected applications require staff assistance to reapply.</Muted>
 </Card>:<>
  {(section==='all' || section==='home') && (<Card title="HOA home"><Muted>Welcome, {membership.full_name||'resident'} · Block {prop?.block||'—'}, Lot {prop?.lot||'—'}</Muted>
   <View style={{flexDirection:'row',flexWrap:'wrap',gap:SPACE.sm,marginVertical:SPACE.md}}>
    <HOAStat label="Unpaid dues" value={charges.filter(c=>c.status==='unpaid').length}/>
    <HOAStat label="Open requests" value={requests.filter(r=>!['released','rejected','cancelled'].includes(r.status)).length}/>
    <HOAStat label="Unread notifications" value={inbox.filter(n=>!n.read_at).length}/>
   </View>
   <Muted>Collection and HOA updates appear in the app. You may also opt into device push alerts below.</Muted></Card>)}
  {(section==='all' || section==='elections') && (<Card title="HOA elections & candidate information">
   <Muted>Election announcements and candidates are for information only. Official electronic voting is not activated; follow your HOA's authorized election process and notices.</Muted>
   {electionNotices.length?electionNotices.map(e=><View key={e.id} style={styles.line}>
    <StrongText>{e.title} · {shortDate(e.scheduled_on)}</StrongText>
    {e.description?<Muted>{e.description}</Muted>:null}
    <StatusText>Your voter register status: {(electionEligibility[e.id]||'not_reviewed').replace('_',' ')}</StatusText>
    <Muted>HOA Election Committee must review voting rights under the association bylaws. A verified resident is not automatically an eligible voter.</Muted>
    {electionCandidates.filter(c=>c.election_id===e.id).map(c=><View key={c.id} style={{paddingVertical:SPACE.xs}}>
     <Text>{c.full_name} — {c.position}</Text>
     {c.profile?<Muted>{c.profile}</Muted>:null}
    </View>)}
    <View style={{padding:SPACE.md,borderWidth:adminSizing.borderWidth,borderColor:C.line,borderRadius:adminRadii.sm,marginVertical:SPACE.sm}}>
     <StrongText>Practice ballot preview — NOT an official vote</StrongText>
     <Muted>Try selecting a name for a position. These practice choices are only kept in this app screen; they are not sent to the HOA, counted, or saved. Actual seat limits and procedures come from the bylaws.</Muted>
     {[...new Set(electionCandidates.filter(c=>c.election_id===e.id).map(c=>c.position))].map(position=><View key={position} style={styles.line}>
       <StrongText>{position}</StrongText>
       {electionCandidates.filter(c=>c.election_id===e.id&&c.position===position).map(c=>
        <Choice key={c.id} selected={practiceChoices[`${e.id}:${position}`]===c.id}
         onPress={()=>setPracticeChoices(old=>({...old,[`${e.id}:${position}`]:c.id}))}>
         {practiceChoices[`${e.id}:${position}`]===c.id?'◉':'○'} {c.full_name}
        </Choice>)}
     </View>)}
     <Button title="Clear practice selections" onPress={()=>setPracticeChoices(old=>Object.fromEntries(Object.entries(old).filter(([key])=>!key.startsWith(`${e.id}:`))))}/>
     <Muted>Official electronic voting is disabled. No ballot submission, vote recording, tallying or winner declaration occurs here.</Muted>
    </View>
   </View>):<HOAEmpty message="No HOA election announcement is currently published." onAction={load}/>}
  </Card>)}
  {(section==='all' || section==='officers') && (<Card title="Past & current HOA officers">
   <Muted>Records provided and maintained by the HOA administration. Source references are displayed when available; these entries are not independent election certifications.</Muted>
   {pastOfficers.length?pastOfficers.map(o=><View key={o.id} style={styles.line}>
    <StrongText>{o.full_name} — {o.position}</StrongText>
    <Text>Term: {shortDate(o.term_start)} to {o.term_end?shortDate(o.term_end):'Present / not recorded'}</Text>
    <Muted>{o.selection_method} · Source: {o.source_reference||'Not provided'}</Muted>
   </View>):<HOAEmpty message="No past officers have been published by the HOA yet." onAction={load}/>}
  </Card>)}
  {(section==='all' || section==='notifications') && (<Card title={`Notifications · ${inbox.filter(i=>!i.read_at).length} unread`}>
   <Muted>Messages from HOA announcements, payments, phase collection, documents, service requests and reservations. Changes to preferences apply to future optional alerts.</Muted>
   {[['announcement_enabled','Announcements'],['collection_enabled','Collection alerts'],['payment_enabled','New charges']].map(([key,label])=><Button key={key} title={`${label}: ${notificationPreferences[key]?'On':'Off'} (tap to change)`} disabled={working} onPress={()=>toggleNotificationPref(key)}/>)}
   {inbox.length?inbox.map(n=><View key={n.id} style={styles.line}>
    <Text style={{fontWeight:n.read_at?'400':'800'}}>{n.read_at?'':'● '}{n.title}</Text><Text>{n.body}</Text><Muted>{shortDate(n.created_at)} · {n.category}</Muted>
    {!n.read_at?<Button title="Mark as read" disabled={working} onPress={()=>markNoticeRead(n)}/>:null}
   </View>):<HOAEmpty message="No notification history yet." onAction={load}/>}
  </Card>)}
  {(section==='all' || section==='notifications') && (<Card title="Phone notifications">
   <Muted>Receive targeted garbage collection updates, announcements and payment due reminders on this device. Optional: HOA alerts remain visible in the app without push permission.</Muted>
   <StatusText>{pushToken?'Enabled on this device':'Disabled on this device'}</StatusText>
   <Button title={pushToken?'Disable push on this device':'Enable HOA push notifications'} disabled={working} onPress={pushToken?disablePush:enablePush}/>
  </Card>)}
  {(section==='all' || section==='announcements') && (<Card title="Announcements">
   {announcements.filter(a=>!a.phase_id||a.phase_id===prop?.phase_id).length?announcements.filter(a=>!a.phase_id||a.phase_id===prop?.phase_id).map(a=><View key={a.id} style={styles.line}>
    <StrongText>{a.title}</StrongText>
    {(residentImages[a.id]||[]).map(photo=><View key={photo.id} style={{marginVertical:SPACE.sm}}>
     <Image source={{uri:photo.url}} accessibilityLabel={photo.caption||'HOA announcement photo'}
      resizeMode="cover" style={{width:'100%',height:190,borderRadius:adminRadii.md,backgroundColor:adminColors.light.surface}}/>
     {photo.caption?<Muted>{photo.caption}</Muted>:null}
    </View>)}
    <Text>{a.body}</Text><Muted>{shortDate(a.published_at)}</Muted>
   </View>):<HOAEmpty message="No announcements." onAction={load}/>}
  </Card>)}
  {(section==='all' || section==='garbage') && (<Card title="Scheduled garbage collection">
   {schedules.filter(s=>s.phase_id===prop?.phase_id).length?schedules.filter(s=>s.phase_id===prop?.phase_id).map(s=><Text key={s.id} style={styles.line}>{["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"][s.day_of_week]} · {s.scheduled_time.slice(0,5)}</Text>):<HOAEmpty message="No collection schedule has been published for your phase." onAction={load}/>}
  </Card>)}
  {(section==='all' || section==='garbage') && (<Card title="Garbage collection notifications">
   {alerts.length?alerts.map(a=><View key={a.id} style={styles.line}><StrongText>{a.title}</StrongText><Text>{a.body}</Text><Muted>{shortDate(a.created_at)}</Muted></View>):<HOAEmpty message="No collection updates for your phase." onAction={load}/>}
  </Card>)}
  {(section==='all' || section==='dues') && (<Card title="HOA payments & due dates">
   {charges.length?charges.map(c=><View key={c.id} style={styles.line}>
    <StrongText>{feeTypes.find(f=>f.id===c.fee_type_id)?.name||'HOA Fee'} · {peso(c.amount)}</StrongText>
    <Text>Due {shortDate(c.due_date)} · {c.status.replace('_',' ')}{c.status==='unpaid'&&c.due_date<todayLocal()?' · OVERDUE':''}</Text>
    {c.status==='unpaid'?<><Input placeholder="Payment reference after paying the HOA" value={paymentRefs[c.id]||''} onChangeText={v=>setPaymentRefs(prev=>({...prev,[c.id]:v}))}/><Button title="Submit payment for staff verification" disabled={working} onPress={()=>submitPayment(c)}/></>:null}
    {(c.status==='unpaid'||c.status==='pending_verification')&&membership?.status==='active'?<HOAOnlinePayNow charge={c} membership={membership} onRefresh={load}/>:null}
   </View>):<HOAEmpty message="No dues assigned to this lot." onAction={load}/>}
   <Button title="Share / Save my HOA account statement" onPress={()=>Share.share({message:[
    `LifeLedger HOA statement — ${membership.full_name||'Resident'} · Block ${prop?.block||'—'} Lot ${prop?.lot||'—'}`,
    ...charges.map(c=>`${feeTypes.find(f=>f.id===c.fee_type_id)?.name||'Fee'}: ${peso(c.amount)} due ${shortDate(c.due_date)} [${c.status}]`),
    `Total unpaid / pending: ${peso(charges.filter(c=>['unpaid','pending_verification'].includes(c.status)).reduce((x,c)=>x+Number(c.amount),0))}`,
    ...receipts.map(r=>`Verified receipt ${r.receipt_number}: ${peso(r.amount)} on ${shortDate(r.issued_at)}`),
    'Reference only. Obtain an official signed receipt from HOA administration where required.'
   ].join('\n')})}/>
   <Muted>This app does not collect money. Pay only through official HOA channels and submit your transaction reference. A reference alone does not prove payment.</Muted>
  </Card>)}
  {(section==='all' || section==='receipts') && (<Card title="Verified HOA payment receipts">
   <Muted>Receipts are issued when authorized staff independently confirm payment. They do not mean the app transferred funds.</Muted>
   {receipts.length?receipts.map(r=><View key={r.id} style={styles.line}>
    <StrongText>{r.receipt_number} · {peso(r.amount)}</StrongText>
    <Muted>Verified {shortDate(r.issued_at)}</Muted>
    <Button title="Share receipt reference" onPress={()=>Share.share({message:`HOA payment verification receipt ${r.receipt_number} — ${peso(r.amount)} issued ${shortDate(r.issued_at)}. Confirm with the HOA office for an official printed receipt.`})}/>
   </View>):<HOAEmpty message="No verified receipts yet." onAction={load}/>}
  </Card>)}
  {(section==='all' || section==='requests') && (<Card title="Maintenance requests & complaints">
   <Muted>Report repairs, drainage, streetlights, common-area issues and other HOA concerns. Follow their review status below.</Muted>
   {['repair','complaint','other'].map(v=><Choice key={v} selected={ticketCategory===v} onPress={()=>setTicketCategory(v)}>{v}</Choice>)}
   <Input placeholder="Issue title (5+ characters)" maxLength={140} value={ticketTitle} onChangeText={setTicketTitle}/>
   <Input placeholder="Exact location (optional)" maxLength={250} value={ticketLocation} onChangeText={setTicketLocation}/>
   <Input placeholder="Describe the issue (10+ characters)" multiline maxLength={3000} value={ticketDetails} onChangeText={setTicketDetails}/>
   <Button title="Submit maintenance / complaint ticket" disabled={working||ticketTitle.trim().length<5||ticketDetails.trim().length<10} onPress={createTicket}/>
   {!serviceTickets.length?<HOAEmpty message="No maintenance requests submitted yet." onAction={load}/>:null}
   {serviceTickets.map(t=><View key={t.id} style={styles.line}>
    <StrongText>{t.title}</StrongText><StatusText>{t.status.replace('_',' ')}</StatusText>
    <Muted>Priority {t.priority} · {shortDate(t.created_at)}</Muted>
    {t.staff_note?<Text>HOA response: {t.staff_note}</Text>:null}
    {attachments.filter(a=>a.kind==='service'&&a.reference_id===t.id).map(a=><Text key={a.id} style={styles.muted}>Evidence: {a.display_name}</Text>)}
    {['submitted','in_progress'].includes(t.status)?<Button title="Add issue photo / PDF evidence" disabled={working} onPress={()=>run(async()=>{
     const user=await authenticatedUser();await privateUpload('service',membership.subdivision_id,user.id,t.id);
    })}/>:null}
   </View>)}
  </Card>)}
  {(section==='all' || section==='bookings') && (<Card title="Facility & amenity reservations">
   <Muted>Requests are not confirmed until HOA staff approve them. Bookable facilities and fees are maintained by the administrator.</Muted>
   {!facilities.length?<HOAEmpty message="No bookable facilities published by your HOA." onAction={load}/>:null}
   {facilities.map(f=><View key={f.id} style={styles.line}>
    <Choice selected={bookingFacility===f.id} onPress={()=>setBookingFacility(f.id)}>
     {f.name} · {peso(f.booking_fee)}
    </Choice>
    {(residentImages[f.id]||[]).map(photo=><View key={photo.id} style={{marginTop:SPACE.sm}}>
     <Image source={{uri:photo.url}} accessibilityLabel={photo.caption||f.name+' facility photo'}
      resizeMode="cover" style={{width:'100%',height:180,borderRadius:adminRadii.md,backgroundColor:adminColors.light.surface}}/>
     {photo.caption?<Muted>{photo.caption}</Muted>:null}
    </View>)}
    <Muted>{f.description||'Contact the HOA office for facility details.'}</Muted>
    <Muted>{bookingFacility===f.id?'Selected for reservation':'Tap the facility above to select it for booking.'}</Muted>
   </View>)}
   <Input placeholder="Start: YYYY-MM-DD HH:mm" value={bookingStart} onChangeText={setBookingStart}/>
   <Input placeholder="End: YYYY-MM-DD HH:mm" value={bookingEnd} onChangeText={setBookingEnd}/>
   <Input placeholder="Purpose (5+ characters)" value={bookingPurpose} onChangeText={setBookingPurpose} maxLength={400}/>
   <Button title="Request facility reservation" disabled={working||!bookingFacility||bookingPurpose.trim().length<5} onPress={requestFacility}/>
   {!bookings.length?<HOAEmpty message="No facility reservations submitted yet." onAction={load}/>:null}
   {bookings.map(b=><View key={b.id} style={styles.line}>
    <StrongText>{facilities.find(f=>f.id===b.facility_id)?.name||'Facility'}</StrongText><StatusText>{b.status}</StatusText>
    <Text>{new Date(b.starts_at).toLocaleString()} – {new Date(b.ends_at).toLocaleString()}</Text>
    {b.review_note?<Muted>Staff: {b.review_note}</Muted>:null}
    {['pending','approved'].includes(b.status)&&new Date(b.starts_at)>new Date()?<Button variant="danger" title="Cancel reservation" disabled={working} onPress={()=>Alert.alert('Cancel reservation?','This action cannot be undone.',[{text:'Keep',style:'cancel'},{text:'Cancel reservation',style:'destructive',onPress:()=>cancelFacility(b)}])}/>:null}
   </View>)}
  </Card>)}
  {(section==='all' || section==='vehicles') && (<Card title="My vehicles & HOA stickers">
   <Muted>Register vehicles belonging to your household. Staff verify proof of registration and optional sticker fees. The physical sticker is issued only by an HOA administrator.</Muted>
   <Heading>New vehicle registration</Heading>
   {['car','suv','motorcycle','van','pickup','other'].map(t=><Choice key={t} selected={vehicleType===t} onPress={()=>setVehicleType(t)}>{t.toUpperCase()}</Choice>)}
   <Input placeholder="Plate number (e.g. ABC 1234)" autoCapitalize="characters" maxLength={24} value={vehiclePlate} onChangeText={setVehiclePlate}/>
   <Input placeholder="Make (e.g. Toyota)" maxLength={80} value={vehicleMake} onChangeText={setVehicleMake}/>
   <Input placeholder="Model (e.g. Vios)" maxLength={80} value={vehicleModel} onChangeText={setVehicleModel}/>
   <Input placeholder="Color" maxLength={40} value={vehicleColor} onChangeText={setVehicleColor}/>
   <Button title="Apply for vehicle sticker" disabled={working||!vehiclePlate.trim()||!vehicleMake.trim()||!vehicleModel.trim()||!vehicleColor.trim()} onPress={applyVehicle}/>
   <Heading>My vehicle applications</Heading>
   {myVehicles.length?myVehicles.map(v=>{
    const sticker=myStickers.find(s=>s.vehicle_id===v.id&&!s.revoked_at)||myStickers.find(s=>s.vehicle_id===v.id);
    const stickerState=sticker?(sticker.revoked_at?'Revoked':sticker.expires_at&&new Date(sticker.expires_at)<=new Date()?'Expired':'Active'):'Not issued';
    return <View key={v.id} style={styles.line}>
      <StrongText>{v.plate_number} · {v.make} {v.model}</StrongText>
      <Text>Vehicle: {v.vehicle_type}, {v.color} · Application: {v.status}</Text>
      <Text>Sticker: {sticker?.serial||'—'} · {stickerState}</Text>
      {sticker?.expires_at?<Muted>Expires {shortDate(sticker.expires_at)}</Muted>:null}
      {v.review_note?<Muted>HOA review: {v.review_note}</Muted>:null}
      {v.status==='pending'?<>
       <Muted>Upload your registration/ownership proof privately. Guard staff cannot access these files.</Muted>
       {attachments.filter(a=>a.kind==='vehicle'&&a.reference_id===v.id).map(a=><Text key={a.id} style={styles.muted}>Uploaded: {a.display_name}</Text>)}
       <Button title="Upload vehicle proof (PDF / photo)" disabled={working} onPress={()=>uploadVehicleProof(v)}/>
      </>:null}
      {v.status==='rejected'?<>
       <Muted>Correct vehicle details and resubmit for a new review. Existing evidence remains privately attached.</Muted>
       {[['plate_number','Plate number'],['make','Make'],['model','Model'],['color','Color']].map(([key,label])=><TextInput key={key} style={styles.field} placeholder={label} value={rejectedVehicleDrafts[v.id]?.[key]??v[key]} onChangeText={value=>setRejectedVehicleDrafts(prev=>({...prev,[v.id]:{...(prev[v.id]||{}),[key]:value}}))}/>)}
       {['car','suv','motorcycle','van','pickup','other'].map(t=><Choice key={t} selected={(rejectedVehicleDrafts[v.id]?.vehicle_type||v.vehicle_type)===t} onPress={()=>setRejectedVehicleDrafts(prev=>({...prev,[v.id]:{...(prev[v.id]||{}),vehicle_type:t}}))}>{t.toUpperCase()}</Choice>)}
       <Button title="Resubmit corrected application" disabled={working} onPress={()=>resubmitVehicle(v)}/>
      </>:null}
      {v.status==='approved'&&v.fee_amount>0?<>
       <Muted>Sticker fee: {peso(v.fee_amount)} · Payment: {v.payment_status}</Muted>
       {['unpaid','rejected'].includes(v.payment_status)?<>
        <Input placeholder="Official HOA payment reference" value={vehiclePaymentRefs[v.id]||''} onChangeText={x=>setVehiclePaymentRefs(old=>({...old,[v.id]:x}))}/>
        <Button title="Submit sticker payment for verification" disabled={working} onPress={()=>submitVehiclePayment(v)}/>
       </>:null}
      </>:null}
      {v.status==='approved'&&(!v.fee_amount||v.payment_status==='verified')&&!sticker?<StatusText>Approved — await physical sticker issuance at the HOA office.</StatusText>:null}
    </View>;
   }):<HOAEmpty message="No registered vehicles yet." onAction={load}/>}
   <Muted>Sticker QR codes are printed and issued by the HOA office; they are not recreated in the resident app. Verify vehicle details at the gate.</Muted>
  </Card>)}
  {(section==='all' || section==='visitor') && (<Card title="Visitor QR passes">
   <Muted>Generate a single-entry visitor QR. The QR is shown only when issued, expires at the time you set, and can be revoked. Security must verify the visitor's identity at the gate.</Muted>
   {issuedVisitor?.qr_token?<View style={[styles.line,{alignItems:'center'}]}>
    <Heading>Pass ready: {issuedVisitor.visitor_name}</Heading>
    <View style={{padding:SPACE.md,backgroundColor:adminColors.light.surface}}><QRCode value={issuedVisitor.qr_token} size={adminSizing.qrCodeSize} ecl="M"/></View>
    <Muted>Valid until {new Date(issuedVisitor.valid_until).toLocaleString()}</Muted>
    <Button title="Share pass code with visitor" onPress={shareVisitor}/>
    <Muted>Save a screenshot now. Leaving this QR view means the original code cannot be retrieved.</Muted>
    <Button title="Hide issued QR on this device" onPress={()=>setIssuedVisitor(null)}/>
   </View>:null}
   <Input placeholder="Visitor full name" maxLength={120} value={visitorName} onChangeText={setVisitorName}/>
   <Input placeholder="Purpose (e.g. family visit)" maxLength={250} value={visitorPurpose} onChangeText={setVisitorPurpose}/>
   <Input placeholder="Vehicle plate (optional)" maxLength={30} value={visitorPlate} onChangeText={setVisitorPlate}/>
   <Muted>Visit starts (device local time); use YYYY-MM-DD and HH:mm (24-hour clock).</Muted>
   <Input placeholder="YYYY-MM-DD" value={visitDate} onChangeText={setVisitDate} autoCapitalize="none"/>
   <Input placeholder="HH:mm" value={visitTime} onChangeText={setVisitTime} autoCapitalize="none"/>
   <Input placeholder="Valid duration in hours (up to 168 / 7 days)" keyboardType="decimal-pad" value={visitHours} onChangeText={setVisitHours}/>
   <Button title="Generate visitor QR" disabled={working||!visitorName.trim()} onPress={issueVisitor}/>
   <Heading>My recent visitor passes</Heading>
   {visitorPasses.length?visitorPasses.map(v=>{
    const passStatus=v.status==='revoked'?'revoked':new Date(v.valid_until)<=new Date()?'expired':v.status;
    return <View key={v.id} style={styles.line}>
    <StrongText>{v.visitor_name}</StrongText><StatusText>{passStatus}</StatusText>
    <Muted>{new Date(v.valid_from).toLocaleString()} to {new Date(v.valid_until).toLocaleString()}</Muted>
    <Muted>{v.purpose}{v.vehicle_plate?` · ${v.vehicle_plate}`:''}</Muted>
    {v.status==='issued'&&new Date(v.valid_until)>new Date()?<Button variant="danger" title="Revoke this visitor QR" disabled={working} onPress={()=>Alert.alert('Revoke pass','This QR will no longer allow a new entry.',[{text:'Cancel',style:'cancel'},{text:'Revoke',style:'destructive',onPress:()=>revokeVisitor(v)}])}/>:null}
   </View>;
   }):<HOAEmpty message="No passes issued yet." onAction={load}/>}
  </Card>)}
  {(section==='all'||section==='delivery') && <HOADeliveryResidentPanel membership={membership}/>}
  {(section==='all' || section==='documents') && (<Card title="Request an HOA document">
   {documents.filter(d=>d.active).map(d=><Choice key={d.id} selected={docType===d.id} onPress={()=>setDocType(d.id)}>{d.name} · {peso(d.fee)}{d.requirements?`\nRequirements: ${d.requirements}`:''}</Choice>)}
   {documents.find(d=>d.id===docType&&d.active&&d.template_path)?<Button
    title={`View PDF form: ${documents.find(d=>d.id===docType)?.template_filename||'HOA document'}`}
    disabled={working} onPress={()=>openDocumentTypePdf(documents.find(d=>d.id===docType))}/>:null}
   <TextInput multiline style={styles.field} placeholder="Reason for requesting this document" value={purpose} onChangeText={setPurpose}/>
   <Button title="Submit document request" disabled={working||!documents.some(d=>d.active)} onPress={requestDocument}/>
   <Muted>An HOA construction clearance is not a government-issued building permit.</Muted>
  </Card>)}
  {(section==='all' || section==='documents') && (<Card title="My document requests">
   {requests.length?requests.map(r=><View key={r.id} style={styles.line}>
    <StrongText>{documents.find(t=>t.id===r.type_id)?.name||'Document request'}</StrongText><StatusText>{r.status.replace('_',' ')}</StatusText>
    <Text>{r.purpose}</Text>{r.staff_note?<Muted>HOA response: {r.staff_note}</Muted>:null}
    {attachments.filter(a=>a.kind==='document'&&a.reference_id===r.id).map(a=><Text key={a.id} style={styles.muted}>Attachment: {a.display_name}</Text>)}
    {r.status==='released'&&issuedDocuments.some(d=>d.request_id===r.id&&d.released_at)?<>
     <StatusText>Your completed HOA document is available.</StatusText>
     <Button title={`Open / Download issued PDF: ${issuedDocuments.find(d=>d.request_id===r.id)?.filename||'HOA document'}`}
      disabled={working} onPress={()=>openIssuedDocumentPdf(issuedDocuments.find(d=>d.request_id===r.id))}/>
    </>:null}
    {r.status==='approved'?<Muted>Approved — waiting for HOA staff to upload the completed PDF.</Muted>:null}
    {r.status==='ready'?<Muted>Completed PDF prepared — waiting for final staff release.</Muted>:null}
    {['submitted','needs_info'].includes(r.status)?<Button title="Attach supporting file" disabled={working} onPress={()=>uploadDocument(r)}/>:null}
    {r.status==='needs_info'?<><Input placeholder="Updated explanation" multiline value={promptText[r.id]||r.purpose} onChangeText={v=>setPromptText(s=>({...s,[r.id]:v}))}/><Button title="Resubmit for review" disabled={working} onPress={()=>run(async()=>{const text=(promptText[r.id]||r.purpose).trim();await callHoa('hoa_resubmit_document',{p_request:r.id,p_purpose:text});})}/></>:null}
   </View>):<HOAEmpty message="No previous requests." onAction={load}/>}
  </Card>)}
 </>}
 </>}
 <Button title="Refresh HOA services" disabled={working} onPress={load}/>
 </ScrollView>;
}

export function HOAGuardScreen({section='all'}){
 const [member,setMember]=useState(null),[guardMemberships,setGuardMemberships]=useState([]),[selectedGuardId,setSelectedGuardId]=useState(null);
 const [loading,setLoading]=useState(true),[signedIn,setSignedIn]=useState(false),[working,setWorking]=useState(false);
 const [invite,setInvite]=useState(''),[token,setToken]=useState(''),[vehicle,setVehicle]=useState(null),[scanOpen,setScanOpen]=useState(false);
 const [permission,requestPermission]=useCameraPermissions();
 const [visits,setVisits]=useState([]),[trucks,setTrucks]=useState([]),[phases,setPhases]=useState([]),[visitId,setVisitId]=useState(''),[phaseId,setPhaseId]=useState('');
 const [visitorToken,setVisitorToken]=useState(''),[visitorDetails,setVisitorDetails]=useState(null),[visitorScanOpen,setVisitorScanOpen]=useState(false),[openVisitors,setOpenVisitors]=useState([]);
 const [stickerToken,setStickerToken]=useState(''),[stickerPlate,setStickerPlate]=useState(''),[stickerDetails,setStickerDetails]=useState(null),[stickerScanOpen,setStickerScanOpen]=useState(false),[openVehicleVisits,setOpenVehicleVisits]=useState([]);
 const [guardShifts,setGuardShifts]=useState([]),[guardIncidents,setGuardIncidents]=useState([]);
 const [guardIncidentKind,setGuardIncidentKind]=useState('security'),[guardIncidentDetails,setGuardIncidentDetails]=useState(''),[handoverNotes,setHandoverNotes]=useState('');
 async function load(){setLoading(true);try{
  const user=await authenticatedUser();setSignedIn(true);
  const result=await supabase.from('hoa_memberships').select('id,subdivision_id,status,role').eq('user_id',user.id).eq('role','guard').order('created_at');
  if(result.error)throw result.error;
  const all=result.data||[];
  setGuardMemberships(all);
  const active=all.filter(g=>g.status==='active');
  const m=active.find(g=>g.id===selectedGuardId)||active[0]||null;
  setMember(m);
  setSelectedGuardId(m?.id||null);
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
 useEffect(()=>{load()},[selectedGuardId]);
 async function run(fn){if(working)return;setWorking(true);try{await fn();await load();}catch(e){report(e);}finally{setWorking(false);}}
 async function claim(){await run(async()=>{
  if(!invite.trim())throw new Error('Enter your one-time invitation code.');
  const data=await callHoa('hoa_claim_staff_invitation',{p_code:invite.trim()});
  setInvite('');Alert.alert('Invitation activated',data.role==='guard'?'Your guard account is now active.':'This invitation grants secretary access. Use the admin website instead of the guard portal.');
 });}
 async function validate(){await run(async()=>{
  const data=await callHoa('hoa_lookup_truck',{p_token:token.trim()});
  setVehicle(data);Alert.alert('Truck credential found','Verify the plate and contractor against the physical truck BEFORE logging entry.');
 });}
 async function checkin(){await run(async()=>{
  if(!vehicle||!token)throw new Error('Scan and verify the truck credential first.');
  const data=await callHoa('hoa_checkin_truck',{p_token:token.trim()});
  setVehicle(null);setToken('');setVisitId(data);
  Alert.alert('Truck gate entry recorded','The backend logged this visit and created applicable scheduled-phase in-app notices.');
 });}
 async function checkout(id){await run(async()=>{await callHoa('hoa_checkout_truck',{p_visit:id});Alert.alert('Exit recorded','Truck visit closed.');});}
 async function phaseEvent(kind){await run(async()=>{
  if(!visitId||!phaseId)throw new Error('Choose an open truck visit and subdivision phase.');
  await callHoa('hoa_record_phase_event',{p_visit:visitId,p_phase:phaseId,p_event:kind});
  Alert.alert('Collection status recorded',kind==='phase_started'?'Residents of this phase can now see collection started.':'Residents of this phase can now see collection completed.');
 });}
 async function scan(){if(!permission?.granted){const next=await requestPermission();if(!next.granted)return Alert.alert('Camera permission required','Allow camera access to scan truck QR. A manual entry fallback is available.');}setVehicle(null);setVisitorScanOpen(false);setScanOpen(true);}
 async function verifyVisitor(){await run(async()=>{
  const data=await callHoa('hoa_lookup_visitor_pass',{p_token:visitorToken.trim()});setVisitorDetails(data);
  Alert.alert('Visitor pass verified','Check the visitor identity and any vehicle plate against the person at the gate.');
 });}
 async function enterVisitor(){await run(async()=>{
  if(visitorDetails?.state!=='ready')throw new Error('Verify an unused visitor pass first.');
  await callHoa('hoa_checkin_visitor',{p_token:visitorToken.trim()});
  setVisitorDetails(null);setVisitorToken('');Alert.alert('Visitor entered','Entry time and guard recorded.');
 });}
 async function leaveVisitor(id){await run(async()=>{
  await callHoa('hoa_checkout_visitor',{p_visit:id});Alert.alert('Visitor exited','Exit time and guard recorded.');
 });}
 async function scanSticker(){
  if(!permission?.granted){const next=await requestPermission();if(!next.granted)return Alert.alert('Camera permission required','Allow camera access to scan a sticker or search by plate.');}
  setScanOpen(false);setVisitorScanOpen(false);setStickerDetails(null);setStickerScanOpen(true);
 }
 async function verifySticker(){await run(async()=>{
  if(!member)throw new Error('Select a subdivision guard assignment.');
  const data=await callHoa('hoa_lookup_vehicle',{
   p_subdivision:member.subdivision_id,p_token:stickerToken.trim()||null,p_plate:stickerToken.trim()?null:stickerPlate.trim()
  });
  setStickerDetails(data);
  Alert.alert(data.authorized?'Registered sticker active':'Vehicle not authorized',data.authorized?'Match the physical plate, make, model, color and sticker serial BEFORE logging entry.':'Do not authorize vehicle entry from this sticker. Confirm with HOA administration.');
 });}
 async function enterVehicle(){await run(async()=>{
  if(!stickerDetails?.authorized)throw new Error('A currently valid sticker is required for gate entry.');
  await callHoa('hoa_checkin_vehicle',{p_vehicle:stickerDetails.vehicle_id,p_sticker:stickerDetails.sticker_id});setStickerDetails(null);setStickerToken('');setStickerPlate('');
  Alert.alert('Vehicle entered','Entry time and guard account have been recorded.');
 });}
 async function leaveVehicle(visit){await run(async()=>{
  await callHoa('hoa_checkout_vehicle',{p_visit:visit.id});
  Alert.alert('Vehicle exited','Departure time and guard account have been recorded.');
 });}
 async function startDuty(){await run(async()=>{await callHoa('hoa_start_guard_shift',{p_subdivision:member.subdivision_id});Alert.alert('Duty started','Your shift start time was recorded.');});}
 async function endDuty(shift){await run(async()=>{
  await callHoa('hoa_end_guard_shift',{p_shift:shift.id,p_handover:handoverNotes.trim()});
  setHandoverNotes('');Alert.alert('Handover saved','Your duty shift has been closed.');
 });}
 async function reportDutyIncident(shift){await run(async()=>{
  await callHoa('hoa_report_guard_incident',{p_shift:shift.id,p_kind:guardIncidentKind,p_details:guardIncidentDetails.trim()});
  setGuardIncidentDetails('');Alert.alert('Incident recorded','Authorized staff can view your incident report.');
 });}
 async function scanVisitor(){
  if(!permission?.granted){const next=await requestPermission();if(!next.granted)return Alert.alert('Camera required','Enable camera permission or enter the visitor token manually.');}
  setVisitorDetails(null);setVisitorScanOpen(true);setScanOpen(false);
 }
 return <ScrollView style={styles.page} keyboardShouldPersistTaps="handled"
 contentContainerStyle={{paddingBottom:SPACE['2xl']}}><Text style={styles.title}>Security Gate Portal</Text>
 {(section==='all'||section==='home') && signedIn ? <QuickStartCard context={member?'guard-active':'guard-invite'} title="Your security shift checklist"
  steps={member ? ['Start your shift before accepting arrivals.', 'Scan and verify QR codes against the person or vehicle.', 'Record check-in and check-out; finish with a handover.']
   : ['Sign in with the account invited by your HOA.', 'Claim the staff invitation code.', 'Wait for your active guard assignment before opening the gate.']} /> : null}
 {loading?<ActivityIndicator/>:!signedIn?<Card title="Sign-in required"><Text>Sign in to LifeLedger first. Only HOA-invited guards may enter the security portal.</Text></Card>:
 !member?<Card title="Activate your security invitation"
  help="Your HOA administrator provides the invitation code. It must match your confirmed sign-in email.">
  {guardMemberships.some(g=>g.status==='suspended'||g.status==='rejected')?<StatusText>An earlier guard assignment is inactive. Only its HOA administrator can restore that assignment. A new HOA may issue a separate invitation.</StatusText>:null}
  <Muted>A confirmed email matching the invitation is required.</Muted>
  <Input autoCapitalize="none" autoCorrect={false} placeholder="LLSTAFF-…" value={invite} onChangeText={setInvite}/>
  <Button title="Claim guard invitation" disabled={working} onPress={claim}/>
 </Card>:<>
 {guardMemberships.filter(g=>g.status==='active').length>1?<Card title="Select assigned subdivision">
  {guardMemberships.filter(g=>g.status==='active').map(g=><Choice key={g.id} selected={g.id===member.id} onPress={()=>{setVehicle(null);setVisitorDetails(null);setStickerDetails(null);setStickerToken('');setSelectedGuardId(g.id);}}>HOA {g.subdivision_id.slice(0,8)} {g.id===member.id?'✓':''}</Choice>)}
 </Card>:null}
 {(section==='all' || section==='incidents' || section==='profile') && (<Card title="Guard duty, incident logs & handover">
  <Muted>Sign in to start duty. Record incidents during an active shift and leave a handover for the incoming guard.</Muted>
  {!guardShifts.some(x=>!x.ended_at)?<Button title="Start security shift" disabled={working} onPress={startDuty}/>:null}
  {guardShifts.filter(x=>!x.ended_at).map(s=><View key={s.id} style={styles.line}>
   <Heading>On duty since {new Date(s.started_at).toLocaleString()}</Heading>
   {['security','visitor','vehicle','emergency','other'].map(x=><Choice key={x} selected={guardIncidentKind===x} onPress={()=>setGuardIncidentKind(x)}>{x}</Choice>)}
   <Input placeholder="Describe incident (10+ characters)" multiline value={guardIncidentDetails} onChangeText={setGuardIncidentDetails}/>
   <Button title="Save incident report" disabled={working||guardIncidentDetails.trim().length<10} onPress={()=>reportDutyIncident(s)}/>
   <Input placeholder="Duty handover notes (10+ characters)" multiline value={handoverNotes} onChangeText={setHandoverNotes}/>
   <Button title="End duty and submit handover" disabled={working||handoverNotes.trim().length<10} onPress={()=>Alert.alert('End your shift?','This will record your end time and handover.',[{text:'Cancel',style:'cancel'},{text:'End shift',onPress:()=>endDuty(s)}])}/>
  </View>)}
  <Heading>My previous shifts</Heading>
  {guardShifts.filter(x=>x.ended_at).slice(0,8).map(s=><Text key={s.id} style={styles.line}>{new Date(s.started_at).toLocaleString()} – {new Date(s.ended_at).toLocaleString()}
{s.handover_notes||''}</Text>)}
  <Heading>My recent incident reports</Heading>
  {guardIncidents.slice(0,8).map(i=><Text key={i.id} style={styles.line}>{i.kind} · {shortDate(i.occurred_at)}
{i.details}</Text>)}
 </Card>)}
 {(section==='all' || section==='scan' || section==='passes') && (<Card title="Verify permanent truck QR">
  <Muted>QR codes remain valid until revoked by the HOA admin. A QR can be photographed: always check the truck’s actual plate and contractor.</Muted>
  <CameraScanner isOpen={scanOpen} onScan={data=>{setScanOpen(false);setToken(data);setVehicle(null);}}
   onClose={()=>setScanOpen(false)} onOpen={scan} openLabel="Scan truck QR with camera" cancelLabel="Cancel scan"/>
  <Input autoCapitalize="none" autoCorrect={false} placeholder="Or enter LLTRUCK token" value={token} onChangeText={v=>{setToken(v);setVehicle(null);}}/>
  <Button title="Verify credential and display truck details" disabled={working||!token.trim()} onPress={validate}/>
  {vehicle?<View style={styles.line}><Heading>Plate: {vehicle.plate_number}</Heading><Text>Contractor / vehicle: {vehicle.description||'Not specified'}</Text>
   <Muted>Compare these details with the physical truck before confirming entry.</Muted>
   <Button title="Confirm this physical truck and log gate entry" disabled={working} onPress={checkin}/>
  </View>:null}
 </Card>)}
 {(section==='all' || section==='scan' || section==='passes' || section==='inside') && (<Card title="Resident vehicle sticker checkpoint">
  <Muted>Scan the HOA-issued physical vehicle sticker or search by plate. Match the actual vehicle details. The QR alone is not proof of physical identity.</Muted>
  <CameraScanner isOpen={stickerScanOpen} onScan={data=>{setStickerScanOpen(false);setStickerToken(data);setStickerDetails(null);}}
   onClose={()=>setStickerScanOpen(false)} onOpen={scanSticker} openLabel="Scan vehicle sticker QR" cancelLabel="Cancel sticker scan"/>
  <Input placeholder="LLSTICK QR token (optional)" autoCapitalize="none" autoCorrect={false} value={stickerToken} onChangeText={v=>{setStickerToken(v);setStickerDetails(null);}}/>
  <Input placeholder="Or search registered plate" autoCapitalize="characters" autoCorrect={false} value={stickerPlate} onChangeText={v=>{setStickerPlate(v);setStickerDetails(null);}}/>
  <Button title="Verify registered sticker" disabled={working||(!stickerToken.trim()&&!stickerPlate.trim())} onPress={verifySticker}/>
  {stickerDetails?<View style={styles.line}>
   <Heading>{stickerDetails.plate_number} · {stickerDetails.make} {stickerDetails.model}</Heading>
   <Text>Color: {stickerDetails.color} · Type: {stickerDetails.vehicle_type}</Text>
   <Text>Sticker: {stickerDetails.serial||'Not issued'} · Status: {stickerDetails.sticker_status}</Text>
   <Text>Registered location: {stickerDetails.phase} · Block {stickerDetails.block}, Lot {stickerDetails.lot}</Text>
   <StatusText>{stickerDetails.authorized?'ACTIVE – confirm actual vehicle details':'NOT AUTHORIZED – do not grant access from sticker'}</StatusText>
   {stickerDetails.authorized?<Button title="Confirm vehicle identity and record ENTRY" disabled={working} onPress={()=>Alert.alert('Confirm physical vehicle','Have you compared the plate, vehicle and sticker with the vehicle at the gate?', [{text:'Cancel',style:'cancel'},{text:'Confirm entry',onPress:enterVehicle}])}/>:null}
  </View>:null}
  <Heading>Registered vehicles currently inside</Heading>
  {openVehicleVisits.length?openVehicleVisits.map(v=><View key={v.id} style={styles.line}>
   <StrongText>{v.plate_number} · {v.make} {v.model}</StrongText>
   <Muted>{v.serial} · Entered {new Date(v.entered_at).toLocaleString()}</Muted>
   <Button title="Record vehicle EXIT" disabled={working} onPress={()=>Alert.alert('Confirm vehicle exit','Is this vehicle physically leaving the gate?', [{text:'Cancel',style:'cancel'},{text:'Confirm exit',onPress:()=>leaveVehicle(v)}])}/>
  </View>):<Muted>No registered resident vehicles currently inside.</Muted>}
 </Card>)}
 {(section==='all'||section==='scan'||section==='inside'||section==='passes') && <HOADeliveryGuardPanel member={member} permission={permission} requestPermission={requestPermission}/>}
 {(section==='all'||section==='inside'||section==='passes') && <GuardShuttlePanel member={member}/>}
 {(section==='all' || section==='scan' || section==='passes') && (<Card title="Visitor QR security checkpoint">
  <Muted>Visitor QR codes expire and permit one entry only. Confirm the actual visitor identity and vehicle before authorizing access.</Muted>
  <CameraScanner isOpen={visitorScanOpen} onScan={data=>{setVisitorScanOpen(false);setVisitorToken(data);setVisitorDetails(null);}}
   onClose={()=>setVisitorScanOpen(false)} onOpen={scanVisitor} openLabel="Scan visitor QR with camera" cancelLabel="Cancel visitor scan"/>
  <Input placeholder="Or enter LLVISIT code" autoCapitalize="none" autoCorrect={false} value={visitorToken} onChangeText={v=>{setVisitorToken(v);setVisitorDetails(null);}}/>
  <Button title="Verify visitor pass" disabled={working||!visitorToken.trim()} onPress={verifyVisitor}/>
  {visitorDetails?<View style={styles.line}>
   <Heading>{visitorDetails.visitor_name}</Heading>
   <Text>Destination: Phase {visitorDetails.phase} · Block {visitorDetails.block} · Lot {visitorDetails.lot}</Text>
   <Text>Purpose: {visitorDetails.purpose}</Text>
   <Text>Vehicle: {visitorDetails.vehicle_plate||'Not provided'}</Text>
   <Text>Valid: {new Date(visitorDetails.valid_from).toLocaleString()} – {new Date(visitorDetails.valid_until).toLocaleString()}</Text>
   <StatusText>Status: {visitorDetails.state}</StatusText>
   {visitorDetails.state==='ready'?<Button title="Confirm visitor identity and record ENTRY" disabled={working} onPress={()=>Alert.alert('Confirm visitor entry','Have you checked the actual person/vehicle at the gate?', [{text:'Cancel',style:'cancel'},{text:'Confirm entry',onPress:enterVisitor}])}/>:<Muted>This QR has already been used. Use the open visitor list to record an exit.</Muted>}
  </View>:null}
 </Card>)}
 {(section==='all' || section==='inside') && (<Card title="Visitors currently inside">
  {openVisitors.length?openVisitors.map(v=><View key={v.id} style={styles.line}>
   <StrongText>{v.visitor_name} · Block {v.block}, Lot {v.lot}</StrongText>
   <Muted>{v.vehicle_plate||'No vehicle plate'} · Entered {new Date(v.entered_at).toLocaleString()}</Muted>
   <Button title="Record visitor EXIT" disabled={working} onPress={()=>Alert.alert('Confirm departure','Is this visitor physically leaving the subdivision?', [{text:'Cancel',style:'cancel'},{text:'Confirm exit',onPress:()=>leaveVisitor(v.id)}])}/>
  </View>):<Muted>No visitors currently recorded inside.</Muted>}
 </Card>)}
 {(section==='all' || section==='inside') && (<Card title="Open truck visits">
  {visits.length?visits.map(v=><View key={v.id} style={styles.line}>
   <Text>{trucks.find(t=>t.id===v.truck_id)?.plate_number||'Registered truck'} · {shortDate(v.entered_at)}</Text>
   <Choice selected={visitId===v.id} onPress={()=>setVisitId(v.id)}>Use this visit for phase updates {visitId===v.id?'✓':''}</Choice>
   <Button title="Record truck exit" disabled={working} onPress={()=>Alert.alert('Confirm exit','Is the truck physically leaving the gate?',[
    {text:'Cancel',style:'cancel'},{text:'Confirm',onPress:()=>checkout(v.id)}])}/>
  </View>):<Muted>No trucks currently checked in.</Muted>}
 </Card>)}
 {(section==='all' || section==='inside') && (<Card title="Phase-by-phase collection status">
  <Muted>A gate scan means the truck entered, not that collection in a particular phase has begun. Confirm phase status with the collection team.</Muted>
  {phases.map(p=><Choice key={p.id} selected={phaseId===p.id} onPress={()=>setPhaseId(p.id)}>{p.name}</Choice>)}
  <Button title="Confirm collection STARTED for this phase" disabled={working||!visitId||!phaseId} onPress={()=>phaseEvent('phase_started')}/>
  <Button title="Confirm collection COMPLETED for this phase" disabled={working||!visitId||!phaseId} onPress={()=>phaseEvent('phase_completed')}/>
 </Card>)}
 </>}
 <Button title="Refresh gate records" disabled={working} onPress={load}/>
 </ScrollView>;
}
