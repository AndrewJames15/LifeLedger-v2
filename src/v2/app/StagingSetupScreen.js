import React from 'react';
import { adminColors, adminTypography, adminSpacing } from '../../design/adminDesignTokens';
import { View, Text, StyleSheet } from 'react-native';
const c=adminColors.light;
const s = StyleSheet.create({
  root:{flex:1, backgroundColor:c.background,justifyContent:'center',padding:adminSpacing.xl},
  title:{...adminTypography.pageTitle,color:c.text,marginBottom:adminSpacing.md},
  text:{...adminTypography.body,color:c.textSecondary,marginBottom:adminSpacing.md},
  code:{...adminTypography.caption,color:c.text},
});
export function StagingSetupScreen({wrongUrl}) {
  return <View style={s.root}><View>
    <Text style={s.title}>Configure LifeLedger v2</Text>
    <Text style={s.text}>{wrongUrl ? 'This development build only accepts the verified staging Supabase project.' : 'The public Supabase configuration is missing.'}</Text>
    <Text style={s.text}>Create a local .env file using .env.example. Set only the staging project URL and its public anon/publishable key, then restart Metro.</Text>
    <Text selectable style={s.code}>EXPO_PUBLIC_SUPABASE_URL=https://gwblgxlzlchwvdqpnqao.supabase.co</Text>
  </View></View>;
}
