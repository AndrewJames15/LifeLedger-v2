import { translate } from '../../language';
import React, { useEffect, useState } from 'react';
import { Image, Text, View } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { supabase } from '../../lib/supabase';
import { formatResidentDate } from '../../hoa/residentDates';
import { useV2Theme } from '../design/ThemeProvider';
import { Button } from './Button';
import { Card } from './Primitives';

const limit = 2 * 1024 * 1024;
const photoStates = { clean: 'Approved', pending: 'Awaiting scan', scanning: 'Processing', failed: 'Scan needs attention', rejected: 'Rejected' };

export function OperationPhotoGallery({ subdivision, purpose, target, writable = false, label = 'View photos' }) {
  const { colors, spacing, typography, radii } = useV2Theme();
  const [expanded,setExpanded] = useState(false);
  const [photos,setPhotos] = useState([]);
  const [message,setMessage] = useState('');
  const [busy,setBusy] = useState(false);
  const scope = [subdivision,purpose,target].join('/');
  useEffect(() => { setExpanded(false);setPhotos([]);setMessage(''); },[scope]);
  if (!subdivision || !target) return null;

  async function load() {
    const { data,error } = await supabase.rpc('hoa_operation_images',{p_scope:subdivision,p_purpose:purpose,p_target:target});
    if (error) throw error;
    const visible=(data||[]).filter(row=>writable || row.state==='clean');
    const paths=visible.filter(row=>row.state==='clean' && row.approved_path).map(row=>row.approved_path);
    const links=paths.length?await supabase.storage.from('hoa-upload-approved').createSignedUrls(paths,90):{data:[]};
    if (links.error) throw links.error;
    const urls=new Map((links.data||[]).map(row=>[row.path,row.signedUrl]));
    setPhotos(visible.map(row=>({...row,scope,url:urls.get(row.approved_path)})));
    setMessage(visible.length?'':'No approved photos available.');
  }
  async function toggle() {
    setExpanded(!expanded);
    if (!expanded) {
      setMessage('Loading photos…');
      try { await load(); } catch { setMessage('Unable to load photos. Close and reopen to retry.'); }
    }
  }
  async function submit(uploadId) {
    if (busy) return;
    setBusy(true);
    try {
      const headers={'x-subdivision-id':subdivision,'x-photo-purpose':purpose,'x-target-id':target};
      let body={upload_id:uploadId};
      if(!uploadId) {
        const selected=await DocumentPicker.getDocumentAsync({type:'image/jpeg',copyToCacheDirectory:true});
        if(selected.canceled||!selected.assets?.length) return;
        const image=selected.assets[0];
        if(image.size>limit) throw new Error('Choose a JPG photo up to 2 MB.');
        const bytes=await new File(image.uri).bytes();
        if(!bytes.byteLength||bytes.byteLength>limit) throw new Error('Choose a JPG photo up to 2 MB.');
        body=bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength);
        headers['Content-Type']='image/jpeg';
        headers['x-photo-name']=encodeURIComponent(image.name||'Incident photo.jpg');
      }
      const {data,error}=await supabase.functions.invoke('property-photo-upload',{body,headers});
      if(error) {
        const detail=await error.context?.json?.().catch(()=>null);
        throw new Error(detail?.error||'Unable to save the photo. Reopen the list and try again.');
      }
      setExpanded(true);
      await load();
      if(data?.message) setMessage(data.message);
    } catch(error) { setMessage(error.message); }
    finally { setBusy(false); }
  }
  return <View style={{gap:spacing.sm}}>
    <Button title={expanded?translate("Hide photos"):label} variant="secondary" onPress={toggle} />
    {expanded&&photos.filter(row=>row.scope===scope).map(row=><View key={row.upload_id} style={{gap:spacing.xs}}>
      {row.url?<Image source={{uri:row.url}} accessibilityLabel={row.original_name} resizeMode="contain"
        style={{height:190,backgroundColor:colors.surface,borderRadius:radii.md}}/>:null}
      {writable?<Text style={[typography.caption,{color:colors.textSecondary}]}>{row.original_name} · {photoStates[row.state]||row.state}</Text>:null}
      {writable&&['pending','scanning','failed'].includes(row.state)
        ?<Button title={translate("Retry scan")} variant="secondary" disabled={busy} onPress={()=>submit(row.upload_id)}/>:null}
    </View>)}
    {writable?<Button title={translate("Attach incident photo")} variant="secondary" disabled={busy} onPress={()=>submit()}/>:null}
    {message&&(expanded||writable)?<Text accessibilityLiveRegion="polite" style={[typography.caption,{color:colors.textSecondary}]}>{message}</Text>:null}
  </View>;
}

export function GuardNotices({ subdivision }) {
  const {colors,spacing,typography}=useV2Theme();
  const [rows,setRows]=useState([]);
  const [message,setMessage]=useState('');
  async function refresh() {
    setMessage('Loading notices…');
    const {data,error}=await supabase.rpc('hoa_guard_notices',{p_scope:subdivision});
    setRows(error?[]:data||[]);
    setMessage(error?'Unable to load notices.':data?.length?'':'No active notices.');
  }
  return <Card title={translate("Safety and maintenance notices")}>
    <View style={{gap:spacing.sm}}>
      <Button title={translate("Refresh notices")} variant="secondary" onPress={refresh}/>
      {rows.filter(row=>!row.expires_at||Date.parse(row.expires_at)>Date.now()).map(row=><View key={row.id}>
        <Text style={[typography.sectionTitle,{color:colors.text}]}>{row.title}</Text>
        <Text style={[typography.caption,{color:colors.textSecondary}]}>{formatResidentDate(row.published_at,true)}</Text>
        <Text style={[typography.body,{color:colors.text}]}>{row.body}</Text>
        <OperationPhotoGallery subdivision={subdivision} purpose="announcement_media" target={row.id}/>
      </View>)}
      {message?<Text style={[typography.caption,{color:colors.textSecondary}]}>{message}</Text>:null}
    </View>
  </Card>;
}
