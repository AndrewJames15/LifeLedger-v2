import React from 'react';
import {Text,View} from 'react-native';
import {NavigationContainer,DefaultTheme} from '@react-navigation/native';
import {createBottomTabNavigator} from '@react-navigation/bottom-tabs';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {useV2Theme} from '../design/ThemeProvider';
import {withAppearanceRefresh} from '../design/withAppearanceRefresh';
import {V2TabBar} from './V2TabBar';
import {useMembership} from '../services/MembershipProvider';
import {Screen,Header,Button,OnlineOnlyNotice,Skeleton,ErrorState} from '../components';
import {PersonalHome} from '../screens/PersonalHome';
import {ResidentHome} from '../screens/ResidentHome';
import {HOAModules,HOA_SECTIONS} from '../screens/HOAModules';
import {ProfileHub} from '../screens/ProfileHub';
import {PrivacyScreen,AboutScreen} from '../screens/PrivacyAbout';
import {HOAResidentScreen,HOAGuardScreen} from '../../hoa/HOAScreens';
import {MoneyScreen,BillsScreen,SavingsScreen} from '../../screens/PersonalScreens';
import {BudgetScreen,SubscriptionsScreen,DebtsScreen,HouseholdScreen,ChecklistsScreen,ApartmentScreen,PlannerScreen,AssistantScreen,AffordScreen,LifeCostScreen,SettingsScreen} from '../../screens/MoreScreens';
import {ContactsScreen} from '../screens/ContactsScreen';
import {ResidentShuttleScreen} from '../screens/ShuttleScreen';
import {InsightsScreen} from '../../screens/InsightsScreen';
import {HelpScreen} from '../../screens/HelpScreen';
import {AccountSecurityScreen} from '../../screens/AccountSecurityScreen';
import {ProfileScreen} from '../../screens/ProfileScreen';
import {SignOutControl} from '../../components/SignOutControl';
const Tab=createBottomTabNavigator();
const Stack=createNativeStackNavigator();
const DETAIL=[
 ['Money',MoneyScreen,'Accounts & transactions'],['Bills',BillsScreen,'Bills & payments'],
 ['Savings',SavingsScreen,'Goals & savings'],['Grocery',GroceryScreen,'Grocery lists'],
 ['Budget',BudgetScreen,'Budgets'],['Subscriptions',SubscriptionsScreen,'Subscriptions'],
 ['Debts',DebtsScreen,'Debts & loans'],['Household',HouseholdScreen,'Household'],
 ['Checklists',ChecklistsScreen,'Checklists'],['Apartment',ApartmentScreen,'Apartment'],
 ['Planner',PlannerScreen,'Planner'],['Assistant',AssistantScreen,'Life assistant'],
 ['Afford',AffordScreen,'Can I afford this?'],['LifeCost',LifeCostScreen,'Life cost'],
 ['Insights',InsightsScreen,'Insights'],['Settings',SettingsScreen,'Settings'],
 ['AccountSecurity',AccountSecurityScreen,'Account security'],['Help',HelpScreen,'Help & tutorials'],
 ['Privacy',PrivacyScreen,'Privacy'],['About',AboutScreen,'About LifeLedger'],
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
const ThemedGuardScan = withAppearanceRefresh(GuardScan);
const ThemedGuardInside = withAppearanceRefresh(GuardInside);
const ThemedGuardPasses = withAppearanceRefresh(GuardPasses);
const ThemedGuardIncidents = withAppearanceRefresh(GuardIncidents);
const ThemedGuardProfile = withAppearanceRefresh(GuardProfile);
const ThemedResidentProfile = withAppearanceRefresh(ResidentProfile);
const ThemedPersonalProfile = withAppearanceRefresh(PersonalProfile);
const ThemedAccountSecurity = withAppearanceRefresh(AccountSecurityScreen);
const ThemedPrivacy = withAppearanceRefresh(PrivacyScreen);
const ThemedAbout = withAppearanceRefresh(AboutScreen);
const ThemedHelp = withAppearanceRefresh(HelpScreen);
const ThemedSettings = withAppearanceRefresh(SettingsScreen);
function GuardWorkTab({section}) {return <HOAGuardScreen section={section}/>;}
function GuardScan(){return <GuardWorkTab section="scan"/>;}
function GuardInside(){return <GuardWorkTab section="inside"/>;}
function GuardPasses(){return <GuardWorkTab section="passes"/>;}
function GuardIncidents(){return <GuardWorkTab section="incidents"/>;}
function GuardProfile({navigation}){return <ProfileHub navigation={navigation} mode="guard"/>;}
function ResidentProfile({navigation}){return <ProfileHub navigation={navigation} mode="resident"/>;}
function PersonalProfile({navigation}){return <ProfileHub navigation={navigation} mode="personal"/>;}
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
 if(online!==true)return <Screen><Header title="Guard account"/><OnlineOnlyNotice onRetry={refresh}/><SignOutControl/></Screen>;
 if(loading)return <Screen><Header title="Guard account"/><Skeleton label="Checking staff invitation…"/></Screen>;
 if(!allowed)return <View style={{flex:1}}>
   <View style={{flex:1}}><HOAGuardScreen section="all"/></View>
   <View style={{paddingHorizontal:16,paddingBottom:12,backgroundColor:colors.background}}><SignOutControl/></View>
  </View>;
 return null;
}
function VerifiedGuardTabs(){
 const {allowed}=useMembership();
 const {colors}=useV2Theme();
 if(!allowed)return <GuardAccessCheck/>;
 return <Tab.Navigator initialRouteName="Scan" tabBar={props=><V2TabBar {...props}/>} screenOptions={{headerShown:false,lazy:true,tabBarHideOnKeyboard:true,animation:'fade',sceneStyle:{backgroundColor:colors.background}}}>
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
 return <Tab.Navigator key={mode} initialRouteName="Home" tabBar={props=><V2TabBar {...props}/>} screenOptions={{headerShown:false,lazy:true,tabBarHideOnKeyboard:true,animation:'fade',sceneStyle:{backgroundColor:colors.background}}}>
  <Tab.Screen name="Home" component={mode==='resident'?ThemedResidentHome:ThemedPersonalHome}/>
  {mode==='resident'?<>
   <Tab.Screen name="Contacts" component={ThemedContacts}/>
   <Tab.Screen name="Shuttle" component={ThemedShuttle}/>
   <Tab.Screen name="HOA" component={ThemedHOAModules}/>
  </>:null}
  <Tab.Screen name="Profile" component={mode==='resident'?ThemedResidentProfile:ThemedPersonalProfile}/>
 </Tab.Navigator>;
}
function TabsForRole({mode}) {return <RoleTabs mode={mode}/>;}
export function SignedInNavigation({mode}){
 const {colors}=useV2Theme();
 return <Stack.Navigator key={mode} screenOptions={{headerTintColor:colors.brand,headerStyle:{backgroundColor:colors.background},headerTitleStyle:{color:colors.text,fontSize:18,fontWeight:'700'},headerShadowVisible:false}}>
   <Stack.Screen name="Tabs" options={{headerShown:false}}>{()=> <TabsForRole mode={mode}/>}</Stack.Screen>
   {! (mode==='guard') ?THEMED_DETAIL.map(([name,Comp,title])=><Stack.Screen key={name} name={name} options={{title}} component={Comp}/>):null}
   {mode==='resident'?<Stack.Screen name="HOAService" component={ThemedResidentServices} options={{title:'HOA Service'}}/>:null}
   {mode==='guard'?<>
     <Stack.Screen name="AccountSecurity" component={ThemedAccountSecurity} options={{title:'Account security'}}/>
     <Stack.Screen name="Privacy" component={ThemedPrivacy} options={{title:'Privacy information'}}/>
     <Stack.Screen name="About" component={ThemedAbout} options={{title:'About LifeLedger'}}/>
     <Stack.Screen name="Help" component={ThemedHelp} options={{title:'Help'}}/>
     <Stack.Screen name="Settings" component={ThemedSettings} options={{title:'Settings'}}/>
    </>:null}
  </Stack.Navigator>;
}
