import React from 'react';
import {View} from 'react-native';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {useV2Theme} from '../design/ThemeProvider';
import {withAppearanceRefresh} from '../design/withAppearanceRefresh';
import {V2TabBar} from './V2TabBar';
import {useMembership} from '../services/MembershipProvider';
import {Screen,Header,Card,ListItem,OnlineOnlyNotice,Skeleton,ErrorState} from '../components';
import {PersonalHome} from '../screens/PersonalHome';
import {ResidentHome} from '../screens/ResidentHome';
import {HOAModules,HOA_SECTION_TABS,HOA_SERVICE_TITLES} from '../screens/HOAModules';
import {FacilitiesScreen,FacilityDetailsScreen} from '../screens/FacilitiesScreen';
import {NotificationSettings} from '../screens/NotificationSettings';
import {ProfileHub} from '../screens/ProfileHub';
import {AboutScreen} from '../screens/AboutScreen';
import {COMMUNITY_NAME} from '../../hoa/community';
import {HOAResidentScreen,HOAGuardScreen} from '../../hoa/HOAScreens';
import {SettingsScreen} from '../../screens/MoreScreens';
import {ContactsScreen} from '../screens/ContactsScreen';
import {ResidentShuttleScreen} from '../screens/ShuttleScreen';
import { GuardQuickScan } from '../screens/GuardQuickScan';
import {HelpScreen} from '../../screens/HelpScreen';
import {AccountSecurityScreen} from '../../screens/AccountSecurityScreen';
import {ProfileScreen} from '../../screens/ProfileScreen';
import {SignOutControl} from '../../components/SignOutControl';
import { translate, useLanguage } from '../../language';
const Tab=createBottomTabNavigator();
const Stack=createNativeStackNavigator();
const DETAIL=[
 ['Settings',SettingsScreen,'Settings'],
 ['AccountSecurity',AccountSecurityScreen,'Account security'],['Help',HelpScreen,'Help & tutorials'],
 ['About',AboutScreen,'About LifeLedger'],
 ['Profile',ProfileScreen,'My profile'],
];
// React Navigation retains tab/stack screens between tab changes. Each stable
// wrapper subscribes legacy screens to appearance, preserving their local state.
const THEMED_DETAIL = DETAIL.map(([name,Component,title]) =>
  [name,withAppearanceRefresh(Component),title]);
const ThemedPersonalHome = withAppearanceRefresh(PersonalHome);
const ThemedResidentHome = withAppearanceRefresh(ResidentHome);
const ThemedHOAModules = withAppearanceRefresh(HOAModules);
const ThemedResidentServices = withAppearanceRefresh(ResidentServices);
const ThemedContacts = withAppearanceRefresh(ContactsScreen);
const ThemedShuttle = withAppearanceRefresh(ResidentShuttleScreen);
const ThemedGuardScan = withAppearanceRefresh(GuardQuickScan);
const ThemedGuardInside = withAppearanceRefresh(GuardInside);
const ThemedGuardPasses = withAppearanceRefresh(GuardPasses);
const ThemedGuardIncidents = withAppearanceRefresh(GuardIncidents);
const ThemedGuardProfile = withAppearanceRefresh(GuardProfile);
const ThemedResidentProfile = withAppearanceRefresh(ResidentProfile);
const ThemedPersonalProfile = withAppearanceRefresh(PersonalProfile);
const ThemedCommunitySettings = withAppearanceRefresh(CommunitySettings);
function CommunitySettings({navigation}){
 return <Screen header={<Header title={translate("Settings")} onBack={navigation.goBack}/>}>
   <NotificationSettings/>
   <Card>
     <ListItem title={translate("Account security")} icon="shield-checkmark-outline" onPress={()=>navigation.navigate('AccountSecurity')}/>
     <ListItem title={translate("Help & tutorials")} icon="help-circle-outline" onPress={()=>navigation.navigate('Help')} divider={false}/>
   </Card>
   <SignOutControl/>
 </Screen>;
}
function GuardWorkTab({section}) {return <HOAGuardScreen section={section}/>;}
function GuardInside(){return <GuardWorkTab section="inside"/>;}
function GuardPasses(){return <GuardWorkTab section="passes"/>;}
function GuardIncidents({route}){return <HOAGuardScreen section="incidents" incidentRequest={route.params?.incidentRequest}/>;}
function CommunityProfile({navigation,mode}) {
 const {membership,allowed,online,refresh}=useMembership();
 return <ProfileHub navigation={navigation} mode={mode} membership={membership}
   allowed={allowed} online={online} onRefresh={refresh}/>;
}
function GuardProfile({navigation}){return <CommunityProfile navigation={navigation} mode="guard"/>;}
function ResidentProfile({navigation}){return <CommunityProfile navigation={navigation} mode="resident"/>;}
function PersonalProfile({navigation}){return <ProfileHub navigation={navigation} mode="personal"/>;}
function ResidentServices({route,navigation}){
 const {active,allowed,online,loading,error,refresh}=useMembership();
 const section=route.params?.section||'all';
 const title=HOA_SERVICE_TITLES.get(section);
 const header=<Header title={translate(title||'HOA services')} subtitle={COMMUNITY_NAME} onBack={navigation.goBack}/>;
 if(online!==true)return <Screen header={header} onRefresh={refresh}><OnlineOnlyNotice onRetry={refresh}/></Screen>;
 if(loading && !allowed)return <Screen header={header}><Skeleton label={translate("Confirming approved residency…")}/></Screen>;
 if(!allowed)return <Screen header={header} onRefresh={refresh}><ErrorState message={error||translate("Your HOA membership is not active. Open the HOA tab to check its status.")} onRetry={refresh}/></Screen>;
 if(!title&&section!=='all')return <Screen header={header}><ErrorState message={translate("This HOA service is not available.")}/></Screen>;
 if(section==='facilities')return <FacilitiesScreen header={header} navigation={navigation} subdivisionId={active.subdivision_id}/>;
 if(section==='facilityDetails')return <FacilityDetailsScreen header={header} navigation={navigation} subdivisionId={active.subdivision_id}
   facilityId={route.params?.facilityId}/>;
 return <HOAResidentScreen section={section} header={header}
   announcementId={route.params?.announcementId} initialFacilityId={route.params?.facilityId} sectionTabs={HOA_SECTION_TABS.get(section)}
   onSelectSection={next=>navigation.setParams({section:next})}/>;
}
function GuardAccessCheck(){
 const {colors,spacing}=useV2Theme();
 const {online,loading,allowed,error,refresh}=useMembership();
 if(online!==true)return <Screen header={<Header title={translate("Guard account")}/>} onRefresh={refresh}><OnlineOnlyNotice onRetry={refresh}/><SignOutControl/></Screen>;
 if(loading)return <Screen header={<Header title={translate("Guard account")}/>}><Skeleton label={translate("Checking staff invitation…")}/></Screen>;
 if(!allowed)return <View style={{flex:1}}>
   <View style={{flex:1}}><HOAGuardScreen section="all" onAccessRefresh={refresh}/></View>
   <View style={{paddingHorizontal:spacing.lg,paddingBottom:spacing.md,backgroundColor:colors.background}}><SignOutControl/></View>
  </View>;
 return null;
}
function VerifiedGuardTabs(){
 const {allowed}=useMembership();
 const {colors}=useV2Theme();
 if(!allowed)return <GuardAccessCheck/>;
 return <Tab.Navigator initialRouteName="Scan" tabBar={props=><V2TabBar {...props} primaryRoute="Scan"/>} screenOptions={{headerShown:false,lazy:true,tabBarHideOnKeyboard:true,animation:'fade',sceneStyle:{backgroundColor:colors.background}}}>
  <Tab.Screen name="Inside" component={ThemedGuardInside}/>
  <Tab.Screen name="Passes" component={ThemedGuardPasses}/>
  <Tab.Screen name="Scan" component={ThemedGuardScan}/>
  <Tab.Screen name="Incidents" component={ThemedGuardIncidents}/>
  <Tab.Screen name="Profile" component={ThemedGuardProfile}/>
 </Tab.Navigator>;
}
export function RoleTabs({mode}){
 const {colors}=useV2Theme();
 if(mode==='guard')return <VerifiedGuardTabs/>;
 return <Tab.Navigator key={mode} initialRouteName="Home" tabBar={props=><V2TabBar {...props}/>} screenOptions={{headerShown:false,lazy:true,tabBarHideOnKeyboard:true,animation:'fade',sceneStyle:{backgroundColor:colors.background}}}>
  <Tab.Screen name="Home" component={mode==='resident'?ThemedResidentHome:ThemedPersonalHome}/>
  {mode==='resident'?<>
   <Tab.Screen name="HOA" component={ThemedHOAModules}/>
   <Tab.Screen name="Shuttle" component={ThemedShuttle}/>
   <Tab.Screen name="Contacts" component={ThemedContacts}/>
  </>:null}
  <Tab.Screen name="Profile" component={mode==='resident'?ThemedResidentProfile:ThemedPersonalProfile}/>
 </Tab.Navigator>;
}
function TabsForRole({mode}) {return <RoleTabs mode={mode}/>;}
export function SignedInNavigation({mode}){
 useLanguage(state=>state.choice);
 return <Stack.Navigator key={mode} screenOptions={{headerShown:false}}>
   <Stack.Screen name="Tabs">{()=> <TabsForRole mode={mode}/>}</Stack.Screen>
   {THEMED_DETAIL.filter(([name])=>mode!=='guard'||name!=='Profile').map(([name,Comp,title])=>
     <Stack.Screen key={name} name={name} options={{title:translate(title)}}
       component={name==='Settings'&&['resident','guard'].includes(mode)?ThemedCommunitySettings:Comp}/>)}
   {mode==='resident'?<Stack.Screen name="HOAService" component={ThemedResidentServices} options={{title:translate('HOA Service')}}/>:null}
  </Stack.Navigator>;
}
