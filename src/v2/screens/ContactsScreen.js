import React,{useCallback,useEffect,useState} from 'react';
import {Linking,Pressable,Text,View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {supabase} from '../../lib/supabase';
import {useV2Theme} from '../design/ThemeProvider';
import {useMembership} from '../services/MembershipProvider';
import {Screen,Header,Card,EmptyState,ErrorState,Skeleton,OnlineOnlyNotice} from '../components';

function normalizePhone(value){
  return String(value||'').trim().replace(/[^+\d]/g,'');
}

export function ContactsScreen(){
  const {colors,typography,spacing,radii}=useV2Theme();
  const {active,allowed,online,loading:checking,refresh}=useMembership();
  const [contacts,setContacts]=useState([]);
  const [state,setState]=useState({loading:true,error:null});
  const subdivisionId=active?.subdivision_id;
  const load=useCallback(async()=>{
    if(!allowed||!subdivisionId){setContacts([]);setState({loading:false,error:null});return;}
    setState({loading:true,error:null});
    const {data,error}=await supabase.from('hoa_contacts')
      .select('id,name,category,phone_number,sort_order')
      .eq('subdivision_id',subdivisionId)
      .eq('active',true)
      .order('sort_order',{ascending:true})
      .order('name',{ascending:true});
    if(error){setState({loading:false,error:error.message||'Contacts could not be loaded.'});return;}
    setContacts(data||[]);setState({loading:false,error:null});
  },[allowed,subdivisionId]);
  useEffect(()=>{load();},[load]);
  useEffect(()=>{
    if(!subdivisionId)return undefined;
    const channel=supabase.channel(`hoa-contacts-${subdivisionId}`)
      .on('postgres_changes',{event:'*',schema:'public',table:'hoa_contacts',filter:`subdivision_id=eq.${subdivisionId}`},load)
      .subscribe();
    return()=>{supabase.removeChannel(channel);};
  },[subdivisionId,load]);
  async function call(phone){
    const value=normalizePhone(phone);
    if(!value)return;
    try{
      const url=`tel:${value}`;
      if(await Linking.canOpenURL(url))await Linking.openURL(url);
    }catch(error){
      setState(current=>({...current,error:error?.message||'This phone number could not be opened.'}));
    }
  }
  if(online===false)return <Screen><Header title="Contacts" subtitle="Important subdivision numbers"/><OnlineOnlyNotice onRetry={refresh}/></Screen>;
  if(checking)return <Screen><Header title="Contacts" subtitle="Important subdivision numbers"/><Skeleton label="Checking HOA access…"/></Screen>;
  if(!allowed)return <Screen><Header title="Contacts" subtitle="Important subdivision numbers"/><ErrorState message="An approved resident membership is required to view HOA contacts." onRetry={refresh}/></Screen>;
  return <Screen>
    <Header title="Contacts" subtitle="Important subdivision numbers"/>
    <Card style={{marginBottom:spacing.lg}}>
      <Text style={[typography.body,{color:colors.text}]}>Call the subdivision’s emergency and service contacts directly from LifeLedger.</Text>
    </Card>
    {state.error?<ErrorState message={state.error} onRetry={load}/>:state.loading?<Skeleton label="Loading contacts…"/>:contacts.length?contacts.map(contact=><Card key={contact.id} style={{marginBottom:spacing.md}}>
      <View style={{flexDirection:'row',alignItems:'center',gap:spacing.md}}>
        <View style={{width:44,height:44,borderRadius:22,alignItems:'center',justifyContent:'center',backgroundColor:colors.surfaceAlt}}>
          <Ionicons name="call-outline" size={21} color={colors.brand}/>
        </View>
        <View style={{flex:1,gap:spacing.xs}}>
          <Text style={[typography.sectionTitle,{color:colors.text}]}>{contact.name}</Text>
          <Text style={[typography.caption,{color:colors.textSecondary}]}>{contact.category}</Text>
          <Text style={[typography.body,{color:colors.text}]}>{contact.phone_number}</Text>
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel={`Call ${contact.name}`} onPress={()=>call(contact.phone_number)}
          style={({pressed})=>({width:52,height:52,borderRadius:radii.md,alignItems:'center',justifyContent:'center',backgroundColor:colors.primaryButton,opacity:pressed?0.75:1})}>
          <Ionicons name="call" size={22} color={colors.primaryButtonText}/>
        </Pressable>
      </View>
    </Card>):<EmptyState icon="call-outline" title="No contacts published yet" description="The HOA administrator can add emergency and subdivision service contacts from the Admin Panel."/>}
  </Screen>;
}
