/** Optional React Navigation bottom-tab renderer for Phase 6 migration. */
import React from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useV2Theme } from '../design/ThemeProvider';
const ICONS={Home:'home',HOA:'home',Contacts:'call',Shuttle:'bus',Finance:'wallet',Business:'briefcase',Profile:'person',Scan:'scan',Inside:'people',Passes:'ticket',Incidents:'shield'};
export function V2TabBar({state,descriptors,navigation}) {
  const {colors,typography,spacing,radii}=useV2Theme();
  const insets=useSafeAreaInsets();
  return <View style={{flexDirection:'row',backgroundColor:colors.surface,borderTopWidth:1,borderTopColor:colors.border,paddingBottom:Math.max(insets.bottom,8),paddingTop:spacing.xs}}>
    {state.routes.map((route,index)=>{
      const focused=state.index===index;
      const options=descriptors[route.key].options;
      const name=String(options.tabBarLabel||options.title||route.name);
      const press=()=>{const event=navigation.emit({type:'tabPress',target:route.key,canPreventDefault:true});if(!focused&&!event.defaultPrevented)navigation.navigate(route.name,route.params);};
      const center=route.name==='Shuttle';
      return <Pressable key={route.key} accessibilityRole="tab" accessibilityState={{selected:focused}} accessibilityLabel={name} onPress={press} style={{flex:1,minHeight:center?68:52,alignItems:'center',justifyContent:'center',gap:2,marginTop:center?-14:0}}>
        <View style={{width:center?58:32,height:center?58:32,borderRadius:center?radii.pill:16,alignItems:'center',justifyContent:'center',backgroundColor:center?(focused?colors.brand:colors.surfaceAlt):'transparent',borderWidth:center&&!focused?1:0,borderColor:colors.border}}>
          <Ionicons name={focused?ICONS[route.name]||'apps':`${ICONS[route.name]||'apps'}-outline`} size={center?30:22} color={center&&focused?colors.primaryButtonText:focused?colors.brand:colors.textSecondary}/>
        </View>
        <Text numberOfLines={1} style={[typography.caption,{color:focused?colors.brand:colors.textSecondary,fontWeight:focused?'700':'400'}]}>{name}</Text>
      </Pressable>;
    })}
  </View>;
}
