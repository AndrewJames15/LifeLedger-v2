import React,{useMemo,useState} from 'react';
import {Text,TextInput,View} from 'react-native';
import {useV2Theme} from '../design/ThemeProvider';
import {useMembership} from '../services/MembershipProvider';
import {Screen,Header,SectionHeader,Card,QuickActionTile,OnlineOnlyNotice,EmptyState,Skeleton,ErrorState,Button} from '../components';
import {HOAResidentScreen} from '../../hoa/HOAScreens';
const GROUPS=[
 {name:'Community',items:[['Announcements','megaphone-outline','announcements'],['Notifications','notifications-outline','notifications'],['My Property','home-outline','myproperty'],['Garbage collection','trash-outline','garbage'],['Election notices','people-outline','elections'],['Online Voting','checkbox-outline','onlinevoting'],['HOA officers','id-card-outline','officers']]},
 {name:'Facilities & Scheduling',items:[['Facility bookings','calendar-outline','bookings'],['Amenity Rentals','basketball-outline','amenities'],['Service requests','construct-outline','requests'],['Report tracking','clipboard-outline','reports'],['Documents','document-text-outline','documents']]},
 {name:'Finance',items:[['Charges & dues','wallet-outline','dues'],['Payment receipts','receipt-outline','receipts']]},
 {name:'Operations',items:[['Visitor Pass','qr-code-outline','visitor'],['Delivery & Gate Pass','car-outline','delivery'],['Vehicle stickers','pricetag-outline','vehicles'],['HOA contacts','call-outline','contacts']]},
];
export function HOAModules({navigation}){
 const [query,setQuery]=useState('');
 const {colors,spacing,typography,radii}=useV2Theme();
 const {online,loading,allowed,error,refresh,membership}=useMembership();
 const groups=useMemo(()=>GROUPS.map(g=>({...g,items:g.items.filter(x=>x[0].toLowerCase().includes(query.toLowerCase()))})).filter(g=>g.items.length),[query]);
 if(online!==true)return <Screen><Header title="HOA" subtitle="Online only"/><OnlineOnlyNotice onRetry={refresh}/></Screen>;
 if(loading)return <Screen><Header title="HOA"/><Skeleton label="Verifying HOA access…"/></Screen>;
 if(!allowed)return error?<Screen><Header title="HOA account"/><ErrorState message={error} onRetry={refresh}/></Screen>:<HOAResidentScreen/>;
 return <Screen><Header title="HOA" subtitle="Online only · Approved residents"/>
  <View style={{borderWidth:1,borderColor:colors.inputBorder,backgroundColor:colors.surface,borderRadius:radii.md,paddingHorizontal:spacing.md,minHeight:48,justifyContent:'center'}}>
   <TextInput accessibilityLabel="Search HOA modules" value={query} onChangeText={setQuery} placeholder="Find an HOA service" placeholderTextColor={colors.textSecondary} style={[typography.body,{color:colors.text}]}/>
  </View>
  {!groups.length?<EmptyState title="No matching modules" description="Try another search term."/>:groups.map(g=><View key={g.name}>
   <SectionHeader title={g.name}/><View style={{flexDirection:'row',flexWrap:'wrap',gap:spacing.md}}>
   {g.items.map(([title,icon,section])=><QuickActionTile key={section} title={title} icon={icon} onPress={()=>section==='onlinevoting'?navigation.navigate('OnlineVoting'):section==='amenities'?navigation.navigate('AmenityRentals'):section==='announcements'?navigation.navigate('Announcements'):section==='reports'?navigation.navigate('Reports'):section==='contacts'?navigation.navigate('Contacts'):section==='myproperty'?navigation.navigate('MyProperty'):navigation.navigate('HOAService',{section})}/>)}</View>
  </View>)}
 </Screen>;
}
export const HOA_SECTIONS=new Set(GROUPS.flatMap(g=>g.items.map(x=>x[2])));
