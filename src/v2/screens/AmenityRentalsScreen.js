import React,{useEffect,useMemo,useState} from 'react';
import {Alert,ScrollView,Text,TextInput,View} from 'react-native';
import {supabase} from '../../lib/supabase';
import {useMembership} from '../services/MembershipProvider';
import {useV2Theme} from '../design/ThemeProvider';
import {Screen,Header,Card,Button,EmptyState,ErrorState,Skeleton,OnlineOnlyNotice} from '../components';
// Days and slots are tap selections; no manually typed booking date/time.
function phDay(offset){const d=new Date(Date.now()+offset*86400000);return new Intl.DateTimeFormat('en-CA',{
 timeZone:'Asia/Manila',year:'numeric',month:'2-digit',day:'2-digit'}).format(d);}
function phISO(day,hm){return new Date(`${day}T${hm}:00+08:00`).toISOString();}
function mins(hm){const [h,m]=hm.split(':').map(Number);return h*60+m;}
function pad(n){return String(n).padStart(2,'0');}
function at(minute){return `${pad(Math.floor(minute/60))}:${pad(minute%60)}`;}
function requestUUID(){
 if(globalThis.crypto?.randomUUID)return globalThis.crypto.randomUUID();
 // Idempotency identifier only, not a secret token.
 return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g,c=>{
  const n=Math.floor(Math.random()*16);return (c==='x'?n:(n&3|8)).toString(16);
 });
}
export function AmenityRentalsScreen(){
 const {colors,spacing,typography,radii}=useV2Theme();const {active,allowed,online,refresh}=useMembership();
 const [facilities,setFacilities]=useState([]),[bookings,setBookings]=useState([]),[facility,setFacility]=useState(null);
 const [day,setDay]=useState(phDay(1)),[availability,setAvailability]=useState(null),[slot,setSlot]=useState(null);
 const [purpose,setPurpose]=useState(''),[guests,setGuests]=useState(0),[accepted,setAccepted]=useState(false);
 const [loading,setLoading]=useState(false),[error,setError]=useState('');
 const load=async()=>{
  if(!active?.subdivision_id||online!==true)return;
  setLoading(true);setError('');try{
   const [f,b]=await Promise.all([
    supabase.from('hoa_facilities').select('id,name,description,active').eq('subdivision_id',active.subdivision_id).eq('active',true).order('name'),
    supabase.from('hoa_amenity_bookings').select('id,facility_id,starts_at,ends_at,status,rental_fee,deposit_due').eq('resident_id',active.user_id).order('starts_at',{ascending:false}).limit(40)
   ]);if(f.error)throw f.error;if(b.error)throw b.error;setFacilities(f.data||[]);setBookings(b.data||[]);
  }catch(e){setError(e?.message||'Amenity Rentals has not been activated for this HOA.');}finally{setLoading(false);}
 };
 const loadAvailability=async()=>{
  if(!facility||!day)return;
  setLoading(true);setError('');setAvailability(null);setSlot(null);setAccepted(false);
  try{const {data,error:e}=await supabase.rpc('hoa_amenity_availability',{p_facility:facility.id,p_day:day});
   if(e)throw e;setAvailability(data);
  }catch(e){setError(e?.message||'Unable to read the calendar.');}finally{setLoading(false);}
 };
 useEffect(()=>{if(allowed&&online===true)load();},[allowed,online,active?.subdivision_id]);
 useEffect(()=>{if(allowed&&online===true&&facility)loadAvailability();},[facility?.id,day]);
 const slots=useMemo(()=>{
  if(!availability?.enabled)return [];
  const weekday=new Date(`${day}T12:00:00+08:00`).getUTCDay();
  const hours=availability.hours?.[weekday];if(!hours)return [];
  const start=mins(hours.open),end=mins(hours.close);
  const duration=Number(availability.min_minutes)||60,step=Number(availability.slot_minutes)||30;
  const buffer=availability.busy||[],out=[];
  for(let t=start;t+duration<=end;t+=step){const finish=t+duration;
   const s=new Date(phISO(day,at(t))).getTime(),e=new Date(phISO(day,at(finish))).getTime();
   const blocked=buffer.some(x=>s<new Date(x.to).getTime()&&new Date(x.from).getTime()<e);
   out.push({label:`${at(t)}–${at(finish)}`,start:at(t),end:at(finish),blocked});
  }return out;
 },[day,availability]);
 const submit=async()=>{
  if(!slot||!facility||!availability?.enabled||!accepted||!purpose.trim()||loading)return;
  Alert.alert('Submit Amenity Request?',`${facility.name}\n${day} ${slot.label} (Philippine Time)\n\nYour reservation request requires approval and possible payment verification.`,[
   {text:'Review',style:'cancel'},{text:'Submit Request',onPress:async()=>{
    setLoading(true);setError('');try{
     const {data,error:e}=await supabase.rpc('hoa_amenity_hold',{
      p_facility:facility.id,p_property:active.property_id,p_start:phISO(day,slot.start),p_end:phISO(day,slot.end),
      p_purpose:purpose.trim(),p_guests:guests,p_waiver_version:availability.waiver_version,p_request_key:requestUUID()});
     if(e)throw e;const {error:e2}=await supabase.rpc('hoa_amenity_submit',{p_booking:data.id});if(e2)throw e2;
     setSlot(null);setAccepted(false);setPurpose('');await load();await loadAvailability();
     Alert.alert('Request Submitted','Your HOA office will review your reservation. A booking is not confirmed until its status shows Confirmed.');
    }catch(e){setError(e?.message||'Booking submission failed. Check your reservations before trying again.');}
    finally{setLoading(false);}
   }}]);
 };
 const ink=typography.body;const pickStyle={minWidth:106,minHeight:44,borderWidth:1,borderColor:colors.inputBorder,padding:10,
  backgroundColor:colors.surface,borderRadius:radii.sm||8,alignItems:'center',justifyContent:'center'};
 if(online!==true)return <Screen><Header title="Amenity Rentals"/><OnlineOnlyNotice onRetry={refresh}/></Screen>;
 if(!allowed)return <Screen><Header title="Amenity Rentals"/><ErrorState message="Approved HOA Resident membership required." onRetry={refresh}/></Screen>;
 return <Screen><Header title="Amenity Rentals" subtitle="Basketball Court · Clubhouse · Pool · Function Hall"/>
  <Button title="Refresh Amenity Calendar" variant="secondary" onPress={load}/>
  {!!error&&<Text accessibilityRole="alert" style={[typography.body,{color:colors.danger||colors.text,marginVertical:spacing.md}]}>{error}</Text>}
  {loading?<Skeleton label="Checking amenity availability…"/>:null}
  <Card style={{marginTop:spacing.md}}>
   <Text style={[typography.sectionTitle,{color:colors.text}]}>1. Choose an Amenity</Text>
   {!facilities.length?<Text style={[ink,{color:colors.textSecondary}]}>No facilities configured. Your HOA administrator must configure and activate the rental module.</Text>:
   <View style={{flexDirection:'row',flexWrap:'wrap',gap:spacing.sm,marginTop:spacing.sm}}>
    {facilities.map(f=><Button key={f.id} title={f.name} variant={facility?.id===f.id?'primary':'secondary'} onPress={()=>{setFacility(f);setDay(phDay(1));}}/>)}
   </View>}
  </Card>
  {!!facility&&<Card style={{marginTop:spacing.md}}>
   <Text style={[typography.sectionTitle,{color:colors.text}]}>2. Choose a Date (Philippine Time)</Text>
   <ScrollView horizontal contentContainerStyle={{gap:spacing.sm,paddingVertical:spacing.sm}}>
    {Array.from({length:30},(_,i)=>phDay(i+1)).map(d=><Button key={d} title={d.slice(5)} variant={day===d?'primary':'secondary'} onPress={()=>setDay(d)}/>)}
   </ScrollView>
   {availability?.enabled===false?<Text style={[ink,{color:colors.textSecondary}]}>This amenity is not accepting online bookings yet.</Text>:null}
   {availability?.enabled?<>
    <Text style={[typography.sectionTitle,{color:colors.text,marginTop:spacing.sm}]}>3. Choose a Time Slot</Text>
    <View style={{flexDirection:'row',flexWrap:'wrap',gap:spacing.sm,marginTop:spacing.sm}}>
     {slots.map(s=><View key={s.label} style={pickStyle}>
      <Button title={`${s.label}${s.blocked?' · Booked':''}`} variant={slot?.label===s.label?'primary':'secondary'} disabled={s.blocked} onPress={()=>setSlot(s)}/>
     </View>)}
    </View>{!slots.length?<Text style={[ink,{color:colors.textSecondary}]}>No configured operating slots for this date.</Text>:null}
   </>:null}
  </Card>}
  {!!slot&&!!availability?.enabled&&<Card style={{marginTop:spacing.md}}>
   <Text style={[typography.sectionTitle,{color:colors.text}]}>4. Confirm Your Booking Details</Text>
   <Text style={[ink,{color:colors.text,marginVertical:spacing.sm}]}>
    Estimated Rental: ₱{Number(availability.owner_rate||0).toFixed(2)} {availability.rate_mode==='hourly'?'per hour':'flat'} · Deposit: ₱{Number(availability.deposit||0).toFixed(2)}
   </Text>
   <TextInput value={purpose} onChangeText={setPurpose} maxLength={400} placeholder="Purpose or event (required)" placeholderTextColor={colors.textSecondary}
    multiline accessibilityLabel="Booking purpose" style={[ink,{borderColor:colors.inputBorder,borderWidth:1,padding:12,minHeight:80,color:colors.text,borderRadius:8}]}/>
   <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginVertical:spacing.md,gap:spacing.sm}}>
    <Text style={[ink,{color:colors.text}]}>Number of Guests: {guests}</Text>
    <Button title="−" variant="secondary" onPress={()=>setGuests(Math.max(0,guests-1))}/>
    <Button title="+" variant="secondary" onPress={()=>setGuests(Math.min(Number(availability.capacity||0),guests+1))}/>
   </View>
   <Text style={[typography.caption,{color:colors.textSecondary,marginBottom:spacing.sm}]}>{availability.policy_text}</Text>
   <Button title={accepted?'✓ Rules and Waiver Accepted':'Read and Accept Rules and Waiver'} variant="secondary" onPress={()=>setAccepted(x=>!x)}/>
   <View style={{height:spacing.md}}/><Button title="Submit Booking Request" disabled={!purpose.trim()||!accepted||loading} onPress={submit}/>
  </Card>}
  <Card style={{marginTop:spacing.md}}>
   <Text style={[typography.sectionTitle,{color:colors.text}]}>My Bookings</Text>
   {!bookings.length?<Text style={[ink,{color:colors.textSecondary}]}>No bookings yet.</Text>:bookings.map(b=><View key={b.id} style={{paddingVertical:spacing.sm}}>
    <Text style={[ink,{color:colors.text}]}>{new Date(b.starts_at).toLocaleString('en-PH',{timeZone:'Asia/Manila'})} — {b.status}</Text>
    <Text style={[typography.caption,{color:colors.textSecondary}]}>₱{b.rental_fee} rental · ₱{b.deposit_due} security deposit</Text>
   </View>)}
  </Card>
  <Text style={[typography.caption,{color:colors.textSecondary,marginVertical:spacing.md}]}>
   Reservation and fee status are informational. Payments are completed outside LifeLedger and verified by authorized HOA staff.
  </Text>
 </Screen>;
}
