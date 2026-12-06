import React,{useCallback,useEffect,useRef,useState} from 'react';
import {Alert,Linking,Platform,Text,View} from 'react-native';
import Constants from 'expo-constants';
import MapView,{Marker} from 'react-native-maps';
import {supabase} from '../../lib/supabase';
import {useV2Theme} from '../design/ThemeProvider';
import {Badge,Button,Card,TextInput} from '../components';
import {SectionTabs} from '../components/ResidentFormControls';
import { OperationPhotoGallery } from '../components/OperationMedia';

const TYPES={
  verification_evidence:'Verification evidence',
  resident_profile:'Profile correction',
  property_address:'Property address correction',
};
const choice=[['resident_profile','Profile'],['property_address','Address']];
const label=value=>String(value||'').replaceAll('_',' ').replace(/^\w/,x=>x.toUpperCase());

export function ResidentCommunityRequests({membership,property,onUpload,allowCreate}) {
  const {colors,typography,spacing}=useV2Theme();
  const [kind,setKind]=useState('resident_profile');
  const [rows,setRows]=useState([]);
  const [files,setFiles]=useState([]);
  const [scope,setScope]=useState(null);
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const [showCreate,setShowCreate]=useState(false);
  const [form,setForm]=useState({name:'',phone:'',block:'',lot:'',reason:''});
  const serial=useRef(0);
  const busyRef=useRef(false);
  const id=membership?.id;
  const subdivision=membership?.subdivision_id;

  const load=useCallback(async()=>{
    if(!id||!subdivision)return;
    const operation=++serial.current;
    const {data,error:loadError}=await supabase.from('hoa_community_requests').select('*')
      .eq('membership_id',id).eq('subdivision_id',subdivision).order('submitted_at',{ascending:false}).limit(50);
    if(operation!==serial.current)return;
    if(loadError){setError('Could not load community requests. Check your connection and try again.');return;}
    const ids=(data||[]).map(x=>x.id);
    const evidence=ids.length?await supabase.from('hoa_private_attachments').select('id,reference_id,display_name')
      .eq('subdivision_id',subdivision).eq('kind','community_request').in('reference_id',ids):{data:[]};
    if(operation!==serial.current)return;
    setRows(data||[]);setFiles(evidence.data||[]);setScope(id);
    setError(evidence.error?'Supporting files could not be listed.':'');
  },[id,subdivision]);

  useEffect(()=>{
    setShowCreate(false);setError('');load();
    return ()=>{serial.current++;};
  },[load]);

  async function run(action){
    if(busyRef.current)return;
    busyRef.current=true;setBusy(true);
    try{await action();await load();}
    catch(error){Alert.alert('Community request',error.message||'Try again.');}
    finally{busyRef.current=false;setBusy(false);}
  }

  async function create(){
    const profile=kind==='resident_profile';
    if(form.reason.trim().length<10)throw new Error('Enter a reason of at least 10 characters.');
    if(profile&&!form.name.trim())throw new Error('Enter your full name.');
    if(!profile&&(!form.block.trim()||!form.lot.trim()))throw new Error('Enter your corrected block and lot.');
    const {error}=await supabase.rpc('hoa_open_community_request',{
      p_membership:id,p_kind:kind,p_reason:form.reason.trim(),
      ...(profile?{p_name:form.name.trim(),p_phone:form.phone.trim()||null}
        :{p_block:form.block.trim(),p_lot:form.lot.trim()})
    });
    if(error)throw error;
    setShowCreate(false);
  }

  if(!id)return null;
  const list=scope===id?rows:[];
  if(!allowCreate&&!list.length&&!error)return null;
  const muted=[typography.body,{color:colors.textSecondary}];
  function edit(key,value){setForm(previous=>({...previous,[key]:value}));}
  function field(key,caption,extra={}){
    return <TextInput label={caption} value={form[key]} onChangeText={value=>edit(key,value)} editable={!busy} {...extra}/>;
  }
  return <View style={{gap:spacing.md}}>
    <Card title="Community requests">
      <View style={{gap:spacing.sm}}>
        {allowCreate?<><Text style={muted}>Request a correction to your HOA profile or registered address. Staff review the change before it is applied.</Text>
          <Button title={showCreate?'Close correction form':'Request a correction'} variant="secondary" disabled={busy}
            onPress={()=>{
              if(!showCreate)setForm({name:membership.full_name||'',phone:membership.phone||'',block:property?.block||'',lot:property?.lot||'',reason:''});
              setShowCreate(!showCreate);
            }}/></>:null}
        {showCreate?<View style={{gap:spacing.sm}}>
          <SectionTabs choices={choice} value={kind} onChange={setKind}/>
          {kind==='resident_profile'?<>
            {field('name','Full name',{maxLength:160})}
            {field('phone','Contact number',{keyboardType:'phone-pad',maxLength:30})}
          </>:<>
            {field('block','Corrected block',{maxLength:40})}
            {field('lot','Corrected lot',{maxLength:40})}
          </>}
          {field('reason','Reason for correction',{multiline:true,maxLength:1000})}
          <Button title="Submit correction" disabled={busy} onPress={()=>run(create)}/>
        </View>:null}
        {error?<><Text style={muted}>{error}</Text><Button title="Retry" variant="secondary" onPress={load}/></>:null}
        {allowCreate&&!list.length&&!error?<Text style={muted}>No requests yet.</Text>:null}
      </View>
    </Card>
    {list.map(request=><Card key={request.id} title={TYPES[request.kind]||'HOA request'}>
      <View style={{gap:spacing.sm}}>
        <Badge label={label(request.status)} tone={request.status==='approved'?'success':request.status==='rejected'?'danger':'pending'}/>
        <Text style={muted}>{request.reason}</Text>
        {request.staff_note?<Text style={[typography.body,{color:colors.text}]}>HOA response: {request.staff_note}</Text>:null}
        {files.filter(f=>f.reference_id===request.id).map(f=><Text style={muted} key={f.id}>{f.display_name}</Text>)}
        {['submitted','needs_info'].includes(request.status)&&onUpload?<Button title="Attach evidence" variant="secondary" disabled={busy}
          onPress={()=>run(()=>onUpload(request.id))}/>:null}
        {request.status==='needs_info'?<Button title="Send evidence for review" disabled={busy}
          onPress={()=>run(async()=>{
            const {error}=await supabase.rpc('hoa_review_community_request',{
              p_request:request.id,p_action:'submit_evidence',p_note:'Supporting evidence submitted for review.'
            });
            if(error)throw error;
          })}/>:null}
      </View>
    </Card>)}
  </View>;
}

export function ResidentPropertyLocation({propertyId,property,subdivision}) {
  const {colors,typography,spacing,radii}=useV2Theme();
  const [result,setResult]=useState(null), [shown,setShown]=useState(false);
  const request=useRef(0);
  useEffect(()=>{
    setShown(false);
    if(!propertyId)return;
    const generation=++request.current;
    Promise.allSettled([
      supabase.rpc('hoa_resident_community_property',{p_property:propertyId}),
      supabase.rpc('hoa_resident_household_summary',{p_property:propertyId}),
    ]).then(([address,household])=>{
      if(generation===request.current)setResult({id:propertyId,address:address.value?.data?.[0]||null,household:household.value?.data||null});
    });
    return ()=>{request.current++;};
  },[propertyId]);
  if(!propertyId||!property)return null;
  const address=result?.id===propertyId?result.address:null;
  const household=result?.id===propertyId?result.household:null;
  const latitude=address?.latitude,longitude=address?.longitude;
  const hasPin=Number.isFinite(latitude)&&Number.isFinite(longitude);
  const mapsReady=Platform.OS!=='web'&&(Platform.OS!=='android'||Constants.expoConfig?.extra?.androidMapsConfigured!==false);
  const point={latitude,longitude};
  return <Card title="My property">
    <View style={{gap:spacing.sm}}>
      <Text style={[typography.body,{color:colors.text}]}>
        {[address?.phase,'Block '+(address?.block||property.block)+', Lot '+(address?.lot||property.lot)].filter(Boolean).join(' · ')}
      </Text>
      {hasPin&&mapsReady?<Button title={shown?'Hide property map':'Show property map'} variant="secondary" onPress={()=>setShown(!shown)}/>:null}
      {hasPin&&shown&&mapsReady?<MapView style={{height:215,borderRadius:radii.lg,overflow:'hidden'}}
        initialRegion={{...point,latitudeDelta:.008,longitudeDelta:.008}} loadingEnabled>
        <Marker coordinate={point} title="Registered property"/>
      </MapView>:null}
      {hasPin?<Button title="Open location in Google Maps" variant="secondary" onPress={()=>{
        Linking.openURL('https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(latitude+','+longitude))
          .catch(()=>Alert.alert('Map unavailable','Open Google Maps and enter the property address.'));
      }}/>:null}
      <OperationPhotoGallery subdivision={subdivision} purpose="property_photo" target={propertyId} label="View approved property photos"/>
      {household?<View style={{gap:spacing.xs}}>
        <Text style={[typography.sectionTitle,{color:colors.text}]}>Household</Text>
        <Text style={[typography.caption,{color:colors.textSecondary}]}>
          {(label(household.occupancy)||'Occupancy unverified')+(household.capacity?' · Capacity '+household.capacity:'')}
        </Text>
        {household.affiliation?<Text style={[typography.body,{color:colors.text}]}>Your verified affiliation: {label(household.affiliation)}</Text>:null}
        {(household.owners||[]).map((name,i)=><Text key={name+'-'+i} style={[typography.body,{color:colors.text}]}>Verified owner: {name}</Text>)}
        {(household.members||[]).map((member,i)=><Text key={member.name+'-'+i} style={[typography.body,{color:colors.text}]}>
          {member.name} · {label(member.role)}{member.primary?' · Primary contact':''}
        </Text>)}
        {!household.members?.length?<Text style={[typography.caption,{color:colors.textSecondary}]}>No household members recorded.</Text>:null}
      </View>:null}
    </View>
  </Card>;
}
