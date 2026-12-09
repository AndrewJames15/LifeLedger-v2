/** Shared bottom tabs for the Resident, Guard and Personal portals. */
import React from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useV2Theme } from '../design/ThemeProvider';
import { translate, useLanguage } from '../../language';
const ICONS={Home:'home',HOA:'business',Contacts:'call',Shuttle:'bus',Finance:'wallet',Business:'briefcase',Profile:'person',Scan:'scan',Inside:'people',Passes:'ticket',Incidents:'shield'};
export function V2TabBar({state,descriptors,navigation}) {
  useLanguage(preference => preference.choice);
  const {colors,typography,spacing,radii,sizing}=useV2Theme();
  const insets=useSafeAreaInsets();
  const {width,fontScale}=useWindowDimensions();
  const available=width-insets.left-insets.right;
  const wraps=available<560&&fontScale>=sizing.largeFontScale&&state.routes.length>3;
  const columns=wraps?Math.ceil(state.routes.length/2):state.routes.length;
  return <View accessibilityRole="tablist" accessibilityLabel={translate("Main navigation")} style={{
    flexDirection:'row',flexWrap:'wrap',justifyContent:'center',backgroundColor:colors.surface,
    borderTopWidth:sizing.borderWidth,borderTopColor:colors.border,
    paddingBottom:Math.max(insets.bottom,spacing.sm),paddingTop:spacing.xs,paddingLeft:insets.left,paddingRight:insets.right,
  }}>
    {state.routes.map((route,index)=>{
      const focused=state.index===index;
      const options=descriptors[route.key].options;
      const name=translate(String(options.tabBarLabel||options.title||route.name));
      const press=()=>{const event=navigation.emit({type:'tabPress',target:route.key,canPreventDefault:true});if(!focused&&!event.defaultPrevented)navigation.navigate(route.name,route.params);};
      const featured=route.name==='Shuttle';
      const icon=ICONS[route.name]||'apps';
      return <Pressable key={route.key} accessibilityRole="tab" accessibilityState={{selected:focused}} accessibilityLabel={name} onPress={press}
        style={({pressed})=>({
          width:`${100/columns}%`,minWidth:sizing.mobileTouchTarget,minHeight:sizing.headerHeight,
          alignItems:'center',justifyContent:'flex-start',gap:spacing.xs,
          paddingHorizontal:spacing.xs,paddingVertical:spacing.xs,borderRadius:radii.sm,
          backgroundColor:pressed?colors.hover:'transparent',
        })}>
        <View importantForAccessibility="no-hide-descendants" style={{
          width:40,height:32,borderRadius:featured?radii.pill:radii.sm,alignItems:'center',justifyContent:'center',
          backgroundColor:featured?colors.primaryButton:focused?colors.surfaceAlt:'transparent',
        }}>
          <Ionicons name={focused||featured?icon:`${icon}-outline`} size={sizing.iconInline} color={featured?colors.primaryButtonText:focused?colors.brand:colors.textSecondary}/>
        </View>
        <Text style={[typography.caption,{color:focused?colors.brand:colors.textSecondary,fontWeight:focused?'700':'400',textAlign:'center'}]}>{name}</Text>
      </Pressable>;
    })}
  </View>;
}
