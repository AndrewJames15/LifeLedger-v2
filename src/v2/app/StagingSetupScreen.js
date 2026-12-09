import { translate } from '../../language';
import React from 'react';
import { adminColors, adminTypography, adminSpacing } from '../../design/adminDesignTokens';
import { View, Text, StyleSheet, Pressable } from 'react-native';
const c=adminColors.light;
const s = StyleSheet.create({
  root:{flex:1, backgroundColor:c.background,justifyContent:'center',padding:adminSpacing.xl},
  title:{...adminTypography.pageTitle,color:c.text,marginBottom:adminSpacing.md},
  text:{...adminTypography.body,color:c.textSecondary,marginBottom:adminSpacing.md},
  code:{...adminTypography.caption,color:c.text},
});
export function StagingSetupScreen({wrongUrl,production=false,databaseState,retry}) {
  const environment=production?'production':'staging';
  const description=databaseState==='checking'?'Checking the production database…'
    :databaseState==='blocked'?'The required production database release could not be verified.'
    :wrongUrl?'This build requires the LifeLedger '+environment+' Supabase project.'
    :'The public '+environment+' Supabase configuration is missing.';
  return <View style={s.root}><View>
    <Text style={s.title}>{translate("Configure LifeLedger v2")}</Text>
    <Text style={s.text}>{description}</Text>
    {!databaseState?<Text style={s.text}>Set the matching Supabase URL and publishable key in the build environment.</Text>:null}
    {databaseState==='blocked'?<Pressable accessibilityRole="button" onPress={retry}>
      <Text style={s.code}>{translate("Check database again")}</Text>
    </Pressable>:null}
  </View></View>;
}
