import React from 'react';
import {Text} from 'react-native';
import {useV2Theme} from '../design/ThemeProvider';
import {Screen,Header,Card,ListItem} from '../components';
import {ThemeToggle} from '../components/ThemeToggle';

/** Guard/Maintenance accounts do not expose resident personal-finance settings. */
export function FieldSettingsScreen({navigation}){
 const {colors,typography,spacing}=useV2Theme();
 return <Screen>
  <Header title="Field staff settings" subtitle="Security and appearance"/>
  <Card>
   <ThemeToggle/>
   <ListItem title="Account security" icon="shield-checkmark-outline" onPress={()=>navigation.navigate('AccountSecurity')}/>
   <ListItem title="Help & tutorials" icon="school-outline" onPress={()=>navigation.navigate('Tutorial')}/>
   <ListItem title="Privacy information" icon="lock-closed-outline" onPress={()=>navigation.navigate('Privacy')}/>
   <ListItem title="About LifeLedger" icon="information-circle-outline" onPress={()=>navigation.navigate('About')}/>
  </Card>
  <Text style={[typography.caption,{color:colors.textSecondary,marginTop:spacing.md}]}>Security and maintenance operations require an online, authorized HOA account. Personal finance records and tools are not available to field personnel.</Text>
 </Screen>;
}
