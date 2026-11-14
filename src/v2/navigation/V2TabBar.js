/** Optional React Navigation bottom-tab renderer for Phase 6 migration. */
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useV2Theme } from '../design/ThemeProvider';
const ICONS={Home:'home',HOA:'business',Finance:'wallet',Business:'briefcase',Profile:'person',Scan:'scan',Inside:'people',Passes:'ticket',Incidents:'shield'};
export function V2TabBar({state,descriptors,navigation}) {
  const {colors,spacing}=useV2Theme();
  const insets=useSafeAreaInsets();
  return <View style={{flexDirection:'row',backgroundColor:colors.surface,borderTopWidth:1,borderTopColor:colors.border,paddingBottom:Math.max(insets.bottom,8),paddingTop:spacing.xs}}>
    {state.routes.map((route,index)=>{
      const focused=state.index===index;
      const options=descriptors[route.key].options;
      const name=String(options.tabBarLabel||options.title||route.name);
      const press=()=>{const event=navigation.emit({type:'tabPress',target:route.key,canPreventDefault:true});if(!focused&&!event.defaultPrevented)navigation.navigate(route.name,route.params);};
      return <Pressable key={route.key} accessibilityRole="tab" accessibilityState={{selected:focused}} accessibilityLabel={name} onPress={press} style={{flex:1,minHeight:56,minWidth:0,alignItems:'center',justifyContent:'center',paddingHorizontal:2,gap:3}}>
        <Ionicons name={focused?ICONS[route.name]||'apps':`${ICONS[route.name]||'apps'}-outline`} size={22} color={focused?colors.brand:colors.textSecondary}/>
        <Text allowFontScaling numberOfLines={2} style={{fontSize:14,lineHeight:18,textAlign:'center',color:focused?colors.brand:colors.textSecondary,fontWeight:focused?'700':'500'}}>{name}</Text>
      </Pressable>;
    })}
  </View>;
}
