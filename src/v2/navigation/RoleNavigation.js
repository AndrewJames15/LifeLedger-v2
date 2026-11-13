import React from 'react';
import {View} from 'react-native';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {useV2Theme} from '../design/ThemeProvider';
import {withAppearanceRefresh} from '../design/withAppearanceRefresh';
import {V2TabBar} from './V2TabBar';
import {useMembership} from '../services/MembershipProvider';
import {Screen,Header,OnlineOnlyNotice,Skeleton,ErrorState} from '../components';
import {ReportsScreen} from '../screens/ReportsScreen';
import {OnlineVotingScreen} from '../screens/OnlineVotingScreen';
import {AmenityRentalsScreen} from '../screens/AmenityRentalsScreen';
import {AnnouncementFeedScreen} from '../screens/AnnouncementFeedScreen';
import {VehicleQuickCheckScreen} from '../screens/VehicleQuickCheckScreen';
import {ProfilePhotoScreen} from '../screens/ProfilePhotoScreen';
import {ContactsScreen} from '../screens/ContactsScreen';
import {MyPropertyScreen} from '../screens/MyPropertyScreen';
import {FieldPropertyLookupScreen} from '../screens/FieldPropertyLookupScreen';
import {StaffTasksScreen} from '../screens/StaffTasksScreen';
import {ResidentHome} from '../screens/ResidentHome';
import {HOAModules,HOA_SECTIONS} from '../screens/HOAModules';
import {FinanceHub} from '../screens/FinanceHub';
import {FieldSettingsScreen} from '../screens/FieldSettingsScreen';
import {ProfileHub} from '../screens/ProfileHub';
import {FirstUseTourGate} from '../tutorial/FirstUseTourGate';
import {InteractiveTutorialScreen} from '../tutorial/InteractiveTutorialScreen';
import {PrivacyScreen,AboutScreen} from '../screens/PrivacyAbout';
import {HOAResidentScreen,HOAGuardScreen} from '../../hoa/HOAScreens';
import {MoneyScreen,SavingsScreen} from '../../screens/PersonalScreens';
import {BudgetScreen,AffordScreen,LifeCostScreen,SettingsScreen} from '../../screens/MoreScreens';
import {InsightsScreen} from '../../screens/InsightsScreen';
import {HOAHelpScreen} from '../screens/HOAHelpScreen';
import {AccountSecurityScreen} from '../../screens/AccountSecurityScreen';
import {ProfileScreen} from '../../screens/ProfileScreen';
import {SignOutControl} from '../../components/SignOutControl';

const Tab=createBottomTabNavigator();
const Stack=createNativeStackNavigator();
// Removing routes from navigation does NOT delete saved personal financial records.
const DETAIL=[
 ['Money',MoneyScreen,'Accounts & transactions'],
 ['Budget',BudgetScreen,'Budgets'],
 ['Savings',SavingsScreen,'Savings goals'],
 ['Insights',InsightsScreen,'Spending insights'],
 ['Afford',AffordScreen,'Can I afford this?'],
 ['LifeCost',LifeCostScreen,'Life cost'],
 ['Settings',SettingsScreen,'Settings'],
 ['AccountSecurity',AccountSecurityScreen,'Account security'],
 ['Help',HOAHelpScreen,'Help & tutorials'],
 ['Privacy',PrivacyScreen,'Privacy'],
 ['About',AboutScreen,'About LifeLedger'],
 ['Profile',ProfileScreen,'My profile'],
];
// Stable component identities preserve form state and refresh legacy themes when appearance changes.
const THEMED_DETAIL=DETAIL.map(([name,Component,title])=>[name,withAppearanceRefresh(Component),title]);
const ThemedResidentHome=withAppearanceRefresh(ResidentHome);
const ThemedHOAModules=withAppearanceRefresh(HOAModules);
const ThemedFinanceHub=withAppearanceRefresh(FinanceHub);
const ThemedResidentServices=withAppearanceRefresh(ResidentServices);
const ThemedGuardScan=withAppearanceRefresh(GuardScan);
const ThemedGuardInside=withAppearanceRefresh(GuardInside);
const ThemedGuardPasses=withAppearanceRefresh(GuardPasses);
const ThemedGuardIncidents=withAppearanceRefresh(GuardIncidents);
const ThemedGuardProfile=withAppearanceRefresh(GuardProfile);
const ThemedResidentProfile=withAppearanceRefresh(ResidentProfile);
const ThemedStaffTasks=withAppearanceRefresh(StaffTasksScreen);
const ThemedContacts=withAppearanceRefresh(ContactsScreen);
const ThemedMyProperty=withAppearanceRefresh(MyPropertyScreen);
const ThemedPropertyLookup=withAppearanceRefresh(FieldPropertyLookupScreen);
const ThemedReports=withAppearanceRefresh(ReportsScreen);
const ThemedOnlineVoting=withAppearanceRefresh(OnlineVotingScreen);
const ThemedAmenityRentals=withAppearanceRefresh(AmenityRentalsScreen);
const ThemedAnnouncements=withAppearanceRefresh(AnnouncementFeedScreen);
const ThemedVehicleQuickCheck=withAppearanceRefresh(VehicleQuickCheckScreen);
const ThemedProfilePhoto=withAppearanceRefresh(ProfilePhotoScreen);
const ThemedFieldSettings=withAppearanceRefresh(FieldSettingsScreen);
const ThemedResidentAccountSecurity=withAppearanceRefresh(AccountSecurityScreen);
const ThemedPrivacy=withAppearanceRefresh(PrivacyScreen);
const ThemedAbout=withAppearanceRefresh(AboutScreen);
const ThemedHelp=withAppearanceRefresh(HOAHelpScreen);

function GuardWorkTab({section}){return <HOAGuardScreen section={section}/>;}
function GuardScan(){return <GuardWorkTab section="scan"/>;}
function GuardInside(){return <GuardWorkTab section="inside"/>;}
function GuardPasses(){return <GuardWorkTab section="passes"/>;}
function GuardIncidents(){return <GuardWorkTab section="incidents"/>;}
function GuardProfile({navigation}){return <ProfileHub navigation={navigation} mode="guard"/>;}
function ResidentProfile({navigation}){return <ProfileHub navigation={navigation} mode="resident"/>;}
function ResidentServices({route}){
 const {allowed,online,loading,error,refresh}=useMembership();
 const section=route.params?.section||'all';
 if(online!==true)return <Screen><Header title="HOA service" subtitle="Online only"/><OnlineOnlyNotice onRetry={refresh}/></Screen>;
 if(loading)return <Screen><Skeleton label="Confirming approved residency…"/></Screen>;
 if(!allowed)return <Screen><ErrorState message={error||'Your HOA membership is not active. Open the HOA tab to check its status.'} onRetry={refresh}/></Screen>;
 if(!HOA_SECTIONS.has(section)&&section!=='all')return <Screen><ErrorState message="This HOA service is not available."/></Screen>;
 return <HOAResidentScreen section={section}/>;
}
function GuardAccessCheck(){
 const {colors}=useV2Theme();
 const {online,loading,allowed,error,refresh}=useMembership();
 if(online!==true)return <Screen><Header title="Field staff account"/><OnlineOnlyNotice onRetry={refresh}/><SignOutControl/></Screen>;
 if(loading)return <Screen><Header title="Field staff account"/><Skeleton label="Checking staff invitation…"/></Screen>;
 if(!allowed)return <View style={{flex:1}}>
  <View style={{flex:1}}><HOAGuardScreen section="all" onInviteClaimed={refresh}/></View>
  <View style={{paddingHorizontal:16,paddingBottom:12,backgroundColor:colors.background}}><SignOutControl/></View>
 </View>;
 return null;
}
function VerifiedGuardTabs(){
 const {allowed,activeRole}=useMembership();
 const {colors}=useV2Theme();
 if(!allowed)return <GuardAccessCheck/>;
 if(activeRole==='maintenance')return <Tab.Navigator key="maintenance" initialRouteName="Tasks" tabBar={props=><V2TabBar {...props}/>} screenOptions={{headerShown:false,lazy:true,tabBarHideOnKeyboard:true,animation:'fade',sceneStyle:{backgroundColor:colors.background}}}>
  <Tab.Screen name="Tasks" component={ThemedStaffTasks}/>
  <Tab.Screen name="Contacts" component={ThemedContacts}/>
  <Tab.Screen name="Profile" component={ThemedGuardProfile}/>
 </Tab.Navigator>;
 return <Tab.Navigator key="guard" initialRouteName="Scan" tabBar={props=><V2TabBar {...props}/>} screenOptions={{headerShown:false,lazy:true,tabBarHideOnKeyboard:true,animation:'fade',sceneStyle:{backgroundColor:colors.background}}}>
  <Tab.Screen name="Scan" component={ThemedGuardScan}/>
  <Tab.Screen name="Inside" component={ThemedGuardInside}/>
  <Tab.Screen name="Passes" component={ThemedGuardPasses}/>
  <Tab.Screen name="Incidents" component={ThemedGuardIncidents}/>
  <Tab.Screen name="Profile" component={ThemedGuardProfile}/>
 </Tab.Navigator>;
}
export function RoleTabs({mode}){
 const {colors}=useV2Theme();
 if(mode==='guard')return <VerifiedGuardTabs/>;
 return <Tab.Navigator key="resident" initialRouteName="Home" tabBar={props=><V2TabBar {...props}/>} screenOptions={{headerShown:false,lazy:true,tabBarHideOnKeyboard:true,animation:'fade',sceneStyle:{backgroundColor:colors.background}}}>
  <Tab.Screen name="Home" component={ThemedResidentHome}/>
  <Tab.Screen name="HOA" component={ThemedHOAModules}/>
  <Tab.Screen name="Finance" component={ThemedFinanceHub}/>
  <Tab.Screen name="Profile" component={ThemedResidentProfile}/>
 </Tab.Navigator>;
}
function TabsForRole({mode,navigation}){return <><RoleTabs mode={mode}/><FirstUseTourGate navigation={navigation} mode={mode}/></>;}
export function SignedInNavigation({mode}){
 const {colors}=useV2Theme();
 return <Stack.Navigator key={mode} screenOptions={{headerTintColor:colors.brand,headerStyle:{backgroundColor:colors.background},headerTitleStyle:{color:colors.text,fontSize:18,fontWeight:'700'},headerShadowVisible:false}}>
  <Stack.Screen name="Tabs" options={{headerShown:false}}>{({navigation})=><TabsForRole mode={mode} navigation={navigation}/>}</Stack.Screen>
  <Stack.Screen name="Tutorial" options={{headerShown:false}} component={InteractiveTutorialScreen}/>
  {mode==='resident'?<>
   {THEMED_DETAIL.map(([name,Comp,title])=><Stack.Screen key={name} name={name} options={{title}} component={Comp}/>)}
   <Stack.Screen name="MyProperty" component={ThemedMyProperty} options={{title:'My Property'}}/>
   <Stack.Screen name="Reports" component={ThemedReports} options={{title:'Report tracking'}}/>
   <Stack.Screen name="OnlineVoting" component={ThemedOnlineVoting} options={{title:'Online voting'}}/>
   <Stack.Screen name="AmenityRentals" component={ThemedAmenityRentals} options={{title:'Amenity Rentals'}}/>
   <Stack.Screen name="Announcements" component={ThemedAnnouncements} options={{title:'HOA Announcements'}}/>
   <Stack.Screen name="ProfilePhoto" component={ThemedProfilePhoto} options={{title:'Profile Photo'}}/>
   <Stack.Screen name="Contacts" component={ThemedContacts} options={{title:'HOA contacts'}}/>
   <Stack.Screen name="HOAService" component={ThemedResidentServices} options={{title:'HOA Service'}}/>
  </>:null}
  {mode==='guard'?<>
   <Stack.Screen name="PropertyLookup" component={ThemedPropertyLookup} options={{title:'Property Lookup'}}/>
   <Stack.Screen name="VehicleQuickCheck" component={ThemedVehicleQuickCheck} options={{title:'Vehicle Quick Check'}}/>
   <Stack.Screen name="ProfilePhoto" component={ThemedProfilePhoto} options={{title:'Profile Photo'}}/>
   <Stack.Screen name="Contacts" component={ThemedContacts} options={{title:'HOA contacts'}}/>
   <Stack.Screen name="AccountSecurity" component={ThemedResidentAccountSecurity} options={{title:'Account security'}}/>
   <Stack.Screen name="Privacy" component={ThemedPrivacy} options={{title:'Privacy information'}}/>
   <Stack.Screen name="About" component={ThemedAbout} options={{title:'About LifeLedger'}}/>
   <Stack.Screen name="Help" component={ThemedHelp} options={{title:'Help'}}/>
   <Stack.Screen name="Settings" component={ThemedFieldSettings} options={{title:'Field staff settings'}}/>
  </>:null}
 </Stack.Navigator>;
}
