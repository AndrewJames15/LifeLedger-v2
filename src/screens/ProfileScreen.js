import { translate } from '../language';
import { SPACE, TYPE } from '../theme';
import React from 'react';
import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useAuth } from '../auth';
import { C } from '../theme';
import { Screen, Group, GroupRow } from '../ui';
import { SignOutControl } from '../components/SignOutControl';

export function ProfileScreen({ navigation, mode = 'personal', onSettings, onSecurity }) {
  const user = useAuth(s=>s.user);
  React.useEffect(() => { console.info('[LifeLedger][Screen] Profile mounted'); }, []);
  const verified=!!user?.email_confirmed_at;
  return <Screen maxWidth={600} title={translate("My profile")} subtitle={translate("Account information")} onBack={navigation?.goBack}>
    <View style={{alignItems:'center',paddingVertical: SPACE.xl,marginBottom: SPACE.lg,backgroundColor:C.card,borderColor:C.line,borderWidth:1,borderRadius:16}}>
      <View style={{width:64,height:64,borderRadius:32,alignItems:'center',justifyContent:'center',backgroundColor:C.primaryDim,marginBottom: SPACE.sm}}>
        <Ionicons name="person-outline" size={30} color={C.primary}/>
      </View>
      <Text selectable style={{fontWeight:'800',color:C.ink,fontSize: TYPE.md}}>{user?.email || translate("Signed in")}</Text>
      <Text style={{color:verified?C.primary:C.muted,fontSize: TYPE.xs,marginTop: SPACE.xs}}>{verified?translate("Email verified"):translate("Email verification pending")}</Text>
    </View>
    <Group>
      <GroupRow icon="mail-outline" title="Email address" subtitle={user?.email||translate("Not available")} />
      <GroupRow icon="grid-outline" title={translate("Active portal")} subtitle={mode==='resident'?translate("Subdivision resident"):mode==='guard'?translate("Security personnel"):'Personal LifeLedger'} />
    </Group>
    <Group>
      <GroupRow icon="settings-outline" title={translate("Preferences")} subtitle={translate("Appearance and app settings")} onPress={onSettings||(()=>navigation?.navigate('Settings'))}/>
      <GroupRow icon="shield-checkmark-outline" title={translate("Account security")} subtitle={translate("Password and recovery options")} onPress={onSecurity||(()=>navigation?.navigate('AccountSecurity'))}/>
    </Group>
    <Text style={{fontSize: TYPE.xs,color:C.muted,lineHeight:18}}>Subdivision membership and staff permissions are verified by the HOA backend. Your profile does not change those permissions.</Text>
    <SignOutControl />
  </Screen>;
}
