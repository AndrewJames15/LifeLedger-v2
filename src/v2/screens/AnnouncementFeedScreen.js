import React,{useEffect,useState} from 'react';
import {Text,View} from 'react-native';
import {supabase} from '../../lib/supabase';
import {useMembership} from '../services/MembershipProvider';
import {useV2Theme} from '../design/ThemeProvider';
import {Screen,Header,Card,Button,ErrorState,EmptyState,Skeleton,OnlineOnlyNotice} from '../components';
/** Defense in depth: database RLS also hides expired/scheduled announcements from residents. */
export function AnnouncementFeedScreen(){
 const {colors,typography,spacing}=useV2Theme();
 const {active,allowed,online,refresh}=useMembership();
 const [state,setState]=useState({loading:false,items:[],error:''});
 const load=async()=>{
  if(!active?.subdivision_id||online!==true)return;
  setState(x=>({...x,loading:true,error:''}));
  const {data,error}=await supabase.from('hoa_announcements')
   .select('id,title,body,published_at,expires_at,priority,pinned,status')
   .eq('subdivision_id',active.subdivision_id).order('published_at',{ascending:false}).limit(100);
  if(error)setState({loading:false,items:[],error:error.message});
  else{const now=Date.now();setState({loading:false,error:'',items:(data||[]).filter(a=>a.status==='published'&&new Date(a.published_at).getTime()<=now&&
   (!a.expires_at||new Date(a.expires_at).getTime()>now))});}
 };
 useEffect(()=>{if(allowed&&online===true)load();else setState({loading:false,items:[],error:''});},[allowed,online,active?.subdivision_id]);
 if(online!==true)return <Screen><Header title="HOA Announcements"/><OnlineOnlyNotice onRetry={refresh}/></Screen>;
 if(!allowed)return <Screen><Header title="HOA Announcements"/><ErrorState message="An approved HOA account is required."/></Screen>;
 return <Screen><Header title="HOA Announcements" subtitle="Current official subdivision notices"/>
  <Button title="Refresh Announcements" variant="secondary" onPress={load}/>
  {state.loading?<Skeleton label="Checking notices…"/>:state.error?<ErrorState message={state.error} onRetry={load}/>:!state.items.length?<EmptyState title="No Current Announcements" description="Expired and scheduled notices are hidden."/>:
  state.items.map(a=><Card key={a.id} style={{marginTop:spacing.md}}>
   <Text style={[typography.sectionTitle,{color:colors.text}]}>{a.title}{a.priority==='urgent'?' · URGENT':''}</Text>
   <Text style={[typography.caption,{color:colors.textSecondary,marginVertical:spacing.xs}]}>
    Published {new Date(a.published_at).toLocaleString('en-PH',{timeZone:'Asia/Manila'})}
    {a.expires_at?' · Expires '+new Date(a.expires_at).toLocaleString('en-PH',{timeZone:'Asia/Manila'}):''}
   </Text><Text style={[typography.body,{color:colors.text}]}>{a.body}</Text>
  </Card>)}
 </Screen>;
}
