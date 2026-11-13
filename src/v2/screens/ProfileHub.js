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
export function ProfileHub({navigation,mode='resident'}){
 const user=useAuth(s=>s.user);const {colors,typography,spacing}=useV2Theme();
 const switchPortal=usePortalMode(s=>s.switchPortal);
 const member=useMembership();
 const route=key=>navigation.navigate(key);
 return <Screen><Header title="Profile" subtitle="Account and preferences"/>
  <Card><View style={{flexDirection:'row',alignItems:'center',gap:spacing.md}}>
   <View style={{width:56,height:56,borderRadius:28,alignItems:'center',justifyContent:'center',backgroundColor:colors.surfaceAlt}}><Ionicons name="person" size={24} color={colors.brand}/></View>
   <View style={{flex:1}}><Text style={[typography.sectionTitle,{color:colors.text}]} numberOfLines={1}>{user?.user_metadata?.full_name||user?.email?.split('@')[0]||'LifeLedger user'}</Text>
     <Text numberOfLines={1} style={[typography.caption,{color:colors.textSecondary}]}>{user?.email||'No email available'}</Text>
    </View></View>
   <View style={{marginTop:spacing.md}}><Badge tone={user?.email_confirmed_at?'success':'pending'} label={user?.email_confirmed_at?'Email verified':'Email not confirmed'}/></View>
   <View style={{marginTop:spacing.md}}><MembershipLine role={mode}/></View>
  </Card>
  <SectionHeader title="Preferences"/>
  <Card><ThemeToggle/><ListItem title="Profile Photo" subtitle="Verified picture and privacy controls" icon="person-circle-outline" onPress={()=>route('ProfilePhoto')}/><ListItem title="Settings" subtitle="Manage your app preferences" icon="settings-outline" onPress={()=>route('Settings')}/>
    <ListItem title="Account security" subtitle="Change password and recovery" icon="shield-checkmark-outline" onPress={()=>route('AccountSecurity')}/>
    {mode==='resident'?<ListItem title="My Property" subtitle="View your linked property record" icon="home-outline" onPress={()=>route('MyProperty')}/>:null}
    {mode==='guard'&&member.activeRole==='guard'?<ListItem title="Property Lookup" subtitle="Look up a property by its short code" icon="search-outline" onPress={()=>route('PropertyLookup')}/>:null}
    {mode==='guard'&&member.activeRole==='guard'?<ListItem title="Vehicle Quick Check" subtitle="Check plate and sticker registration" icon="car-outline" onPress={()=>route('VehicleQuickCheck')}/>:null}
    {mode==='resident'?<ListItem title="HOA account status" icon="home-outline" onPress={()=>navigation.navigate('HOA')}/>:null}
    {mode==='guard'&&member.dualRole?<ListItem title={member.activeRole==='guard'?'Switch to Maintenance Staff':'Switch to Security Guard'} subtitle="Choose one active role; backend authorization remains separate" icon="swap-horizontal-outline" onPress={()=>member.chooseFieldRole(member.activeRole==='guard'?'maintenance':'guard')}/>:null}
    <ListItem title="HOA contact directory" icon="call-outline" onPress={()=>route('Contacts')}/>
    <ListItem title="Privacy information" icon="lock-closed-outline" onPress={()=>route('Privacy')}/>
    <ListItem title="Interactive tutorial" subtitle="Practice buttons and explore every module" icon="school-outline" onPress={()=>route('Tutorial')}/>
    <ListItem title="Help articles" icon="help-circle-outline" onPress={()=>route('Help')}/>
    <ListItem title="About LifeLedger" icon="information-circle-outline" onPress={()=>route('About')}/>
    <ListItem title="Choose a different portal" icon="swap-horizontal-outline" onPress={()=>switchPortal()}/>
   </Card>
  <SignOutControl/>
 </Screen>;
}
