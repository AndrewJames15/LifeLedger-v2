import React from 'react';
import {Text,View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {useAuth} from '../../auth';
import {useV2Theme} from '../design/ThemeProvider';
import {usePortalMode} from '../../hoa/portalState';
import {SignOutControl} from '../../components/SignOutControl';
import {useMembership} from '../services/MembershipProvider';
import {ThemeToggle} from '../components/ThemeToggle';
import {Screen,Header,Card,SectionHeader,ListItem,Badge} from '../components';
function MembershipLine({role}){
 const {colors,typography}=useV2Theme();
 const {membership,allowed,online}=useMembership();
 return <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}>
  <Text style={[typography.body,{color:colors.text}]}>HOA membership</Text>
  <Badge label={online===false?'Offline':membership?.status||'Not applied'} tone={allowed?'success':membership?.status==='pending'?'pending':'neutral'}/>
 </View>;
}
export function ProfileHub({navigation,mode='personal'}){
 const user=useAuth(s=>s.user);const {colors,typography,spacing}=useV2Theme();
 const switchPortal=usePortalMode(s=>s.switchPortal);
 const route=key=>navigation.navigate(key);
 return <Screen><Header title="Profile" subtitle="Account and preferences"/>
  <Card><View style={{flexDirection:'row',alignItems:'center',gap:spacing.md}}>
   <View style={{width:56,height:56,borderRadius:28,alignItems:'center',justifyContent:'center',backgroundColor:colors.surfaceAlt}}><Ionicons name="person" size={24} color={colors.brand}/></View>
   <View style={{flex:1}}><Text style={[typography.sectionTitle,{color:colors.text}]} numberOfLines={1}>{user?.user_metadata?.full_name||user?.email?.split('@')[0]||'LifeLedger user'}</Text>
     <Text numberOfLines={1} style={[typography.caption,{color:colors.textSecondary}]}>{user?.email||'No email available'}</Text>
    </View></View>
   <View style={{marginTop:spacing.md}}><Badge tone={user?.email_confirmed_at?'success':'pending'} label={user?.email_confirmed_at?'Email verified':'Email not confirmed'}/></View>
   {mode!=='personal'?<View style={{marginTop:spacing.md}}><MembershipLine role={mode}/></View>:null}
  </Card>
  <SectionHeader title="Preferences"/>
  <Card><ThemeToggle/><ListItem title="Settings" subtitle="Manage your app preferences" icon="settings-outline" onPress={()=>route('Settings')}/>
    <ListItem title="Account security" subtitle="Change password and recovery" icon="shield-checkmark-outline" onPress={()=>route('AccountSecurity')}/>
    {mode==='resident'?<ListItem title="HOA account status" icon="home-outline" onPress={()=>navigation.navigate('HOA')}/>:null}
    <ListItem title="Privacy information" icon="lock-closed-outline" onPress={()=>route('Privacy')}/>
    <ListItem title="Help & tutorials" icon="help-circle-outline" onPress={()=>route('Help')}/>
    <ListItem title="About LifeLedger" icon="information-circle-outline" onPress={()=>route('About')}/>
    <ListItem title="Choose a different portal" icon="swap-horizontal-outline" onPress={()=>switchPortal()}/>
   </Card>
  <SignOutControl/>
 </Screen>;
}
