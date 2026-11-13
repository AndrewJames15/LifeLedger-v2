import React,{useEffect,useState} from 'react';
import {Alert,Image,Text,View} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import {useAuth} from '../../auth';
import {supabase} from '../../lib/supabase';
import {useMembership} from '../services/MembershipProvider';
import {useV2Theme} from '../design/ThemeProvider';
import {Screen,Header,Card,Button,ErrorState,OnlineOnlyNotice,Skeleton} from '../components';
/** Private profile upload. Server refuses all files unless ClamAV + re-encode succeed. */
export function ProfilePhotoScreen(){
 const user=useAuth(s=>s.user),member=useMembership();const {colors,spacing,typography}=useV2Theme();
 const [asset,setAsset]=useState(null),[uri,setUri]=useState(null),[selected,setSelected]=useState(null);
 const [visibility,setVisibility]=useState('staff'),[busy,setBusy]=useState(false),[error,setError]=useState('');
 const load=async()=>{
  if(!user?.id||!member.allowed)return;
  setBusy(true);setError('');try{
   const {data,error:e}=await supabase.from('hoa_profile_media').select('asset_id,visibility').eq('user_id',user.id).maybeSingle();
   if(e)throw e;setAsset(data?.asset_id||null);setVisibility(data?.visibility||'staff');
   if(data?.asset_id){const {data:link,error:le}=await supabase.functions.invoke('hoa-media-link',{
    body:{asset_id:data.asset_id,variant:'medium',action:'view'}});if(le||!link?.url)throw le||new Error('Could not view image');setUri(link.url);}
   else setUri(null);
  }catch(e){setError(e?.message||'Photo is unavailable.');}finally{setBusy(false);}
 };
 useEffect(()=>{if(member.online===true&&member.allowed)load();},[user?.id,member.allowed,member.online]);
 const choose=async()=>{
  const result=await DocumentPicker.getDocumentAsync({type:['image/jpeg','image/png','image/webp'],copyToCacheDirectory:true,multiple:false});
  if(result.canceled||!result.assets?.length)return;
  const file=result.assets[0];if(!file.size||file.size>5*1024*1024){setError('Choose an image smaller than 5 MB.');return;}
  setSelected(file);setError('');
 };
 const upload=async()=>{
  if(!selected||!member.active?.subdivision_id||!user?.id||busy)return;
  setBusy(true);setError('');try{
   const form=new FormData();form.append('subdivision_id',member.active.subdivision_id);form.append('record_id',user.id);
   form.append('category','profile');form.append('visibility',visibility);
   form.append('file',{uri:selected.uri,type:selected.mimeType||'image/jpeg',name:selected.name||'profile.jpg'});
   const {data,error:e}=await supabase.functions.invoke('hoa-media-upload',{body:form});if(e||!data?.accepted)throw e||new Error(data?.error||'Scanner rejected image');
   const {error:e2}=await supabase.rpc('hoa_profile_set_media',{p_asset:data.asset_id,p_visibility:visibility});if(e2)throw e2;
   setSelected(null);await load();Alert.alert('Profile Photo Updated','Your image passed the mandatory private security scanner.');
  }catch(e){setError(e?.message||'Secure upload unavailable. No profile change was made.');}finally{setBusy(false);}
 };
 const remove=()=>Alert.alert('Remove Profile Photo?','The profile image will no longer appear in LifeLedger.',[
  {text:'Cancel',style:'cancel'},{text:'Remove Photo',style:'destructive',onPress:async()=>{
   setBusy(true);setError('');try{const {error:e}=await supabase.rpc('hoa_profile_clear_media');if(e)throw e;
    setAsset(null);setUri(null);setSelected(null);
   }catch(e){setError(e?.message||'Could not remove image.');}finally{setBusy(false);}
  }}]);
 if(member.online!==true)return <Screen><Header title="Profile Photo"/><OnlineOnlyNotice onRetry={member.refresh}/></Screen>;
 if(!member.allowed)return <Screen><Header title="Profile Photo"/><ErrorState message="Active HOA membership required."/></Screen>;
 return <Screen><Header title="Profile Photo" subtitle="Private scanned images only"/>
  <Card><Text style={[typography.sectionTitle,{color:colors.text}]}>My Photo</Text>
   {!!uri&&<Image source={{uri}} style={{width:160,height:160,borderRadius:80,marginVertical:spacing.md,alignSelf:'center'}}/>}
   {!!selected&&<Image source={{uri:selected.uri}} style={{width:160,height:160,borderRadius:80,marginVertical:spacing.md,alignSelf:'center'}}/>}
   {!uri&&!selected?<Text style={[typography.body,{color:colors.textSecondary,marginVertical:spacing.md}]}>No Photo Yet. Tap Choose Photo.</Text>:null}
   <Button title="Choose Photo" variant="secondary" onPress={choose} disabled={busy}/>
   <Text style={[typography.body,{color:colors.text,marginVertical:spacing.md}]}>Who can see your profile photo?</Text>
   <View style={{gap:spacing.sm}}>
    {[["staff","HOA Admin Only"],["guard","HOA Admin & Guards"],["community","HOA Community"]].map(([value,label])=>
     <Button key={value} title={`${visibility===value?'✓ ':''}${label}`} variant="secondary" disabled={busy} onPress={()=>setVisibility(value)}/>)}
   </View>
   {!!selected&&<View style={{marginTop:spacing.md}}><Button title={busy?'Scanning…':'Scan and Save Photo'} disabled={busy} onPress={upload}/></View>}
   {!!asset&&!selected&&<View style={{marginTop:spacing.md}}><Button title="Remove Profile Photo" variant="secondary" onPress={remove} disabled={busy}/></View>}
   {!!error&&<Text accessibilityRole="alert" style={[typography.body,{color:colors.danger||colors.text,marginTop:spacing.md}]}>{error}</Text>}
   <Text style={[typography.caption,{color:colors.textSecondary,marginTop:spacing.md}]}>
    JPG, PNG or WebP, up to 5 MB. Avoid IDs, document numbers and location details. File security checks happen on the server; uploads fail if the malware scanner is unavailable. Cropping tools and camera capture are not part of this pilot.
   </Text>
  </Card>
 </Screen>;
}
