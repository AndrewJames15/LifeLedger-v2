import React,{useState} from 'react';
import {Text} from 'react-native';
import {supabase} from '../../lib/supabase';
import {useMembership} from '../services/MembershipProvider';
import {useV2Theme} from '../design/ThemeProvider';
import {Screen,Header,Card,FormField,Button,ErrorState,OnlineOnlyNotice} from '../components';
/** Exact short-code lookups only. The server restricts guards to minimal data. */
export function FieldPropertyLookupScreen(){
 const {online,allowed,activeRole,active,refresh}=useMembership();
 const {colors,typography,spacing}=useV2Theme();
 const [code,setCode]=useState(''),[busy,setBusy]=useState(false),[item,setItem]=useState(null),[error,setError]=useState('');
 const lookup=async()=>{
  const normalized=code.trim().toUpperCase();
  if(!/^P\d+-B\d+-L\d+$/.test(normalized))throw new Error('Enter a short code such as P1-B1-L1.');
  setBusy(true);setError('');setItem(null);
  try{const {data,error:e}=await supabase.rpc('hoa_pm_guard_lookup',{p_subdivision:active.subdivision_id,p_code:normalized});if(e)throw e;
   if(!data)setError('No active property matches that exact code.');else setItem(data);
  }catch(e){setError(e?.message||'Property lookup failed.');}finally{setBusy(false);}
 };
 if(online!==true)return <Screen><Header title="Property Lookup"/><OnlineOnlyNotice onRetry={refresh}/></Screen>;
 if(!allowed||activeRole!=='guard')return <Screen><ErrorState message="Active Security Guard permission required."/></Screen>;
 return <Screen><Header title="Property Lookup" subtitle="Security Guard · Minimal Data Only"/>
  <Card><FormField label="Property Short Code" placeholder="P1-B1-L1" autoCapitalize="characters" value={code} onChangeText={setCode} maxLength={40}/>
   <Button title={busy?'Checking…':'Find Property'} disabled={busy} onPress={lookup}/></Card>
  {!!error&&<ErrorState message={error} onRetry={lookup}/>}
  {item&&<Card style={{marginTop:spacing.md}}><Text style={[typography.sectionTitle,{color:colors.text}]}>{item.name}</Text>
   <Text style={[typography.body,{color:colors.text}]}>Status: {item.status||'Unspecified'}</Text>
   <Text style={[typography.body,{color:colors.text}]}>Resident: {item.resident_name||'Not Listed'}</Text>
   <Text style={[typography.caption,{color:colors.textSecondary}]}>This lookup does not grant entry. Always verify visitors and passes through the live gate-check system.</Text></Card>}
 </Screen>;
}
