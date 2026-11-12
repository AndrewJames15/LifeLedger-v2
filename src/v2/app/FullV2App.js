import React,{useEffect,useState} from 'react';
import {ActivityIndicator,Text,View} from 'react-native';
import {NavigationContainer,DefaultTheme} from '@react-navigation/native';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {StatusBar} from 'expo-status-bar';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {useAuth} from '../../auth';
import {usePortalMode} from '../../hoa/portalState';
import {useAppearance} from '../../appearance';
import {useStore,watchExtras,stopWatchingExtras} from '../../store';
import {startSyncListeners} from '../../db/sync';
import {rescheduleAllReminders,watchForReminders,stopWatchingReminders} from '../../notifications';
import {useAuthDeepLinks} from '../../deepLinks';
import {LoginScreen,SignupScreen,ForgotPasswordScreen,NewPasswordScreen} from '../../screens/AuthScreens';
import {PortalSelectionScreen,HOALoginScreen,HOASignupScreen} from '../../hoa/HOAAuthScreens';
import {useV2Theme} from '../design/ThemeProvider';
import {Screen,Header,Button,Card} from '../components';
import {MembershipProvider} from '../services/MembershipProvider';
import {verifyFinanceDeviceOwner} from '../services/DeviceFinanceOwner';
import {SignedInNavigation} from '../navigation/RoleNavigation';
import {SignOutControl} from '../../components/SignOutControl';
import {authTrace} from '../debug/authTapTrace';
import {withAppearanceRefresh} from '../design/withAppearanceRefresh';
const AuthStack=createNativeStackNavigator();
// Stable screen identities: a theme change re-renders instead of remounting the form.
const ThemedPortalSelection = withAppearanceRefresh(PortalSelectionScreen);
const ThemedPersonalLogin = withAppearanceRefresh(LoginScreen);
const ThemedPersonalSignup = withAppearanceRefresh(SignupScreen);
const ThemedHOALogin = withAppearanceRefresh(HOALoginScreen);
const ThemedHOASignup = withAppearanceRefresh(HOASignupScreen);
const ThemedForgotPassword = withAppearanceRefresh(ForgotPasswordScreen);
const ThemedNewPassword = withAppearanceRefresh(NewPasswordScreen);
function Spinner({label='Opening LifeLedger…'}){
 const {colors,typography,spacing}=useV2Theme();
 return <View style={{flex:1,alignItems:'center',justifyContent:'center',backgroundColor:colors.background,gap:spacing.md}}>
  <ActivityIndicator size="large" color={colors.brand}/><Text style={[typography.body,{color:colors.textSecondary}]}>{label}</Text>
 </View>;
}
/** The chooser lives OUTSIDE the auth stack so a stale native-stack route cannot keep a login screen visible. */
function PortalChoiceRoot(){
 useEffect(()=>{
  authTrace('Root navigator','portal chooser mounted');
  return ()=>authTrace('Root navigator','portal chooser unmounted');
 },[]);
 return <ThemedPortalSelection/>;
}
/** A fresh login stack is mounted each time the user selects a different portal. */
function AuthNavigation({mode}){
 useEffect(()=>{
  authTrace('Root navigator','auth stack mounted',mode);
  return ()=>authTrace('Root navigator','auth stack unmounted',mode);
 },[mode]);
 return <AuthStack.Navigator initialRouteName={mode==='personal'?'Login':'HOALogin'} screenOptions={{headerShown:false}}>
  <AuthStack.Screen name="Login" component={ThemedPersonalLogin}/>
  <AuthStack.Screen name="Signup" component={ThemedPersonalSignup}/>
  <AuthStack.Screen name="HOALogin" component={ThemedHOALogin}/>
  <AuthStack.Screen name="HOASignup" component={ThemedHOASignup}/>
  <AuthStack.Screen name="ForgotPassword" component={ThemedForgotPassword}/>
 </AuthStack.Navigator>;
}
function FinanceOwnerBlock(){
 const {colors,typography,spacing}=useV2Theme();
 return <Screen><Header title="Protected local finance data"/><Card>
 <Text style={[typography.sectionTitle,{color:colors.text}]}>Another account owns this device's offline finance records.</Text>
 <Text style={[typography.body,{color:colors.textSecondary,marginVertical:spacing.md}]}>For your privacy, LifeLedger will not open those records under a different account. Sign in with the original account. This app will not delete unsynced data automatically.</Text>
 <SignOutControl/></Card></Screen>;
}
function AppRouter(){
 const auth=useAuth(); const portal=usePortalMode(); const appearance=useAppearance();
 const {colors,mode:themeMode}=useV2Theme();
 const [financeAccess,setFinanceAccess]=useState({userId:null,status:'checking'});
 const {hydrated,loadLocal,refreshCore}=useStore();
 const financeMode=portal.mode==='personal'||portal.mode==='resident';
 useAuthDeepLinks(()=>useAuth.getState().setRecovering(true));
 useEffect(()=>{const unsubscribe=useAuth.getState().init();return unsubscribe;},[]);
 useEffect(()=>{usePortalMode.getState().hydrate();},[]);
 useEffect(()=>{useAppearance.getState().hydrate();},[]);
 useEffect(()=>{authTrace('Root navigator','state changed', `portal=${portal.mode||'none'}; session=${auth.session?'yes':'no'}; loading=${auth.initializing?'yes':'no'}`);},[portal.mode,auth.session,auth.initializing]);
 // Preserve sync, extras, and notification lifecycles, using the existing implementations.
 useEffect(()=>{
  const userId=auth.session?.user?.id;
  if(!userId||!financeMode){setFinanceAccess({userId:null,status:'checking'});return;}
  let alive=true;let stopSync=()=>{};
  setFinanceAccess({userId,status:'checking'});
  (async()=>{
   try{
    const allowed=await verifyFinanceDeviceOwner(userId);
    if(!alive)return;
    if(!allowed){setFinanceAccess({userId,status:'blocked'});return;}
    await loadLocal(userId);
    if(!alive)return;
    watchExtras(userId);
    stopSync=startSyncListeners(refreshCore);
    setFinanceAccess({userId,status:'ready'});
   }catch(e){if(alive)setFinanceAccess({userId,status:'error',error:e?.message||'Local finance data could not be loaded.'});}
  })();
  return ()=>{alive=false;stopSync();stopWatchingExtras();};
 },[auth.session?.user?.id,financeMode,loadLocal,refreshCore]);
 useEffect(()=>{
  if(financeAccess.status!=='ready'||!financeMode||!hydrated)return;
  rescheduleAllReminders().catch(()=>{});
  watchForReminders();return stopWatchingReminders;
 },[financeAccess.status,financeMode,hydrated]);
 if(auth.initializing||!portal.ready||!appearance.ready)return <Spinner/>;
 if(auth.recovering)return <ThemedNewPassword/>;
 // A portal change is a ROOT transition, not a request to change a stack's initialRouteName.
 // Render the chooser without any auth-stack navigator whenever no portal is selected.
 // The explicit key resets login/signup/reset navigation when the role changes.
 if(!portal.mode)return <PortalChoiceRoot/>;
 if(!auth.session)return <AuthNavigation key={`login:${portal.mode}`} mode={portal.mode}/>;
 if(financeMode){
  if(financeAccess.userId!==auth.session.user.id||financeAccess.status==='checking')return <Spinner label="Loading your offline workspace…"/>;
  if(financeAccess.status==='blocked')return <FinanceOwnerBlock/>;
  if(financeAccess.status==='error')return <FinanceOwnerBlock/>;
 }
 const shell=<SignedInNavigation mode={portal.mode}/>;
 return portal.mode==='resident'||portal.mode==='guard'
   ?<MembershipProvider key={`${portal.mode}:${auth.session.user.id}`} user={auth.session.user} role={portal.mode}>{shell}</MembershipProvider>
   :shell;
}
export default function FullV2App(){
 // The theme provider owns the resolved mode and synchronizes legacy color tokens.
 const {colors,mode:resolved}=useV2Theme();
 return <SafeAreaProvider>
   <NavigationContainer theme={{...DefaultTheme,dark:resolved==='dark',colors:{...DefaultTheme.colors,background:colors.background,card:colors.surface,text:colors.text,primary:colors.brand,border:colors.border,notification:colors.danger}}}>
    <StatusBar style={resolved==='dark'?'light':'dark'}/><AppRouter/>
   </NavigationContainer>
 </SafeAreaProvider>;
}
