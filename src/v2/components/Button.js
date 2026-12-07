import React, { useState } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { useAsyncAction } from '../hooks/useAsyncAction';
import { useV2Theme } from '../design/ThemeProvider';
import { useToast } from './Toast';
export function Button({title,children,onPress,variant='primary',disabled=false,loading:externalLoading=false,style,icon}) {
  const { colors, spacing, radii, typography, sizing }=useV2Theme();
  const toast=useToast();
  const {run,loading}=useAsyncAction(onPress,e=>toast.show(e?.message||'Unable to finish. Try again.','error'));
  const busy=loading||externalLoading;
  const blocked=disabled||busy||!onPress;
  const label=title||children;
  const [focused,setFocused]=useState(false);
  const isDanger=variant==='danger';
  const bg=variant==='primary'?colors.primaryButton:variant==='secondary'?colors.secondaryButton:isDanger?colors.status.danger.background:'transparent';
  const fg=variant==='primary'?colors.primaryButtonText:variant==='secondary'?colors.secondaryButtonText:isDanger?colors.status.danger.text:colors.brand;
  return <Pressable onPress={run} disabled={blocked} accessibilityRole="button"
    accessibilityLabel={typeof label==='string'?label:undefined} accessibilityState={{disabled:blocked,busy}}
    onFocus={()=>setFocused(true)} onBlur={()=>setFocused(false)}
    style={({pressed})=>[{
      minHeight:sizing.mobileTouchTarget,minWidth:sizing.mobileTouchTarget,borderRadius:radii.md,
      alignItems:'center',justifyContent:'center',paddingHorizontal:spacing.lg,paddingVertical:spacing.sm,
      flexDirection:'row',gap:spacing.sm,backgroundColor:bg,borderWidth:sizing.borderWidth,
      borderColor:focused?colors.focus:variant==='outline'?colors.inputBorder:isDanger?fg:bg,
      opacity:disabled||!onPress?0.55:pressed?0.8:1,
    },style]}>
    {busy?<ActivityIndicator color={fg} importantForAccessibility="no"/>:icon?<View importantForAccessibility="no-hide-descendants">{icon}</View>:null}
    <Text style={[typography.button,{color:fg,textAlign:'center',flexShrink:1}]}>{label}</Text>
  </Pressable>;
}
