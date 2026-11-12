import React,{useCallback,useEffect,useState} from 'react';
import * as DocumentPicker from 'expo-document-picker';
import {Text,View,Linking} from 'react-native';
import {supabase} from '../../lib/supabase';
import {useMembership} from '../services/MembershipProvider';
import {useV2Theme} from '../design/ThemeProvider';
import {Screen,Header,Card,Badge,Button,FormField,Skeleton,EmptyState,ErrorState,OnlineOnlyNotice} from '../components';
export function StaffTasksScreen(){
 const {colors,typography,spacing}=useV2Theme();
 const {active,activeRole,online,allowed,refresh}=useMembership();
 const [tasks,setTasks]=useState([]),[loading,setLoading]=useState(false),[error,setError]=useState('');
 const [notes,setNotes]=useState({});
 const [statusText,setStatusText]=useState('');
 const [propertyDetails,setPropertyDetails]=useState({});
 const load=useCallback(async()=>{
  if(!allowed||activeRole!=='maintenance'||online!==true){setTasks([]);return;}
  setLoading(true);setError('');try{
   const {data,error:e}=await supabase.from('hoa_service_tickets').select('id,property_id,tracking_number,title,details,category,priority,status,due_at,created_at')
    .eq('assigned_to',active.user_id).eq('subdivision_id',active.subdivision_id).order('created_at',{ascending:false}).limit(100);
   if(e)throw e;setTasks(data||[]);
  }catch(e){setError(e?.message||'Could not load assigned work.');}finally{setLoading(false);}
 },[allowed,activeRole,online,active?.user_id,active?.subdivision_id]);
 useEffect(()=>{load();},[load]);
 const openProperty=async task=>{
  if(!task.property_id)throw new Error('No property linked to this task.');
  const {data,error:e}=await supabase.rpc('hoa_pm_field_property',{p_property:task.property_id});
  if(e)throw e;
  const {data:photos,error:pe}=await supabase.from('hoa_property_photos')
   .select('storage_path').eq('property_id',task.property_id).is('deleted_at',null).eq('is_primary',true).limit(1);
  if(pe)throw pe;
  setPropertyDetails(prev=>({...prev,[task.id]:{...data,photoPath:photos?.[0]?.storage_path||null}}));
 };
 const viewPropertyPhoto=async path=>{
  const {data,error:e}=await supabase.storage.from('hoa-property-photos').createSignedUrl(path,60);
  if(e||!data?.signedUrl)throw e||new Error('Photo unavailable');
  await Linking.openURL(data.signedUrl);
 };
 const progress=async task=>{
  const note=(notes[task.id]||'').trim();if(note.length<5)throw new Error('Write at least five characters of progress notes.');
  const {error:e}=await supabase.rpc('hoa_staff_report_progress',{p_ticket:task.id,p_status:'in_progress',p_note:note});
  if(e)throw e;setStatusText('Progress saved.');setNotes(n=>({...n,[task.id]:''}));await load();
 };
 const uploadProof=async(task)=>{
  const picked=await DocumentPicker.getDocumentAsync({type:['image/jpeg','image/png'],copyToCacheDirectory:true,multiple:false});
  if(picked.canceled)return;const file=picked.assets?.[0];if(!file?.uri)throw new Error('No image selected.');
  if(file.size>5*1024*1024)throw new Error('Photo must be 5 MB or smaller.');
  const body=new FormData();body.append('ticket_id',task.id);body.append('note',(notes[task.id]||'').slice(0,500));
  body.append('photo',{uri:file.uri,name:file.name||'after-photo.jpg',type:file.mimeType||'image/jpeg'});
  const {data,error:e}=await supabase.functions.invoke('hoa-work-proof-upload',{body});
  if(e||!data?.success)throw new Error(e?.message||data?.error||'Verification failed. Contact the HOA office.');
  setStatusText('After-photo verified and saved. You can submit completion for review.');
 };
 const finish=async(task)=>{
  const note=(notes[task.id]||'').trim();if(note.length<5)throw new Error('Describe completed work in at least five characters.');
  const {error:e}=await supabase.rpc('hoa_staff_report_progress',{p_ticket:task.id,p_status:'resolved_pending_verification',p_note:note});
  if(e)throw e;setStatusText('Completion submitted for HOA verification.');await load();
 };
 if(online!==true)return <Screen><Header title="Staff tasks"/><OnlineOnlyNotice onRetry={refresh}/></Screen>;
 if(!allowed||activeRole!=='maintenance')return <Screen><ErrorState message="Active maintenance role required." onRetry={refresh}/></Screen>;
 return <Screen><Header title="Assigned work" subtitle="Only your HOA maintenance tasks"/>
 <Button title="Refresh tasks" variant="secondary" onPress={load}/>
 {!!statusText&&<Text style={[typography.body,{color:colors.brand,marginTop:spacing.sm}]}>{statusText}</Text>}
 {loading?<Skeleton/>:error?<ErrorState message={error} onRetry={load}/>:!tasks.length?<EmptyState title="No assigned tasks" description="The HOA office will assign work to your verified account."/>:
 tasks.map(t=><Card key={t.id} style={{marginTop:spacing.md}}>
  <Text style={[typography.sectionTitle,{color:colors.text}]}>{t.title}</Text>
  <Text style={[typography.caption,{color:colors.textSecondary}]}>{t.tracking_number||t.id}{t.due_at?' · Due '+new Date(t.due_at).toLocaleString():''}</Text>
  <View style={{marginVertical:spacing.sm,flexDirection:'row',gap:spacing.sm}}><Badge label={t.status.replaceAll('_',' ')} tone="pending"/><Badge label={t.priority} tone={t.priority==='urgent'?'danger':'neutral'}/></View>
  <Text style={[typography.body,{color:colors.text}]}>{t.details}</Text>
  {!!t.property_id&&<Button title="View Assigned Property" variant="secondary" onPress={()=>openProperty(t)}/>}
  {!!propertyDetails[t.id]&&<View style={{marginVertical:spacing.sm}}>
    <Text style={[typography.label,{color:colors.text}]}>{propertyDetails[t.id].name}</Text>
    <Text style={[typography.caption,{color:colors.textSecondary}]}>Only the location of your assigned task is shown.</Text>
    {!!propertyDetails[t.id].photoPath&&<Button title="View Primary Property Photo" variant="secondary" onPress={()=>viewPropertyPhoto(propertyDetails[t.id].photoPath)}/>}
  </View>}
  {['assigned','in_progress','on_hold'].includes(t.status)?<>
   <FormField label="Work progress note" multiline value={notes[t.id]||''} onChangeText={v=>setNotes(n=>({...n,[t.id]:v}))} placeholder="What work did you perform?" maxLength={1000}/>
   <Button title="Save progress / start task" onPress={()=>progress(t)}/>
   <View style={{height:spacing.sm}}/><Button title="Upload verified after-photo" variant="secondary" onPress={()=>uploadProof(t)}/>
   <View style={{height:spacing.sm}}/><Button title="Submit completion for approval" variant="secondary" onPress={()=>finish(t)}/>
   <Text style={[typography.caption,{color:colors.textSecondary,marginTop:spacing.sm}]}>Your photo must pass server-side malware scanning before completion can be submitted. If scanning is not configured, uploads will be rejected without saving the file.</Text>
  </>:null}
 </Card>)}
 </Screen>;
}
