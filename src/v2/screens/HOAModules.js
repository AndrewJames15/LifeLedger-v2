import React,{useMemo,useState} from 'react';
import {View} from 'react-native';
import {useV2Theme} from '../design/ThemeProvider';
import {useMembership} from '../services/MembershipProvider';
import {Screen,Header,SectionHeader,TextInput,QuickActionTile,OnlineOnlyNotice,EmptyState,Skeleton,ErrorState} from '../components';
import {HOAResidentScreen} from '../../hoa/HOAScreens';
import {COMMUNITY_NAME} from '../../hoa/community';
import { translate, useLanguage } from '../../language';
const GROUPS=[
 {name:'Community',items:[['Announcements','megaphone-outline','announcements'],['Notifications','notifications-outline','notifications'],['Community requests','create-outline','communityRequests'],['Garbage collection','trash-outline','garbage'],['Election notices','people-outline','elections'],['HOA officers','id-card-outline','officers']]},
 {name:'Facilities & Scheduling',items:[['View Facilities','business-outline','facilities'],['Facility bookings','calendar-outline','bookings'],['Service requests','construct-outline','requests'],['Documents','document-text-outline','documents']]},
 {name:'Finance',items:[['Charges & dues','wallet-outline','dues'],['Payment receipts','receipt-outline','receipts']]},
 {name:'Operations',items:[['Visitor Passes','qr-code-outline','visitor'],['Delivery & Gate Passes','car-outline','delivery'],['Vehicle Stickers','pricetag-outline','vehicles']]},
];
const PAIRED_SECTIONS=[
 [['visitor','Visitor QR Pass'],['visitorHistory','My Recent Visitors']],
 [['delivery','Request Gate Pass'],['deliveryHistory','My Gate Passes']],
 [['requests','New Service Request'],['requestsHistory','My Service Requests']],
 [['bookings','Book a Facility'],['bookingsHistory','My Reservations']],
 [['documents','Request a Document'],['documentsHistory','My Document Requests']],
 [['vehicles','Register a Vehicle'],['vehiclesHistory','My Vehicle Applications']],
 [['garbage','Collection Schedule'],['collectionUpdates','Collection Updates']],
 [['elections','Election Notices'],['practiceBallot','Practice Ballot']],
];
export const HOA_SECTION_TABS=new Map(PAIRED_SECTIONS.flatMap(pair=>pair.map(([id])=>[id,pair])));
export function HOAModules({navigation}){
 const [query,setQuery]=useState('');
 const {spacing}=useV2Theme();
 const {online,loading,allowed,error,refresh}=useMembership();
 const language=useLanguage(state=>state.choice);
 const groups=useMemo(()=>{
  const term=query.trim().toLowerCase();
  return GROUPS.map(group=>({...group,items:group.items.filter(([title])=>
    [title,translate(title)].some(label=>label.toLowerCase().includes(term)))})).filter(group=>group.items.length);
 },[query,language]);
 const header=<Header title="HOA" subtitle={COMMUNITY_NAME} icon="business-outline"/>;
 if(online!==true)return <Screen header={header} onRefresh={refresh}><OnlineOnlyNotice onRetry={refresh}/></Screen>;
 if(loading&&!allowed)return <Screen header={header}><Skeleton label={translate("Verifying HOA access…")}/></Screen>;
 if(!allowed)return error?<Screen header={header} onRefresh={refresh}><ErrorState message={error} onRetry={refresh}/></Screen>:<HOAResidentScreen header={header} section="home"/>;
 return <Screen header={header} onRefresh={refresh}>
  <TextInput label={translate("Search HOA services")} value={query} onChangeText={setQuery} autoCorrect={false} returnKeyType="search"/>
  {!groups.length?<EmptyState title={translate("No matching modules")} description={translate("Try another search term.")}/>:groups.map(g=><View key={g.name} style={{gap:spacing.md}}>
   <SectionHeader title={translate(g.name)}/><View style={{flexDirection:'row',flexWrap:'wrap',gap:spacing.md}}>
   {g.items.map(([title,icon,section])=><QuickActionTile key={section} title={translate(title)} icon={icon} onPress={()=>navigation.navigate('HOAService',{section})}/>)}</View>
  </View>)}
 </Screen>;
}
export const HOA_SERVICE_TITLES=new Map([
 ...GROUPS.flatMap(g=>g.items.map(([title,,id])=>[id,title])),
 ...PAIRED_SECTIONS.flat(),
 ['facilityDetails','Facility Details'],
]);
