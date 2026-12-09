import { translate } from '../../language';
import React,{useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {Alert,Linking,Platform,Pressable,Share,Text,View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import Constants from 'expo-constants';
import * as Location from 'expo-location';
import MapView,{Marker} from 'react-native-maps';
import QRCode from 'react-native-qrcode-svg';
import {supabase} from '../../lib/supabase';
import {useV2Theme} from '../design/ThemeProvider';
import {useMembership} from '../services/MembershipProvider';
import {Screen,Header,Card,Button,TextInput,EmptyState,ErrorState,Skeleton,OnlineOnlyNotice,Badge,useScreenRefresh} from '../components';
import {SectionTabs} from '../components/ResidentFormControls';
import {formatResidentDate} from '../../hoa/residentDates';

const showPickupMap = Platform.OS !== 'android' || Constants.expoConfig?.extra?.androidMapsConfigured !== false;
const SHUTTLE_SECTIONS=[['request','Request a Tricycle'],['history','My Shuttle Requests']];
const DEFAULT_REGION={latitude:14.5995,longitude:120.9842,latitudeDelta:0.02,longitudeDelta:0.02};
const ACTIVE_STATUSES=['pending','driver_notified','driver_on_way'];

function mapUrl(latitude,longitude){
  return `https://www.google.com/maps/search/?api=1&query=${Number(latitude).toFixed(6)},${Number(longitude).toFixed(6)}`;
}
function statusTone(value){
  if(value==='completed')return 'success';
  if(value==='cancelled')return 'danger';
  if(value==='driver_on_way')return 'info';
  if(value==='driver_notified')return 'pending';
  return 'neutral';
}
function readableStatus(value){
  return String(value||'pending').replaceAll('_',' ').replace(/\b\w/g,letter=>letter.toUpperCase());
}
function formatAddress(place){
  if(!place)return '';
  return [place.name,place.street,place.city,place.subregion,place.region].filter(Boolean).join(', ');
}
function coordsFromRegion(region){
  return {latitude:Number(region.latitude),longitude:Number(region.longitude)};
}

function LocationMap({pickup,onChange}){
  const {colors,spacing,radii,typography}=useV2Theme();
  if(!pickup)return <View style={{minHeight:160,borderRadius:radii.lg,backgroundColor:colors.surfaceAlt,alignItems:'center',justifyContent:'center',padding:spacing.lg,gap:spacing.sm}}>
    <Ionicons name="location-outline" size={28} color={colors.textSecondary}/>
    <Text style={[typography.body,{color:colors.textSecondary,textAlign:'center'}]}>Use your current location or search for a pickup point.</Text>
  </View>;
  const region={...pickup,latitudeDelta:0.008,longitudeDelta:0.008};
  return <MapView style={{height:220,borderRadius:radii.lg,overflow:'hidden'}} region={region}
    onPress={event=>onChange(coordsFromRegion(event.nativeEvent.coordinate))}
    showsUserLocation
    loadingEnabled>
    <Marker draggable coordinate={pickup} onDragEnd={event=>onChange(coordsFromRegion(event.nativeEvent.coordinate))}/>
  </MapView>;
}

export function ResidentShuttleScreen(){
  const {colors,typography,spacing,radii,sizing}=useV2Theme();
  const {active,allowed,online,loading:checking,refresh}=useMembership();
  const [section,setSection]=useState('request');
  const [pickup,setPickup]=useState(null);
  const [pickupAddress,setPickupAddress]=useState('');
  const [accuracy,setAccuracy]=useState(null);
  const [search,setSearch]=useState('');
  const [searchResults,setSearchResults]=useState([]);
  const [requests,setRequests]=useState([]);
  const [state,setState]=useState({loading:true,locating:false,searching:false,submitting:false,error:null});
  const subdivisionId=active?.subdivision_id;
  const membershipId=active?.id;
  const loadRequests=useCallback(async()=>{
    if(!allowed||!active?.user_id){setRequests([]);setState(current=>({...current,loading:false}));return;}
    const {data,error}=await supabase.from('hoa_shuttle_requests')
      .select('id,resident_name,resident_address,resident_phone,pickup_lat,pickup_lng,pickup_address,pickup_accuracy,status,requested_at,driver_notified_at,driver_on_way_at,completed_at,cancelled_at,cancelled_reason,pickup_qr_expires_at')
      .eq('resident_id',active.user_id)
      .order('requested_at',{ascending:false}).limit(20);
    if(error){setState(current=>({...current,loading:false,error:error.message||'Shuttle requests could not be loaded.'}));return;}
    setRequests(data||[]);setState(current=>({...current,loading:false,error:null}));
  },[allowed,active?.user_id]);
  useEffect(()=>{loadRequests();},[loadRequests]);
  useEffect(()=>{
    if(!subdivisionId)return undefined;
    const channel=supabase.channel(`resident-shuttle-${subdivisionId}`)
      .on('postgres_changes',{event:'*',schema:'public',table:'hoa_shuttle_requests',filter:`subdivision_id=eq.${subdivisionId}`},loadRequests)
      .subscribe();
    return()=>{supabase.removeChannel(channel);};
  },[subdivisionId,loadRequests]);

  const setPickupCoords=useCallback(async(coords,addressOverride=null)=>{
    setPickup(coords);
    if(addressOverride){setPickupAddress(addressOverride);return;}
    try{
      const places=await Location.reverseGeocodeAsync(coords);
      setPickupAddress(formatAddress(places?.[0])||`${coords.latitude.toFixed(6)}, ${coords.longitude.toFixed(6)}`);
    }catch(_){setPickupAddress(`${coords.latitude.toFixed(6)}, ${coords.longitude.toFixed(6)}`);}
  },[]);
  const locate=useCallback(async()=>{
    setState(current=>({...current,locating:true,error:null}));
    try{
      const permission=await Location.requestForegroundPermissionsAsync();
      if(permission.status!=='granted')throw new Error('Location permission is required to use your current pickup location. You can search for an address instead.');
      const result=await Location.getCurrentPositionAsync({accuracy:Location.Accuracy.Balanced});
      setAccuracy(Math.round(result.coords.accuracy||0)||null);
      await setPickupCoords({latitude:result.coords.latitude,longitude:result.coords.longitude});
    }catch(error){setState(current=>({...current,locating:false,error:error?.message||'Unable to read your current location.'}));return;}
    setState(current=>({...current,locating:false}));
  },[setPickupCoords]);
  const hasLocated=useRef(false);
  useEffect(()=>{if(allowed&&!hasLocated.current){hasLocated.current=true;locate();}},[allowed,locate]);

  async function searchAddress(){
    if(search.trim().length<3){setState(current=>({...current,error:'Enter at least 3 characters to search for a pickup address.'}));return;}
    setState(current=>({...current,searching:true,error:null}));
    try{
      const response=await fetch(`https://nominatim.openstreetmap.org/search?format=jsonv2&limit=5&q=${encodeURIComponent(search.trim())}`,{headers:{Accept:'application/json','User-Agent':'LifeLedger HOA resident app'}});
      if(!response.ok)throw new Error('Address search is unavailable right now.');
      const rows=await response.json();
      setSearchResults(rows||[]);
      if(!rows?.length)setState(current=>({...current,error:'No matching addresses were found.'}));
    }catch(error){setState(current=>({...current,error:error?.message||'Address search failed.'}));}
    finally{setState(current=>({...current,searching:false}));}
  }
  async function submit(){
    if(!pickup||!pickupAddress.trim()){setState(current=>({...current,error:'Choose a pickup point before submitting.'}));return;}
    setState(current=>({...current,submitting:true,error:null}));
    const {error}=await supabase.rpc('hoa_create_shuttle_request',{
      p_membership:membershipId,p_pickup_lat:pickup.latitude,p_pickup_lng:pickup.longitude,
      p_pickup_address:pickupAddress.trim(),p_pickup_accuracy:accuracy
    });
    if(error){setState(current=>({...current,submitting:false,error:error.message||'The tricycle request could not be submitted.'}));return;}
    setState(current=>({...current,submitting:false,error:null}));
    setSearchResults([]);
    setSection('history');
    await loadRequests();
    Alert.alert(translate("Request submitted"),'The subdivision guard has been notified and will contact an available tricycle driver.');
  }
  async function cancel(request){
    const reason=await new Promise(resolve=>Alert.alert(translate("Cancel tricycle request"),'The guard will be notified that this request is no longer needed.',[
      {text:'Keep request',style:'cancel',onPress:()=>resolve(null)},
      {text:translate("Cancel request"),style:'destructive',onPress:()=>resolve('Cancelled by resident')}
    ]));
    if(!reason)return;
    const {error}=await supabase.rpc('hoa_update_shuttle_request_status',{p_request:request.id,p_status:'cancelled',p_reason:reason});
    if(error){setState(current=>({...current,error:error.message||'The request could not be cancelled.'}));return;}
    await loadRequests();
  }
  async function openMap(request){
    const url=mapUrl(request.pickup_lat,request.pickup_lng);
    try{await Linking.openURL(url);}catch(error){setState(current=>({...current,error:error?.message||'The map could not be opened.'}));}
  }
  const activeRequest=useMemo(()=>requests.find(request=>ACTIVE_STATUSES.includes(request.status)),[requests]);
  const header=<Header title={translate("Shuttle")} subtitle={translate("Tricycle pickup")} icon="bus-outline"/>;
  if(online===false)return <Screen header={header} onRefresh={refresh}><OnlineOnlyNotice onRetry={refresh}/></Screen>;
  if(checking&&!allowed)return <Screen header={header}><Skeleton label={translate("Checking HOA access…")}/></Screen>;
  if(!allowed)return <Screen header={header} onRefresh={refresh}><ErrorState message="An approved resident membership is required to request a tricycle." onRetry={refresh}/></Screen>;
  return <Screen header={header} onRefresh={loadRequests} refreshDisabled={state.submitting}>
    <SectionTabs choices={SHUTTLE_SECTIONS} value={section} onChange={setSection}/>
    {state.error?<Text accessibilityRole="alert" style={[typography.body,{color:colors.status.danger.text}]}>{state.error}</Text>:null}
    {section==='request'?<Card style={{gap:spacing.lg}}>
      <Text style={[typography.body,{color:colors.text}]}>
        Your name, home address, and contact number are shared with the guard. {showPickupMap
          ? 'Move the pin or search for another pickup point before sending.'
          : 'Use your current location or search for a pickup point before sending.'}
      </Text>
      <View style={{gap:spacing.md}}>
        <Button title={state.locating?translate("Finding your location…"):translate("Use my current location")} variant="secondary" disabled={state.locating||state.submitting} onPress={locate} icon={<Ionicons name="locate-outline" size={18} color={colors.secondaryButtonText}/>}/>
        {showPickupMap && <LocationMap pickup={pickup} onChange={coords=>{setAccuracy(null);setPickupCoords(coords);}}/>}
        <TextInput label={translate("Pickup address or landmark")} value={pickupAddress} onChangeText={setPickupAddress} placeholder={translate("Street, gate, or landmark")}/>
        <TextInput label={translate("Search for an address")} value={search} onChangeText={setSearch} placeholder={translate("Street, gate, or landmark")}
          returnKeyType="search" onSubmitEditing={()=>{if(!state.searching&&!state.submitting&&search.trim().length>=3)searchAddress();}}/>
        <Button title={translate("Search")} variant="secondary" loading={state.searching}
          disabled={state.submitting||search.trim().length<3} onPress={searchAddress}/>
        {searchResults.map(result=><Pressable key={result.place_id} onPress={()=>{setAccuracy(null);setPickupCoords({latitude:Number(result.lat),longitude:Number(result.lon)},result.display_name);setSearchResults([]);}}
          accessibilityRole="button" style={{minHeight:sizing.mobileTouchTarget,justifyContent:'center',paddingVertical:spacing.sm,borderBottomWidth:1,borderBottomColor:colors.border}}>
          <Text style={[typography.body,{color:colors.text}]}>{result.display_name}</Text>
        </Pressable>)}
      </View>
      <Button title={state.submitting?translate("Submitting…"):translate("Request Tricycle")} disabled={state.submitting||!pickup||!pickupAddress.trim()||Boolean(activeRequest)} onPress={submit}/>
      {activeRequest?<Text style={[typography.caption,{color:colors.textSecondary}]}>You have an active request. Open My Shuttle Requests to check its status or cancel it.</Text>:null}
    </Card>:<>
    {state.loading?<Skeleton label={translate("Loading requests…")}/>:requests.length?requests.map(request=><Card key={request.id} style={{gap:spacing.sm}}>
      <Badge label={readableStatus(request.status)} tone={statusTone(request.status)}/>
      <Text style={[typography.sectionTitle,{color:colors.text}]}>{request.pickup_address}</Text>
      <Text style={[typography.caption,{color:colors.textSecondary}]}>{translate("Requested")} {formatResidentDate(request.requested_at,true)}</Text>
      <View style={{gap:spacing.md,marginTop:spacing.xs}}>
        <Button title={translate("Open pickup map")} variant="secondary" onPress={()=>openMap(request)}/>
        {ACTIVE_STATUSES.includes(request.status)?<Button title={translate("Cancel request")} variant="danger" onPress={()=>cancel(request)}/>:null}
        {request.cancelled_reason?<Text style={[typography.caption,{color:colors.textSecondary}]}>{translate("Reason:")} {request.cancelled_reason}</Text>:null}
        {request.pickup_qr_expires_at?<Text style={[typography.caption,{color:colors.textSecondary}]}>{translate("Pickup window ends")} {formatResidentDate(request.pickup_qr_expires_at,true)}</Text>:null}
      </View>
    </Card>):<EmptyState icon="bus-outline" title={translate("No shuttle requests yet")} description="Open Request a Tricycle to choose a pickup point."/>}
    </>}
  </Screen>;
}

export function GuardShuttlePanel({member}){
  const {colors,typography,spacing,radii}=useV2Theme();
  const [requests,setRequests]=useState([]);
  const [qr,setQr]=useState(null);
  const [state,setState]=useState({loading:true,working:false,error:null});
  const subdivisionId=member?.subdivision_id;
  const load=useCallback(async()=>{
    if(!subdivisionId){setRequests([]);setState(current=>({...current,loading:false}));return;}
    const {data,error}=await supabase.from('hoa_shuttle_requests')
      .select('id,resident_name,resident_address,resident_phone,pickup_lat,pickup_lng,pickup_address,pickup_accuracy,status,requested_at,driver_notified_at,driver_on_way_at,pickup_qr_expires_at')
      .eq('subdivision_id',subdivisionId)
      .in('status',ACTIVE_STATUSES)
      .order('requested_at',{ascending:false});
    if(error){setState(current=>({...current,loading:false,error:error.message||'Shuttle queue could not be loaded.'}));return;}
    setRequests(data||[]);setState(current=>({...current,loading:false,error:null}));
  },[subdivisionId]);
  useEffect(()=>{load();},[load]);
  useScreenRefresh(load);
  useEffect(()=>{
    if(!subdivisionId)return undefined;
    const channel=supabase.channel(`guard-shuttle-${subdivisionId}`)
      .on('postgres_changes',{event:'*',schema:'public',table:'hoa_shuttle_requests',filter:`subdivision_id=eq.${subdivisionId}`},payload=>{
        if(payload.eventType==='INSERT')Alert.alert(translate("New tricycle request"),`${payload.new?.resident_name||'A resident'} needs a tricycle at ${payload.new?.pickup_address||'the selected pickup point'}.`);
        load();
      }).subscribe();
    return()=>{supabase.removeChannel(channel);};
  },[subdivisionId,load]);
  async function update(request,status){
    setState(current=>({...current,working:true,error:null}));
    const {error}=await supabase.rpc('hoa_update_shuttle_request_status',{p_request:request.id,p_status:status,p_reason:null});
    if(error){setState(current=>({...current,working:false,error:error.message||'The request status could not be updated.'}));return;}
    setQr(null);await load();setState(current=>({...current,working:false,error:null}));
  }
  async function issueQr(request){
    setState(current=>({...current,working:true,error:null}));
    const {data,error}=await supabase.rpc('hoa_issue_shuttle_pickup_qr',{p_request:request.id});
    if(error){setState(current=>({...current,working:false,error:error.message||'The driver pickup QR could not be generated.'}));return;}
    setQr({...data,request});await load();setState(current=>({...current,working:false,error:null}));
  }
  async function openMap(request){
    try{await Linking.openURL(mapUrl(request.pickup_lat,request.pickup_lng));}
    catch(error){setState(current=>({...current,error:error?.message||'The map could not be opened.'}));}
  }
  if(!member)return null;
  return <Card style={{marginBottom:spacing.lg,gap:spacing.md}}>
    <View style={{gap:spacing.xs}}>
      <Text accessibilityRole="header" style={[typography.sectionTitle,{color:colors.text}]}>{translate("Tricycle requests")}</Text>
      <Text style={[typography.caption,{color:colors.textSecondary}]}>{translate("Live resident pickup queue")}</Text>
    </View>
    {state.error?<Text accessibilityRole="alert" style={[typography.caption,{color:colors.status.danger.text}]}>{state.error}</Text>:null}
    {state.loading?<Skeleton label={translate("Loading shuttle queue…")}/>:requests.length?requests.map(request=><View key={request.id} style={{gap:spacing.xs,paddingTop:spacing.md,borderTopWidth:1,borderTopColor:colors.border}}>
      <Text style={[typography.sectionTitle,{color:colors.text}]}>{request.resident_name}</Text>
      <Text style={[typography.body,{color:colors.text}]}>{request.resident_address} · {request.resident_phone||translate("No phone recorded")}</Text>
      <Text style={[typography.body,{color:colors.text}]}>{request.pickup_address}</Text>
      <Text style={[typography.caption,{color:colors.textSecondary}]}>{translate("Coordinates")} {Number(request.pickup_lat).toFixed(6)}, {Number(request.pickup_lng).toFixed(6)} · {new Date(request.requested_at).toLocaleString()}</Text>
      <View style={{gap:spacing.md,marginTop:spacing.sm}}>
        <Badge label={readableStatus(request.status)} tone={statusTone(request.status)}/>
        <Button title={translate("Open pickup on map")} variant="secondary" onPress={()=>openMap(request)}/>
        {request.status==='pending'?<Button title={translate("Notify available drivers")} disabled={state.working} onPress={()=>update(request,'driver_notified')}/>:null}
        {request.status==='driver_notified'?<Button title={translate("Generate driver pickup QR")} disabled={state.working} onPress={()=>issueQr(request)}/>:null}
        {request.status==='driver_on_way'?<Button title={translate("Mark request completed")} disabled={state.working} onPress={()=>update(request,'completed')}/>:null}
        <Button title={translate("Cancel request")} variant="danger" disabled={state.working} onPress={()=>update(request,'cancelled')}/>
      </View>
    </View>):<EmptyState icon="bus-outline" title={translate("No active tricycle requests")} description="New resident requests will appear here in real time."/>}
    {qr?<View style={{paddingTop:spacing.lg,borderTopWidth:1,borderTopColor:colors.border,alignItems:'center',gap:spacing.md}}>
      <Text style={[typography.sectionTitle,{color:colors.text}]}>{translate("Driver pickup QR")}</Text>
      <View style={{padding:spacing.md,backgroundColor:colors.primaryButtonText,borderRadius:radii.sm}}>
        <QRCode value={qr.map_url} size={200} ecl="M"/>
      </View>
      <Text style={[typography.caption,{color:colors.textSecondary,textAlign:'center'}]}>Any phone camera can scan this QR. It opens the pickup coordinates in Google Maps without a driver account.</Text>
      <Text style={[typography.caption,{color:colors.textSecondary}]}>{translate("Pickup window ends")} {formatResidentDate(qr.expires_at,true)}</Text>
      <Button title={translate("Share map link")} variant="secondary" onPress={()=>Share.share({message:qr.map_url})}/>
    </View>:null}
  </Card>;
}
