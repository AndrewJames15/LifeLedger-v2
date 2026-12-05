import React from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { useAsyncAction } from '../hooks/useAsyncAction';
import { useV2Theme } from '../design/ThemeProvider';
import { useToast } from './Toast';
export function Button({title,children,onPress,variant='primary',disabled=false,loading:externalLoading=false,style,icon}) {
  const { colors, spacing, radii, typography, sizing }=useV2Theme();
  const toast=useToast();
  const {run,loading}=useAsyncAction(onPress,e=>toast.show(e?.message||'Unable to finish. Try again.','error'));
  const busy=loading||externalLoading;
  const isDanger=variant==='danger';
  const bg=variant==='primary'?colors.primaryButton:variant==='secondary'?colors.secondaryButton:isDanger?colors.danger:'transparent';
  const fg=variant==='primary'?colors.primaryButtonText:variant==='secondary'?colors.secondaryButtonText:isDanger?colors.primaryButtonText:colors.brand;
  return <Pressable onPress={run} disabled={disabled||busy||!onPress} accessibilityRole="button" accessibilityState={{disabled:disabled||busy,busy}}
    hitSlop={4} style={({pressed})=>[{minHeight:sizing.mobileTouchTarget,borderRadius:radii.md,alignItems:'center',justifyContent:'center',paddingHorizontal:spacing.lg,paddingVertical:spacing.sm,flexDirection:'row',gap:spacing.sm,backgroundColor:bg,borderWidth:variant==='outline'?1:0,borderColor:colors.border,opacity:disabled?0.5:pressed?0.8:1},style]}>
    {busy?<ActivityIndicator color={fg}/>:<>{icon?<View>{icon}</View>:null}<Text style={[typography.button,{color:fg,textAlign:'center',flexShrink:1}]}>{title||children}</Text></>}
  </Pressable>;
}
