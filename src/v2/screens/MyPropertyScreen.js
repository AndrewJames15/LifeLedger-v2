import React,{useCallback,useEffect,useState} from 'react';
import {Text,View,Image} from 'react-native';
import {supabase} from '../../lib/supabase';
import {useMembership} from '../services/MembershipProvider';
import {useV2Theme} from '../design/ThemeProvider';
import {Screen,Header,Card,Button,Skeleton,EmptyState,ErrorState,OnlineOnlyNotice} from '../components';
/** Verified residents can see their own safe property summary, never private owner/tenant notes. */
export function MyPropertyScreen(){
 const {colors,typography,spacing}=useV2Theme();
 const {allowed,active,online,refresh}=useMembership();
 const [state,setState]=useState({loading:true,property:null,photo:null,error:''});
 const load=useCallback(async()=>{
  if(online!==true||!allowed||!active?.property_id){setState({loading:false,property:null,photo:null,error:''});return;}
  setState(x=>({...x,loading:true,error:''}));
  try{
   const {data,error}=await supabase.rpc('hoa_pm_my_property');
   if(error)throw error;
   if(!data){setState({loading:false,property:null,photo:null,error:''});return;}
   const {data:photoRows,error:photoErr}=await supabase.from('hoa_property_photos')
    .select('storage_path').eq('property_id',data.id).is('deleted_at',null).eq('is_primary',true).limit(1);
   if(photoErr)throw photoErr;
   let uri=null;
   if(photoRows?.[0]){const {data:signed,error:e}=await supabase.storage.from('hoa-property-photos').createSignedUrl(photoRows[0].storage_path,60);if(!e)uri=signed?.signedUrl||null;}
   setState({loading:false,property:data,photo:uri,error:''});
  }catch(e){setState({loading:false,property:null,photo:null,error:e?.message||'Cannot load property details.'});}
 },[allowed,active?.property_id,online]);
 useEffect(()=>{load();},[load]);
 if(online!==true)return <Screen><Header title="My Property"/><OnlineOnlyNotice onRetry={refresh}/></Screen>;
 if(!allowed)return <Screen><Header title="My Property"/><ErrorState message="Approved resident membership required." onRetry={refresh}/></Screen>;
 return <Screen><Header title="My Property" subtitle="Your approved HOA property record"/>
  <Button title="Refresh Property" variant="secondary" onPress={load}/>
  {state.loading?<Skeleton label="Loading your registered property…"/>:state.error?<ErrorState message={state.error} onRetry={load}/>:!state.property?<EmptyState title="No Linked Property" description="Contact your HOA office to verify the registered property."/>:
   <Card style={{marginTop:spacing.md}}>
    <Text style={[typography.sectionTitle,{color:colors.text}]}>{state.property.name}</Text>
    <Text style={[typography.caption,{color:colors.textSecondary}]}>{state.property.short_code||'Legacy Property Record'}</Text>
    {state.photo?<Image source={{uri:state.photo}} resizeMode="cover" style={{height:180,width:'100%',borderRadius:12,marginVertical:spacing.md}}/>:<Text style={[typography.body,{color:colors.textSecondary,marginVertical:spacing.md}]}>No Property Photo Yet</Text>}
    <Text style={[typography.body,{color:colors.text}]}>Property Type: {state.property.property_type||'Not Yet Recorded'}</Text>
    <Text style={[typography.body,{color:colors.text}]}>Status: {state.property.status||'Not Yet Recorded'}</Text>
    <Text style={[typography.body,{color:colors.text}]}>Lot Area: {state.property.lot_area_sqm==null?'Not Recorded':state.property.lot_area_sqm+' sqm'}</Text>
    <Text style={[typography.body,{color:colors.text}]}>Floor Area: {state.property.floor_area_sqm==null?'Not Recorded':state.property.floor_area_sqm+' sqm'}</Text>
    <Text style={[typography.caption,{color:colors.textSecondary,marginTop:spacing.md}]}>Read-only record. To correct an address, contact the HOA administrator. Personal contact details, other households and internal notes are not displayed.</Text>
   </Card>}
 </Screen>;
}
