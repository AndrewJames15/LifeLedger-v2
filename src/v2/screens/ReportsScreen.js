import React,{useCallback,useEffect,useState} from 'react';
import {Text,View,Linking} from 'react-native';
import {supabase} from '../../lib/supabase';
import {useMembership} from '../services/MembershipProvider';
import {useV2Theme} from '../design/ThemeProvider';
import {Screen,Header,Card,Badge,FormField,Button,EmptyState,Skeleton,OnlineOnlyNotice,ErrorState} from '../components';

const CATEGORIES=[['utilities','Utilities: water, power, drainage'],['security','Security'],['maintenance','Maintenance / repair'],['noise','Noise'],['sanitation','Garbage / sanitation'],['parking','Parking'],['roads','Road / streetlight'],['neighbor','Neighbor dispute'],['animals','Animal concern'],['safety','Fire / safety'],['amenities','Amenities'],['billing','HOA billing concern'],['other','Other']];
const PRIORITIES=['low','normal','medium','high','urgent'];
// Clickable choices use the same accessible 44+ px targets across all app forms.
export function OptionChips({items,value,onChange}) {
 const {colors,typography,spacing,radii}=useV2Theme();
 return <View style={{flexDirection:'row',flexWrap:'wrap',gap:spacing.sm}}>{items.map(([id,label])=><Button key={id} title={label} variant={value===id?'primary':'secondary'} onPress={()=>onChange(id)} style={{minWidth:110}}/>)}</View>;
}
export function ReportsScreen(){
 const {colors,typography,spacing}=useV2Theme();
 const {active,online,allowed,loading:memberLoading,refresh:verify}=useMembership();
 const [list,setList]=useState([]),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const [selected,setSelected]=useState(null);
 // Keep ticket ID with results; never display the previous ticket's timeline or photos.
 const [progress,setProgress]=useState({ticketId:null,loading:false,events:[],proofs:[],error:''});
 const [progressRetry,setProgressRetry]=useState(0);
 const [title,setTitle]=useState(''),[details,setDetails]=useState(''),[location,setLocation]=useState('');
 const [category,setCategory]=useState('maintenance'),[priority,setPriority]=useState('normal');
 const load=useCallback(async()=>{
  if(!allowed||!active?.property_id){setList([]);return;}
  setBusy(true);setError('');
  try{
   const {data,error:e}=await supabase.from('hoa_service_tickets')
    .select('id,tracking_number,title,category,priority,requested_priority,status,details,location_details,created_at,updated_at,due_at')
    .eq('subdivision_id',active.subdivision_id).eq('resident_id',active.user_id)
    .order('created_at',{ascending:false}).limit(80);
   if(e)throw e;setList(data||[]);
  }catch(e){setError(e?.message||'Unable to load reports.');}finally{setBusy(false);}
 },[allowed,active?.subdivision_id,active?.user_id,active?.property_id]);
 useEffect(()=>{load();},[load]);
 useEffect(()=>{
  let live=true;
  if(!selected||online!==true){setProgress({ticketId:null,loading:false,events:[],proofs:[],error:''});return()=>{live=false;};}
  setProgress({ticketId:selected,loading:true,events:[],proofs:[],error:''});
  (async()=>{try{
   const [history,photos]=await Promise.all([
    supabase.from('hoa_ticket_events').select('id,event_type,note,created_at')
     .eq('ticket_id',selected).eq('visibility','resident').order('created_at',{ascending:true}).limit(100),
    supabase.from('hoa_work_proofs').select('id,object_path,created_at')
     .eq('ticket_id',selected).eq('scan_state','clean').limit(5)
   ]);
   if(history.error)throw history.error;
   if(photos.error)throw photos.error;
   if(live)setProgress({ticketId:selected,loading:false,events:history.data||[],proofs:photos.data||[],error:''});
  }catch(e){if(live)setProgress({ticketId:selected,loading:false,events:[],proofs:[],error:e?.message||'Unable to load the selected report progress.'});}})();
  return()=>{live=false;};
 },[selected,online,progressRetry]);
 const viewProof=async path=>{const {data,error:e}=await supabase.storage.from('hoa-work-proofs').createSignedUrl(path,60);if(e||!data?.signedUrl)throw e||new Error('Proof not available');await Linking.openURL(data.signedUrl);};
 const submit=async()=>{
  if(!allowed||online!==true)throw new Error('Online HOA membership is required.');
  if(title.trim().length<5||details.trim().length<10)throw new Error('Enter a 5-character title and at least 10 characters of detail.');
  const {error:e}=await supabase.rpc('hoa_submit_report',{p_property:active.property_id,p_category:category,p_title:title.trim(),p_details:details.trim(),p_location:location.trim(),p_requested_priority:priority});
  if(e)throw e;
  setTitle('');setDetails('');setLocation('');setPriority('normal');await load();
 };
 if(online!==true)return <Screen><Header title="Report tracking" subtitle="Online HOA service"/><OnlineOnlyNotice onRetry={verify}/></Screen>;
 if(memberLoading)return <Screen><Skeleton label="Verifying HOA membership…"/></Screen>;
 if(!allowed)return <Screen><ErrorState message="Approved resident membership required." onRetry={verify}/></Screen>;
 return <Screen><Header title="Report tracking" subtitle="Submit concerns and check their progress"/>
  <Card><Text style={[typography.sectionTitle,{color:colors.text,marginBottom:spacing.md}]}>Submit a report</Text>
   <Text style={[typography.label,{color:colors.text}]}>Problem type</Text>
   <OptionChips items={CATEGORIES} value={category} onChange={setCategory}/>
   <FormField label="Title" value={title} onChangeText={setTitle} maxLength={140} placeholder="What needs attention?"/>
   <FormField label="Description" value={details} onChangeText={setDetails} multiline maxLength={3000} placeholder="Describe the issue and its impact"/>
   <FormField label="Location (optional)" value={location} onChangeText={setLocation} maxLength={250} placeholder="Street, block, or landmark"/>
   <Text style={[typography.label,{color:colors.text}]}>Suggested urgency (HOA sets the final priority)</Text>
   <OptionChips items={PRIORITIES.map(p=>[p,p==='normal'?'Normal':p==='urgent'?'Urgent':p])} value={priority} onChange={setPriority}/>
   <View style={{height:spacing.md}}/><Button title="Send report" onPress={submit}/>
   <Text style={[typography.caption,{color:colors.textSecondary,marginTop:spacing.sm}]}>Emergencies: contact local emergency services directly. Report tracking is not an emergency dispatch channel.</Text>
  </Card>
  <View style={{height:spacing.lg}}/>
  <Text style={[typography.sectionTitle,{color:colors.text}]}>Your reports</Text>
  <Button title="Refresh reports" variant="secondary" onPress={load}/>
  {busy?<Skeleton/>:error?<ErrorState message={error} onRetry={load}/>:!list.length?<EmptyState title="No reports" description="Submitted HOA concerns will appear here."/>:
   list.map(r=><Card key={r.id} style={{marginTop:spacing.md}}>
    <Text style={[typography.sectionTitle,{color:colors.text}]}>{r.title}</Text>
    <Text style={[typography.caption,{color:colors.textSecondary}]}>{r.tracking_number||r.id} · {new Date(r.created_at).toLocaleDateString()}</Text>
    <View style={{flexDirection:'row',gap:spacing.sm,marginVertical:spacing.sm,flexWrap:'wrap'}}><Badge label={r.status.replaceAll('_',' ')} tone={r.status==='closed'?'success':'pending'}/><Badge label={'Priority: '+r.priority} tone={r.priority==='urgent'?'danger':'neutral'}/></View>
    <Text style={[typography.body,{color:colors.textSecondary}]}>{r.details}</Text>
    <Button title={selected===r.id?'Hide progress':'View progress'} variant="secondary" onPress={()=>setSelected(s=>s===r.id?null:r.id)}/>
    {selected===r.id?<View style={{marginTop:spacing.sm}}>{progress.ticketId!==r.id||progress.loading?<Skeleton label="Loading report progress…"/>:progress.error?<ErrorState message={progress.error} onRetry={()=>setProgressRetry(v=>v+1)}/>:!progress.events.length?<Text style={{color:colors.textSecondary}}>No public progress updates yet.</Text>:progress.events.map(ev=><View key={ev.id} style={{paddingVertical:spacing.sm,borderBottomWidth:1,borderBottomColor:colors.border}}><Text style={[typography.label,{color:colors.text}]}>{ev.event_type.replaceAll('_',' ')} · {new Date(ev.created_at).toLocaleString()}</Text><Text style={[typography.body,{color:colors.textSecondary}]}>{ev.note}</Text></View>)}</View>:null}
    {selected===r.id&&progress.ticketId===r.id&&!progress.loading&&!progress.error?progress.proofs.map(p=><Button key={p.id} title={'View verified completion photo · '+new Date(p.created_at).toLocaleDateString()} variant="secondary" onPress={()=>viewProof(p.object_path)}/>):null}
   </Card>)}
 </Screen>;
}
