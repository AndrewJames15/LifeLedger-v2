import React,{useMemo,useState} from 'react';
import {Text,TextInput,View} from 'react-native';
import {useV2Theme} from '../design/ThemeProvider';
import {useMembership} from '../services/MembershipProvider';
import {Screen,Header,SectionHeader,Card,QuickActionTile,OnlineOnlyNotice,EmptyState,Skeleton,ErrorState,Button} from '../components';
import {HOAResidentScreen} from '../../hoa/HOAScreens';
import {COMMUNITY_NAME} from '../../hoa/community';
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
 const {colors,spacing,typography,radii}=useV2Theme();
 const {online,loading,allowed,error,refresh}=useMembership();
 const groups=useMemo(()=>GROUPS.map(g=>({...g,items:g.items.filter(x=>x[0].toLowerCase().includes(query.toLowerCase()))})).filter(g=>g.items.length),[query]);
 const header=<Header title="HOA" subtitle={COMMUNITY_NAME} icon="business-outline"/>;
 if(online!==true)return <Screen header={header} onRefresh={refresh}><OnlineOnlyNotice onRetry={refresh}/></Screen>;
 if(loading&&!allowed)return <Screen header={header}><Skeleton label="Verifying HOA access…"/></Screen>;
 if(!allowed)return error?<Screen header={header} onRefresh={refresh}><ErrorState message={error} onRetry={refresh}/></Screen>:<HOAResidentScreen header={header} section="home"/>;
 return <Screen header={header} onRefresh={refresh}>
  <View style={{borderWidth:1,borderColor:colors.inputBorder,backgroundColor:colors.surface,borderRadius:radii.md,paddingHorizontal:spacing.md,minHeight:48,justifyContent:'center'}}>
   <TextInput accessibilityLabel="Search HOA modules" value={query} onChangeText={setQuery} placeholder="Find an HOA service" placeholderTextColor={colors.textSecondary} style={[typography.body,{color:colors.text}]}/>
  </View>
  {!groups.length?<EmptyState title="No matching modules" description="Try another search term."/>:groups.map(g=><View key={g.name} style={{gap:spacing.md}}>
   <SectionHeader title={g.name}/><View style={{flexDirection:'row',flexWrap:'wrap',gap:spacing.md}}>
   {g.items.map(([title,icon,section])=><QuickActionTile key={section} title={title} icon={icon} onPress={()=>navigation.navigate('HOAService',{section})}/>)}</View>
  </View>)}
 </Screen>;
}
export const HOA_SERVICE_TITLES=new Map([
 ...GROUPS.flatMap(g=>g.items.map(([title,,id])=>[id,title])),
 ...PAIRED_SECTIONS.flat(),
 ['facilityDetails','Facility Details'],
]);
