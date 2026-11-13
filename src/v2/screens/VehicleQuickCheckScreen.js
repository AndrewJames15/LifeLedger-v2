import React,{useState} from 'react';
import {Text,TextInput,View} from 'react-native';
import {supabase} from '../../lib/supabase';
import {useMembership} from '../services/MembershipProvider';
import {useV2Theme} from '../design/ThemeProvider';
import {Screen,Header,Card,Button,OnlineOnlyNotice,ErrorState} from '../components';
const LABELS={registered:'Registered — Valid Sticker',not_registered:'Not Registered',expired_sticker:'Expired or Missing Sticker',blocked:'Blocked or Deactivated'};
export function VehicleQuickCheckScreen(){
 const {active,activeRole,allowed,online,refresh}=useMembership();
 const {colors,spacing,typography}=useV2Theme();
 const [plate,setPlate]=useState(''),[result,setResult]=useState(null),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const check=async()=>{
  const candidate=plate.trim().toUpperCase();
  if(candidate.replace(/[^A-Z0-9]/g,'').length<3){setError('Enter a vehicle plate number.');return;}
  setError('');setBusy(true);setResult(null);
  try{const {data,error:e}=await supabase.rpc('hoa_vehicle_quick_check',{p_subdivision:active.subdivision_id,p_plate:candidate});
   if(e)throw e;setResult(data);
  }catch(e){setError(e?.message||'Vehicle lookup unavailable.');}finally{setBusy(false);}
 };
 if(online!==true)return <Screen><Header title="Vehicle Quick Check"/><OnlineOnlyNotice onRetry={refresh}/></Screen>;
 if(!allowed||activeRole!=='guard')return <Screen><Header title="Vehicle Quick Check"/><ErrorState message="Authorized security guard access only."/></Screen>;
 return <Screen><Header title="Vehicle Quick Check" subtitle="Server-verified vehicle registration and sticker status"/>
  <Card><Text style={[typography.body,{color:colors.text,marginBottom:spacing.sm}]}>Plate Number</Text>
   <TextInput accessibilityLabel="Vehicle plate number" autoCapitalize="characters" value={plate} onChangeText={setPlate}
    placeholder="ABC 1234" placeholderTextColor={colors.textSecondary} maxLength={24}
    style={[typography.body,{color:colors.text,borderWidth:1,borderColor:colors.inputBorder,borderRadius:8,padding:12,minHeight:48}]}/>
   <View style={{height:spacing.md}}/><Button title={busy?'Checking…':'Check Registration'} disabled={busy} onPress={check}/>
   {!!error&&<Text accessibilityRole="alert" style={[typography.body,{color:colors.danger||colors.text,marginTop:spacing.md}]}>{error}</Text>}
  </Card>
  {!!result&&<Card style={{marginTop:spacing.md}}>
   <Text style={[typography.sectionTitle,{color:colors.text}]}>{LABELS[result.status]||'Manual Review Required'}</Text>
   {!!result.plate&&<Text style={[typography.body,{color:colors.text}]}>{result.plate}</Text>}
   <Text style={[typography.caption,{color:colors.textSecondary,marginTop:spacing.sm}]}>
    Registration check is not automatic permission to enter. Follow your HOA's gate and identity-verification procedures.
   </Text>
  </Card>}
 </Screen>;
}
