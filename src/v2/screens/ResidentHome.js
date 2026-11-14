import {QuickStartCard} from '../../uiPolish';
import React,{useCallback,useEffect,useRef,useState} from 'react';
import {Text,View,Pressable} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {supabase} from '../../lib/supabase';
import {useStore} from '../../store';
import {useV2Theme} from '../design/ThemeProvider';
import {useMembership} from '../services/MembershipProvider';
import {Screen,Header,Card,Badge,SectionHeader,Skeleton,EmptyState,OfflineBanner,OnlineOnlyNotice,Button} from '../components';
import { CompactQuickActions } from '../components/CompactQuickActions';
import { useManagedRefresh, RefreshFailureNotice } from '../hooks/useManagedRefresh';
const ACTIONS=[['Pay Dues','card-outline','dues'],['Visitor Pass','qr-code-outline','visitor'],['Gate Pass','car-outline','delivery'],['Book Facility','calendar-outline','bookings'],['Service Request','construct-outline','requests'],['Report Tracking','clipboard-outline','reports'],['Documents','document-text-outline','documents']];
export function ResidentHome({navigation}){
 const {colors,typography,spacing}=useV2Theme();
 const {active,allowed,online,loading:checking,refresh,error:verifyError,membership}=useMembership();
 const {accounts=[]}=useStore();
 const [content,setContent]=useState({loading:true,charges:[],announcements:[],schedules:[],unread:0,address:null,error:null});
 const requestSequence = useRef(0);
 // Existing authorization-scoped queries and projections are preserved.
 const loadHome = useCallback(async ({silent=false}={}) => {
  const sequence = ++requestSequence.current;
  if(!allowed || !active?.property_id || !active?.subdivision_id){
    setContent({loading:false,charges:[],announcements:[],schedules:[],unread:0,address:null,error:null});
    return;
  }
  if(!silent)setContent(old=>({...old,loading:true,error:null}));
  try {
   const [c,a,g,n,p]=await Promise.all([
    supabase.from('hoa_charges').select('id,amount,due_date,status').eq('property_id',active.property_id).limit(50),
    supabase.from('hoa_announcements').select('id,title,body,published_at').eq('subdivision_id',active.subdivision_id).order('published_at',{ascending:false}).limit(3),
    supabase.from('hoa_collection_schedules').select('id,day_of_week,scheduled_time').eq('subdivision_id',active.subdivision_id).eq('active',true).limit(5),
    supabase.from('hoa_notification_inbox').select('id,read_at').eq('user_id',active.user_id).eq('subdivision_id',active.subdivision_id).is('read_at',null).limit(100),
    supabase.from('hoa_properties').select('block,lot').eq('id',active.property_id).maybeSingle(),
   ]);
   const failure=[c,a,g,n,p].find(row=>row.error);
   if(failure)throw failure.error;
   if(requestSequence.current===sequence)setContent({
    loading:false,charges:c.data||[],announcements:a.data||[],schedules:g.data||[],
    unread:(n.data||[]).length,address:p.data||null,error:null,
   });
  }catch(e){
   if(requestSequence.current===sequence){
    if(!silent)setContent(old=>({...old,loading:false,error:e?.message||'Unable to load HOA updates.'}));
    else throw e;
   }
  }
 },[allowed,active?.id,active?.property_id,active?.subdivision_id,active?.user_id]);
 useEffect(()=>{
  loadHome().catch(()=>{});
  return ()=>{requestSequence.current++;};
 },[loadHome]);
 const homeRefresh = useManagedRefresh(()=>loadHome({silent:true}),
  {enabled:allowed&&online===true&&!checking&&!content.loading});
 const open=(section)=>section==='reports'?navigation.navigate('Reports'):navigation.navigate('HOAService',{section});
 const dues=content.charges.filter(c=>!['paid','verified'].includes(c.status));
 const total=dues.reduce((n,c)=>n+Math.max(0,Number(c.balance??c.amount)||0),0);
 const next=dues.filter(x=>x.due_date).sort((a,b)=>a.due_date.localeCompare(b.due_date))[0];
 const money=accounts.reduce((s,a)=>s+(Number(a.balance)||0),0);
 return <Screen refreshControl={homeRefresh.refreshControl}><Header title="Home" subtitle={active?`Welcome, ${active.full_name||'resident'} · ${content.address?`Block ${content.address.block}, Lot ${content.address.lot}`:'HOA resident'}`:'LifeLedger resident' }
  right={<Pressable accessibilityRole="button" accessibilityLabel="Notifications" accessibilityState={{disabled:!allowed}} disabled={!allowed}
    onPress={()=>open('notifications')} style={{width:48,height:48,alignItems:'center',justifyContent:'center'}}>
    <Ionicons name="notifications-outline" size={24} color={colors.brand}/>
    {content.unread>0?<View style={{position:'absolute',right:1,top:1,paddingHorizontal:5,minWidth:18,height:18,borderRadius:9,backgroundColor:colors.status.danger.background,alignItems:'center',justifyContent:'center'}}><Text style={{fontSize:10,color:colors.status.danger.text}}>{content.unread>99?'99+':content.unread}</Text></View>:null}
   </Pressable>}/>
   <OfflineBanner/>
   <RefreshFailureNotice message={homeRefresh.error} onRetry={homeRefresh.refresh}/>
   <QuickStartCard context="v2-resident-home" title="Get started with LifeLedger HOA"
  steps={['Verify your subdivision address.', 'View your dues and request HOA services.', 'Use your six focused personal finance tools offline.']}/>
   {online===false?<OnlineOnlyNotice/>:checking?<Skeleton label="Checking your HOA membership…"/>:!allowed?<Card>
     <Badge tone={membership?.status==='pending'?'pending':'neutral'} label={membership?.status||'Not verified'}/>
     <Text style={[typography.sectionTitle,{color:colors.text,marginTop:spacing.md}]}>HOA access requires approval</Text>
     <Text style={[typography.body,{color:colors.textSecondary,marginVertical:spacing.sm}]}>{verifyError||'Open the HOA tab to verify your address or check approval status.'}</Text>
     <Button title="Open HOA verification" onPress={()=>navigation.navigate('HOA')}/>
   </Card>:<>
    <Card>{content.error?<RefreshFailureNotice message={'HOA summary unavailable: '+content.error} onRetry={()=>loadHome()}/>:null}<View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center'}}><Text style={[typography.label,{color:colors.textSecondary}]}>Dues</Text><Badge tone={dues.length?'pending':'success'} label={dues.length?'Payment due':'Up to date'}/></View>
     {content.loading?<Skeleton/>:<><Text style={[typography.display,{color:colors.text,marginVertical:spacing.xs}]}>{'₱'+total.toLocaleString('en-PH',{minimumFractionDigits:2,maximumFractionDigits:2})}</Text>
       <Text style={[typography.caption,{color:colors.textSecondary,marginBottom:spacing.md}]}>{next?.due_date?'Next due '+next.due_date:'No unpaid due date recorded'}</Text>
       <Button title="Pay Now" onPress={()=>open('dues')}/></>}
    </Card>
    <SectionHeader title="Quick Actions"/>
    <CompactQuickActions actions={ACTIONS} onSelect={open}/>
    <SectionHeader title="Latest Announcements" action="View All" onAction={()=>open('announcements')}/>
    {content.error?<RefreshFailureNotice message={content.error} onRetry={()=>loadHome()}/>:content.announcements.length?content.announcements.map(x=><Card key={x.id} style={{marginBottom:spacing.sm}}><Text style={[typography.body,{fontWeight:'600',color:colors.text}]}>{x.title}</Text><Text numberOfLines={2} style={[typography.caption,{color:colors.textSecondary}]}>{x.body}</Text></Card>):<EmptyState title="No announcements" description="HOA updates will appear here."/>}
    {homeRefresh.lastUpdated ? <Text style={{fontSize:14,lineHeight:20,color:colors.textSecondary,marginTop:spacing.sm}}>Updated Just Now</Text> : null}
    <SectionHeader title="Garbage Collection" action="View schedule" onAction={()=>open('garbage')}/>
    <Card><Text style={[typography.body,{color:colors.text}]}>{content.error?'Collection schedule unavailable until dashboard refresh succeeds.':content.schedules.length?content.schedules.map(x=>`${x.day_of_week||'Scheduled'} · ${x.scheduled_time||'Time TBA'}`).join('\n'):'No active collection schedule published.'}</Text></Card>
   </>}
   <SectionHeader title="Your Personal Finance" action="Open Finance" onAction={()=>navigation.navigate('Finance')}/>
   <Card><Text style={[typography.pageTitle,{color:colors.text}]}>₱{money.toLocaleString('en-PH',{maximumFractionDigits:2})}</Text><Text style={[typography.caption,{color:colors.textSecondary}]}>Available offline, even when HOA services are not.</Text></Card>
  </Screen>;
}
