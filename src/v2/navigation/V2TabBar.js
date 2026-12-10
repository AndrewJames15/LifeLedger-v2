/** Shared bottom tabs for the Resident, Guard and Personal portals. */
import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { adminColors } from '../../design/adminDesignTokens';
import { useV2Theme } from '../design/ThemeProvider';
import { useReducedMotion } from '../hooks/useReducedMotion';
import { translate, useLanguage } from '../../language';
const ICONS={Home:'home',HOA:'business',Contacts:'call',Shuttle:'bus',Finance:'wallet',Business:'briefcase',Profile:'person'};
const GUARD_ICONS={Inside:'account-group',Passes:'ticket',Incidents:'shield-alert',Profile:'account'};

function GuardTab({name, label, selected, onPress, primary, size, reduceMotion}) {
  const { colors, sizing, spacing, typography, radii } = useV2Theme();
  const [focused, setFocused] = useState(false);
  const pulse = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    pulse.setValue(0);
    if (!primary || reduceMotion || selected) return;
    const animation = Animated.loop(Animated.sequence([
      Animated.timing(pulse, { toValue: 1, duration: 1350, useNativeDriver: true, isInteraction: false }),
      Animated.timing(pulse, { toValue: 0, duration: 1350, useNativeDriver: true, isInteraction: false }),
    ]));
    animation.start();
    return () => animation.stop();
  }, [primary, reduceMotion, selected, pulse]);

  const icon = GUARD_ICONS[name];
  return <Pressable accessibilityRole="tab" accessibilityState={{ selected }} accessibilityLabel={label}
    onPress={onPress} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
    style={({ pressed }) => primary ? [guardStyles.centerTab, { width: size + 8, minHeight: size + 8 }] : [
      guardStyles.sideTab, {
        minWidth: sizing.mobileTouchTarget, minHeight: sizing.headerHeight, paddingVertical: spacing.xs,
        marginTop: spacing.lg, gap: spacing.xs, borderRadius: radii.md, borderWidth: sizing.focusWidth,
        borderColor: focused ? colors.focus : 'transparent',
        backgroundColor: pressed ? colors.hover : 'transparent',
      },
    ]}>
    {({ pressed }) => primary ? <>
      <Animated.View pointerEvents="none" style={[guardStyles.halo, {
        width: size + 6, height: size + 6, borderRadius: radii.pill, backgroundColor: colors.accent,
        opacity: pulse.interpolate({ inputRange: [0, 1], outputRange: [0.18, 0.30] }),
        transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.08] }) }],
      }]}/>
      <View style={[guardStyles.scanButton, {
        width: size, height: size, borderRadius: radii.pill, backgroundColor: colors.primaryButton,
        borderWidth: sizing.focusWidth, borderColor: focused || selected ? colors.focus : colors.surface,
        shadowColor: colors.shadowColor, opacity: pressed ? 0.8 : 1,
      }]}>
        <MaterialCommunityIcons name="qrcode-scan" size={29} color={colors.primaryButtonText}
          importantForAccessibility="no"/>
      </View>
    </> : <>
      <MaterialCommunityIcons name={selected ? icon : icon + '-outline'} size={sizing.iconStandalone}
        color={selected ? colors.brand : colors.textSecondary} importantForAccessibility="no"/>
      <Text style={[typography.caption, guardStyles.label, {
        color: selected ? colors.brand : colors.textSecondary, fontWeight: selected ? '700' : '400',
      }]}>{label}</Text>
    </>}
  </Pressable>;
}

export function V2TabBar({state,descriptors,navigation,primaryRoute}) {
  useLanguage(preference => preference.choice);
  const reduceMotion=useReducedMotion();
  const {colors,typography,spacing,radii,sizing}=useV2Theme();
  const insets=useSafeAreaInsets();
  const {width,fontScale}=useWindowDimensions();
  const available=width-insets.left-insets.right;
  const wraps=state.routes.length>3&&available<560&&fontScale>=sizing.largeFontScale;
  const columns=wraps?Math.ceil(state.routes.length/2):state.routes.length;
  const normalBar={
    flexDirection:'row',flexWrap:'wrap',justifyContent:'center',backgroundColor:colors.surface,
    borderTopWidth:sizing.borderWidth,borderTopColor:colors.border,
    paddingBottom:Math.max(insets.bottom,spacing.sm),paddingTop:spacing.xs,paddingLeft:insets.left,paddingRight:insets.right,
  };
  return <View accessibilityRole="tablist" accessibilityLabel={translate("Main navigation")} style={primaryRoute ? [
    guardStyles.bar, {
      backgroundColor: state.routes[state.index]?.name === primaryRoute ? adminColors.dark.background : colors.background,
      paddingBottom: Math.max(insets.bottom, spacing.sm), paddingLeft: insets.left, paddingRight: insets.right,
    },
  ] : normalBar}>
    {primaryRoute ? <View pointerEvents="none" style={[StyleSheet.absoluteFill, {
      top: spacing.lg, backgroundColor: colors.surface, borderTopWidth: sizing.borderWidth, borderColor: colors.border,
    }]}/> : null}
    {state.routes.map((route,index)=>{
      const focused=state.index===index;
      const options=descriptors[route.key].options;
      const name=translate(String(options.tabBarLabel||options.title||route.name));
      const primary=route.name===primaryRoute;
      const press=()=>{
        const event=navigation.emit({type:'tabPress',target:route.key,canPreventDefault:true});
        if(event.defaultPrevented)return;
        if(primary)navigation.navigate(route.name,{...route.params,scanRequest:Date.now()});
        else if(!focused)navigation.navigate(route.name,route.params);
      };
      if (primaryRoute) return <GuardTab key={route.key} name={route.name}
        label={primary ? translate("Scan QR code") : name} selected={focused} primary={primary} onPress={press}
        size={available >= 320 ? 64 : 56} reduceMotion={reduceMotion}/>;
      const featured=route.name==='Shuttle';
      const icon=ICONS[route.name]||'apps';
      return <Pressable key={route.key} accessibilityRole="tab" accessibilityState={{selected:focused}}
        accessibilityLabel={name} onPress={press}
        style={({pressed})=>({
          width:`${100/columns}%`,minWidth:sizing.mobileTouchTarget,minHeight:sizing.headerHeight,
          alignItems:'center',justifyContent:'flex-start',gap:spacing.xs,
          paddingHorizontal:spacing.xs,paddingVertical:spacing.xs,borderRadius:radii.sm,
          backgroundColor:pressed?colors.hover:'transparent',
        })}>
        <View importantForAccessibility="no-hide-descendants"
          style={{height:32,justifyContent:'center'}}>
          <View style={{
            width:40,height:32,
            borderRadius:featured?radii.pill:radii.sm,alignItems:'center',justifyContent:'center',
            backgroundColor:featured?colors.primaryButton:focused?colors.surfaceAlt:'transparent',
          }}>
            <Ionicons name={focused||featured?icon:`${icon}-outline`} size={sizing.iconInline}
              color={featured?colors.primaryButtonText:focused?colors.brand:colors.textSecondary}/>
          </View>
        </View>
        <Text style={[typography.caption,{color:focused?colors.brand:colors.textSecondary,fontWeight:focused?'700':'400',textAlign:'center'}]}>{name}</Text>
      </Pressable>;
    })}
  </View>;
}

const guardStyles = StyleSheet.create({
  bar: { flexDirection: 'row', alignItems: 'stretch' },
  centerTab: { alignSelf: 'flex-start', justifyContent: 'center', alignItems: 'center' },
  halo: { position: 'absolute' },
  scanButton: {
    alignItems: 'center', justifyContent: 'center', elevation: 5,
    shadowOffset: { width: 0, height: 3 }, shadowOpacity: 0.24, shadowRadius: 7,
  },
  sideTab: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  label: { textAlign: 'center', fontSize: 11, lineHeight: 15 },
});
