import React,{useEffect} from 'react';
import {ActivityIndicator,Text,View} from 'react-native';
import {NavigationContainer,DefaultTheme} from '@react-navigation/native';
import {SafeAreaProvider} from 'react-native-safe-area-context';
import {StatusBar} from 'expo-status-bar';
import {createNativeStackNavigator} from '@react-navigation/native-stack';
import {useAuth} from '../../auth';
import {usePortalMode} from '../../hoa/portalState';
import {useAppearance} from '../../appearance';
import {translate} from '../../language';
import {useAuthDeepLinks} from '../../deepLinks';
import {ForgotPasswordScreen,NewPasswordScreen} from '../../screens/AuthScreens';
import {PortalSelectionScreen,HOALoginScreen,HOASignupScreen} from '../../hoa/HOAAuthScreens';
import {useV2Theme} from '../design/ThemeProvider';
import {MembershipProvider} from '../services/MembershipProvider';
import {SignedInNavigation} from '../navigation/RoleNavigation';
import {authTrace} from '../debug/authTapTrace';
import {withAppearanceRefresh} from '../design/withAppearanceRefresh';
const AuthStack=createNativeStackNavigator();
// Stable screen identities: a theme change re-renders instead of remounting the form.
const ThemedPortalSelection = withAppearanceRefresh(PortalSelectionScreen);
const ThemedHOALogin = withAppearanceRefresh(HOALoginScreen);
const ThemedHOASignup = withAppearanceRefresh(HOASignupScreen);
const ThemedForgotPassword = withAppearanceRefresh(ForgotPasswordScreen);
const ThemedNewPassword = withAppearanceRefresh(NewPasswordScreen);
function Spinner({label=translate('Opening LifeLedger…')}){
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
 return <AuthStack.Navigator initialRouteName="HOALogin" screenOptions={{headerShown:false}}>
  <AuthStack.Screen name="HOALogin" component={ThemedHOALogin}/>
  <AuthStack.Screen name="HOASignup" component={ThemedHOASignup}/>
  <AuthStack.Screen name="ForgotPassword" component={ThemedForgotPassword}/>
 </AuthStack.Navigator>;
}
function AppRouter(){
 const auth=useAuth(); const portal=usePortalMode(); const appearance=useAppearance();
 const {colors}=useV2Theme();
 useAuthDeepLinks(()=>useAuth.getState().setRecovering(true));
 useEffect(()=>{const unsubscribe=useAuth.getState().init();return unsubscribe;},[]);
 useEffect(()=>{usePortalMode.getState().hydrate();},[]);
 useEffect(()=>{useAppearance.getState().hydrate();},[]);
 useEffect(()=>{authTrace('Root navigator','state changed', `portal=${portal.mode||'none'}; session=${auth.session?'yes':'no'}; loading=${auth.initializing?'yes':'no'}`);},[portal.mode,auth.session,auth.initializing]);
 if(auth.initializing||!portal.ready||!appearance.ready)return <Spinner/>;
 if(auth.recovering)return <ThemedNewPassword/>;
 if(!portal.mode)return <PortalChoiceRoot/>;
 if(!auth.session)return <AuthNavigation key={`login:${portal.mode}`} mode={portal.mode}/>;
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
