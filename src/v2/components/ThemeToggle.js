import { translate } from '../../language';
import React from 'react';
import {Pressable,Text,View} from 'react-native';
import {Ionicons} from '@expo/vector-icons';
import {useV2Theme} from '../design/ThemeProvider';
export function ThemeToggle(){
 const {mode,toggle,colors,spacing,radii,typography}=useV2Theme();
 return <Pressable accessibilityRole="switch" accessibilityState={{checked:mode==='dark'}} accessibilityLabel={translate("Dark appearance")}
   onPress={toggle} style={{minHeight:48,flexDirection:'row',alignItems:'center',justifyContent:'space-between',gap:spacing.md}}>
   <View style={{flex:1}}><Text style={[typography.body,{color:colors.text,fontWeight:'600'}]}>{translate("Appearance")}</Text>
    <Text style={[typography.caption,{color:colors.textSecondary}]}>{mode==='dark'?translate("Dark"):translate("Light")} · tap to change</Text></View>
   <View style={{width:56,height:36,borderRadius:radii.pill,backgroundColor:colors.themeToggle.background,borderColor:colors.themeToggle.border,borderWidth:1,padding:4,justifyContent:'center'}}>
    <View style={{width:26,height:26,backgroundColor:colors.themeToggle.thumb,borderRadius:13,alignItems:'center',justifyContent:'center',alignSelf:mode==='dark'?'flex-end':'flex-start'}}>
     <Ionicons name={mode==='dark'?'moon':'sunny'} size={14} color={colors.forest}/>
    </View>
   </View>
 </Pressable>;
}
