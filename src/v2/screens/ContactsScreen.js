import React,{useEffect,useState} from 'react';
import {Linking,Text,View} from 'react-native';
import {supabase} from '../../lib/supabase';
import {useMembership} from '../services/MembershipProvider';
import {useV2Theme} from '../design/ThemeProvider';
import {Screen,Header,Card,Button,Skeleton,EmptyState,ErrorState,OnlineOnlyNotice} from '../components';
export function ContactsScreen(){
 const {colors,typography,spacing}=useV2Theme();const {active,online,allowed,refresh}=useMembership();
 const [items,setItems]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState('');
 const load=async()=>{
  if(!allowed||online!==true)return;
  setLoading(true);setError('');try{
   const {data,error:e}=await supabase.from('hoa_contacts').select('id,name,department,category,phone,email,availability')
    .eq('subdivision_id',active.subdivision_id).eq('active',true).order('display_order').limit(100);
   if(e)throw e;setItems(data||[]);
  }catch(e){setError(e?.message||'Cannot load contacts.');}finally{setLoading(false);}
 };
 useEffect(()=>{let alive=true;if(!allowed||online!==true){setItems([]);setLoading(false);return;}
 (async()=>{setLoading(true);const {data,error:e}=await supabase.from('hoa_contacts').select('id,name,department,category,phone,email,availability').eq('subdivision_id',active.subdivision_id).eq('active',true).order('display_order').limit(100);if(alive){setLoading(false);if(e)setError(e.message);else{setError('');setItems(data||[]);}}})();return()=>{alive=false};
 },[allowed,online,active?.subdivision_id]);
 if(online!==true)return <Screen><Header title="HOA contacts"/><OnlineOnlyNotice onRetry={refresh}/></Screen>;
 if(!allowed)return <Screen><ErrorState message="Active HOA membership required." onRetry={refresh}/></Screen>;
 return <Screen><Header title="HOA contacts" subtitle="Verified HOA and emergency directory"/><Button title="Refresh directory" variant="secondary" onPress={load}/>
 {loading?<Skeleton/>:error?<ErrorState message={error} onRetry={load}/>:!items.length?<EmptyState title="No contacts published" description="Your HOA office will publish approved contact numbers here."/>:items.map(c=><Card key={c.id} style={{marginTop:spacing.md}}>
  <Text style={[typography.sectionTitle,{color:colors.text}]}>{c.name}</Text>
  <Text style={[typography.body,{color:colors.textSecondary}]}>{c.department||c.category}{c.availability?' · '+c.availability:''}</Text>
  {!!c.phone&&<Button title={'Call '+c.phone} variant="secondary" onPress={()=>Linking.openURL('tel:'+c.phone.replace(/[^+\d]/g,''))}/>}
  {!!c.email&&<Text style={[typography.caption,{color:colors.textSecondary,marginTop:spacing.sm}]}>{c.email}</Text>}
 </Card>)}
 <Text style={[typography.caption,{color:colors.textSecondary,marginTop:spacing.md}]}>For emergencies, use official emergency services. Directory numbers are maintained by the HOA administrator.</Text>
 </Screen>;
}
