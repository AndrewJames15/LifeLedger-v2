import React,{useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {Alert,Linking,Platform,Pressable,Text,View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import * as Location from 'expo-location';
import MapView,{Marker} from 'react-native-maps';
import QRCode from 'react-native-qrcode-svg';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {supabase} from '../../lib/supabase';
import {useV2Theme} from '../design/ThemeProvider';
import {useMembership} from '../services/MembershipProvider';
import {Screen,Header,Card,Button,TextInput,EmptyState,ErrorState,Skeleton,OnlineOnlyNotice,Badge,useScreenRefresh} from '../components';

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

function LocationMap({pickup,onChange,colors}){
  if(!pickup)return <View style={{height:190,borderRadius:16,backgroundColor:colors.surfaceAlt,alignItems:'center',justifyContent:'center',padding:20}}>
    <Ionicons name="location-outline" size={28} color={colors.textSecondary}/>
    <Text style={{color:colors.textSecondary,textAlign:'center',marginTop:8}}>Use your current location or search for a pickup point.</Text>
  </View>;
  const region={...pickup,latitudeDelta:0.008,longitudeDelta:0.008};
  return <MapView style={{height:220,borderRadius:16,overflow:'hidden'}} region={region}
    onPress={event=>onChange(coordsFromRegion(event.nativeEvent.coordinate))}
    showsUserLocation
    loadingEnabled>
    <Marker draggable coordinate={pickup} onDragEnd={event=>onChange(coordsFromRegion(event.nativeEvent.coordinate))}/>
  </MapView>;
}

export function ResidentShuttleScreen(){
  const {colors,typography,spacing,radii}=useV2Theme();
  const {active,allowed,online,loading:checking,refresh}=useMembership();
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
    await loadRequests();
    Alert.alert('Request submitted','The subdivision guard has been notified and will contact an available tricycle driver.');
  }
  async function cancel(request){
    const reason=await new Promise(resolve=>Alert.alert('Cancel tricycle request','The guard will be notified that this request is no longer needed.',[
      {text:'Keep request',style:'cancel',onPress:()=>resolve(null)},
      {text:'Cancel request',style:'destructive',onPress:()=>resolve('Cancelled by resident')}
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
  const header=<Header title="Shuttle" subtitle="Tricycle pickup" icon="bus-outline"/>;
  if(online===false)return <Screen header={header} onRefresh={refresh}><OnlineOnlyNotice onRetry={refresh}/></Screen>;
  if(checking&&!allowed)return <Screen header={header}><Skeleton label="Checking HOA access…"/></Screen>;
  if(!allowed)return <Screen header={header} onRefresh={refresh}><ErrorState message="An approved resident membership is required to request a tricycle." onRetry={refresh}/></Screen>;
  return <Screen header={header} onRefresh={loadRequests} refreshDisabled={state.submitting}>
    <Card style={{marginBottom:spacing.lg}}>
      <Text style={[typography.body,{color:colors.text}]}>Your name, address/unit, and contact number are attached automatically. Drag the pin or search for another pickup point before sending.</Text>
      <View style={{marginTop:spacing.md,gap:spacing.sm}}>
        <Button title={state.locating?'Finding your location…':'Use current GPS location'} disabled={state.locating||state.submitting} onPress={locate} icon={<Ionicons name="locate-outline" size={18} color={colors.primaryButtonText}/>}/>
        <LocationMap colors={colors} pickup={pickup} onChange={coords=>{setAccuracy(null);setPickupCoords(coords);}}/>
        {pickup?<Text style={[typography.caption,{color:colors.textSecondary}]}>Pickup coordinates {pickup.latitude.toFixed(6)}, {pickup.longitude.toFixed(6)}</Text>:null}
        <TextInput label="Pickup address or landmark" value={pickupAddress} onChangeText={setPickupAddress} placeholder="Street, gate, or landmark"/>
        <View style={{flexDirection:'row',gap:spacing.sm,alignItems:'flex-end'}}>
          <TextInput style={{flex:1}} label="Search address" value={search} onChangeText={setSearch} placeholder="Search an address"/>
          <Button title={state.searching?'Searching…':'Search'} disabled={state.searching||state.submitting} onPress={searchAddress} style={{minWidth:96}}/>
        </View>
        {searchResults.map(result=><Pressable key={result.place_id} onPress={()=>{setAccuracy(null);setPickupCoords({latitude:Number(result.lat),longitude:Number(result.lon)},result.display_name);setSearchResults([]);}}
          style={{paddingVertical:spacing.sm,borderBottomWidth:1,borderBottomColor:colors.border}}>
          <Text style={[typography.body,{color:colors.text}]}>{result.display_name}</Text>
        </Pressable>)}
        {state.error?<Text accessibilityRole="alert" style={[typography.caption,{color:colors.status.danger.text}]}>{state.error}</Text>:null}
        <Button title={state.submitting?'Submitting…':'Request Tricycle'} disabled={state.submitting||!pickup||!pickupAddress.trim()||Boolean(activeRequest)} onPress={submit}/>
        {activeRequest?<Text style={[typography.caption,{color:colors.textSecondary}]}>You already have an active request below. Complete or cancel it before creating another.</Text>:null}
      </View>
    </Card>
    <Text style={[typography.sectionTitle,{color:colors.text,marginBottom:spacing.md}]}>My shuttle requests</Text>
    {state.loading?<Skeleton label="Loading requests…"/>:requests.length?requests.map(request=><Card key={request.id} style={{marginBottom:spacing.md}}>
      <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center',gap:spacing.sm}}>
        <Text style={[typography.sectionTitle,{color:colors.text,flex:1}]}>{readableStatus(request.status)}</Text>
        <Badge label={readableStatus(request.status)} tone={statusTone(request.status)}/>
      </View>
      <Text style={[typography.body,{color:colors.text,marginTop:spacing.sm}]}>{request.pickup_address}</Text>
      <Text style={[typography.caption,{color:colors.textSecondary}]}>Requested {new Date(request.requested_at).toLocaleString()}</Text>
      <Text style={[typography.caption,{color:colors.textSecondary}]}>Location {Number(request.pickup_lat).toFixed(6)}, {Number(request.pickup_lng).toFixed(6)}</Text>
      <View style={{gap:spacing.sm,marginTop:spacing.md}}>
        <Button title="Open pickup map" variant="secondary" onPress={()=>openMap(request)}/>
        {ACTIVE_STATUSES.includes(request.status)?<Button title="Cancel request" variant="danger" onPress={()=>cancel(request)}/>:null}
        {request.cancelled_reason?<Text style={[typography.caption,{color:colors.textSecondary}]}>Reason: {request.cancelled_reason}</Text>:null}
        {request.pickup_qr_expires_at?<Text style={[typography.caption,{color:colors.textSecondary}]}>Driver map QR valid until {new Date(request.pickup_qr_expires_at).toLocaleString()}</Text>:null}
      </View>
    </Card>):<EmptyState icon="bus-outline" title="No shuttle requests yet" description="Choose a pickup point above and request a tricycle when you need one."/>}
  </Screen>;
}

async function registerGuardPush(){
  if(Platform.OS==='android')await Notifications.setNotificationChannelAsync('hoa-shuttle',{name:'Shuttle requests',importance:Notifications.AndroidImportance.HIGH});
  let permissions=await Notifications.getPermissionsAsync();
  if(!permissions.granted)permissions=await Notifications.requestPermissionsAsync();
  if(!permissions.granted)throw new Error('Notifications permission was not granted.');
  const projectId=Constants.expoConfig?.extra?.eas?.projectId;
  if(!projectId)throw new Error('Configure the Expo EAS project ID before enabling guard push notifications.');
  const token=(await Notifications.getExpoPushTokenAsync({projectId})).data;
  await supabase.rpc('hoa_register_push_token',{p_token:token,p_platform:Platform.OS});
  return token;
}

export function GuardShuttlePanel({member}){
  const {colors,typography,spacing}=useV2Theme();
  const [requests,setRequests]=useState([]);
  const [qr,setQr]=useState(null);
  const [state,setState]=useState({loading:true,working:false,error:null,push:false});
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
        if(payload.eventType==='INSERT')Alert.alert('New tricycle request',`${payload.new?.resident_name||'A resident'} needs a tricycle at ${payload.new?.pickup_address||'the selected pickup point'}.`);
        load();
      }).subscribe();
    return()=>{supabase.removeChannel(channel);};
  },[subdivisionId,load]);
  async function enablePush(){
    setState(current=>({...current,working:true,error:null}));
    try{
      const token=await registerGuardPush();
      await AsyncStorage.setItem(`hoaPush:guard:${token}`,token);
      setState(current=>({...current,working:false,push:true}));
    }catch(error){setState(current=>({...current,working:false,error:error?.message||'Guard notifications could not be enabled.'}));}
  }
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
  return <Card style={{marginBottom:spacing.lg}}>
    <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center',gap:spacing.sm}}>
      <View style={{flex:1}}><Text style={[typography.sectionTitle,{color:colors.text}]}>Tricycle requests</Text><Text style={[typography.caption,{color:colors.textSecondary}]}>Live resident pickup queue</Text></View>
      <Button title={state.push?'Push on':'Enable push'} variant="secondary" disabled={state.working||state.push} onPress={enablePush} style={{minWidth:120}}/>
    </View>
    {state.error?<Text accessibilityRole="alert" style={[typography.caption,{color:colors.status.danger.text,marginTop:spacing.sm}]}>{state.error}</Text>:null}
    {state.loading?<Skeleton label="Loading shuttle queue…"/>:requests.length?requests.map(request=><View key={request.id} style={{paddingVertical:spacing.md,borderBottomWidth:1,borderBottomColor:colors.border}}>
      <Text style={[typography.sectionTitle,{color:colors.text}]}>{request.resident_name}</Text>
      <Text style={[typography.body,{color:colors.text}]}>{request.resident_address} · {request.resident_phone||'No phone recorded'}</Text>
      <Text style={[typography.body,{color:colors.text,marginTop:spacing.xs}]}>{request.pickup_address}</Text>
      <Text style={[typography.caption,{color:colors.textSecondary}]}>Coordinates {Number(request.pickup_lat).toFixed(6)}, {Number(request.pickup_lng).toFixed(6)} · {new Date(request.requested_at).toLocaleString()}</Text>
      <View style={{gap:spacing.sm,marginTop:spacing.md}}>
        <Badge label={readableStatus(request.status)} tone={statusTone(request.status)}/>
        <Button title="Open pickup on map" variant="secondary" onPress={()=>openMap(request)}/>
        {request.status==='pending'?<Button title="Notify available drivers" disabled={state.working} onPress={()=>update(request,'driver_notified')}/>:null}
        {request.status==='driver_notified'?<Button title="Generate driver pickup QR" disabled={state.working} onPress={()=>issueQr(request)}/>:null}
        {request.status==='driver_on_way'?<Button title="Mark request completed" disabled={state.working} onPress={()=>update(request,'completed')}/>:null}
        <Button title="Cancel request" variant="danger" disabled={state.working} onPress={()=>update(request,'cancelled')}/>
      </View>
    </View>):<EmptyState icon="bus-outline" title="No active tricycle requests" description="New resident requests will appear here in real time."/>}
    {qr?<View style={{marginTop:spacing.lg,alignItems:'center',gap:spacing.sm}}>
      <Text style={[typography.sectionTitle,{color:colors.text}]}>Driver pickup QR</Text>
      <QRCode value={qr.map_url} size={220} ecl="M"/>
      <Text style={[typography.caption,{color:colors.textSecondary,textAlign:'center'}]}>Any phone camera can scan this QR. It opens the pickup coordinates in Google Maps without a driver account.</Text>
      <Text selectable style={[typography.caption,{color:colors.textSecondary}]}>{qr.map_url}</Text>
      <Text style={[typography.caption,{color:colors.textSecondary}]}>Valid until {new Date(qr.expires_at).toLocaleString()}</Text>
      <Button title="Share map link" variant="secondary" onPress={()=>Linking.openURL(qr.map_url)}/>
    </View>:null}
  </Card>;
}
