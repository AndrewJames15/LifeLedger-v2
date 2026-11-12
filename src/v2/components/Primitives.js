import React from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useV2Theme } from '../design/ThemeProvider';
import { Button } from './Button';
import {openTutorial} from '../tutorial/navigation';

export function Header({title,subtitle,onBack,right,help=true}) {
  const {colors,typography,spacing,sizing}=useV2Theme();
  return <View style={{minHeight:sizing.headerHeight,flexDirection:'row',alignItems:'center',gap:spacing.sm}}>
    {onBack?<Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel="Back" hitSlop={8} style={{minWidth:48,minHeight:48,justifyContent:'center'}}><Ionicons name="arrow-back" size={24} color={colors.brand}/></Pressable>:null}
    <View style={{flex:1}}><Text accessibilityRole="header" style={[typography.pageTitle,{color:colors.text}]} numberOfLines={2}>{title}</Text>{subtitle?<Text style={[typography.caption,{color:colors.textSecondary}]}>{subtitle}</Text>:null}</View>
    {right}
    {help?<Pressable accessibilityRole="button" accessibilityLabel={`Explain ${title} buttons and module`} accessibilityHint="Opens a safe interactive tutorial" hitSlop={6} onPress={()=>openTutorial(title)} style={{width:48,height:48,alignItems:'center',justifyContent:'center'}}><Ionicons name="help-circle-outline" size={24} color={colors.brand}/></Pressable>:null}
  </View>;
}
export function Card({children,style}) {
  const {colors,radii,spacing,cardShadow}=useV2Theme();
  return <View style={[{backgroundColor:colors.surface,borderColor:colors.border,borderWidth:1,borderRadius:radii.lg,padding:spacing.lg},cardShadow,style]}>{children}</View>;
}
export function SectionHeader({title,action,onAction}) {
  const {colors,typography,spacing}=useV2Theme();
  return <View style={{minHeight:48,flexDirection:'row',justifyContent:'space-between',alignItems:'center',gap:spacing.sm}}>
    <Text accessibilityRole="header" style={[typography.sectionTitle,{color:colors.text,flex:1}]}>{title}</Text>
    {action?<Pressable onPress={onAction} accessibilityRole="button" disabled={!onAction} style={{minHeight:48,justifyContent:'center'}}><Text style={[typography.button,{color:colors.brand}]}>{action}</Text></Pressable>:null}
  </View>;
}
export function Badge({label,tone='neutral'}) {
  const {colors,radii,spacing,typography}=useV2Theme();
  const pair=colors.status[tone]||colors.status.neutral;
  return <View style={{backgroundColor:pair.background,borderRadius:radii.pill,alignSelf:'flex-start',paddingHorizontal:spacing.md,paddingVertical:spacing.xs}}>
    <Text style={[typography.caption,{color:pair.text,fontWeight:'600'}]}>{label}</Text>
  </View>;
}
export function ListItem({title,subtitle,icon,right,onPress}) {
  const {colors,typography,spacing}=useV2Theme();
  return <Pressable disabled={!onPress} onPress={onPress} accessibilityRole={onPress?'button':undefined} style={({pressed})=>({minHeight:56,flexDirection:'row',gap:spacing.md,alignItems:'center',paddingVertical:spacing.sm,borderBottomWidth:1,borderBottomColor:colors.border,opacity:pressed?0.7:1})}>
    {icon?<Ionicons name={icon} size={20} color={colors.brand}/>:null}
    <View style={{flex:1}}><Text style={[typography.body,{color:colors.text}]}>{title}</Text>{subtitle?<Text style={[typography.caption,{color:colors.textSecondary}]}>{subtitle}</Text>:null}</View>
    {right|| (onPress?<Ionicons name="chevron-forward" size={20} color={colors.textSecondary}/>:null)}
  </Pressable>;
}
export function EmptyState({title='Nothing here yet',description,action,onAction,icon='folder-open-outline'}) {
  const {colors,spacing,typography}=useV2Theme();
  return <View style={{padding:spacing.xl,gap:spacing.md,alignItems:'center'}}>
    <Ionicons name={icon} size={32} color={colors.textSecondary}/>
    <Text style={[typography.sectionTitle,{color:colors.text,textAlign:'center'}]}>{title}</Text>
    {description?<Text style={[typography.body,{color:colors.textSecondary,textAlign:'center'}]}>{description}</Text>:null}
    {action?<Button title={action} onPress={onAction}/>:null}
  </View>;
}
export function ErrorState({message='Unable to load this screen.',onRetry}) {
  return <EmptyState title="Something went wrong" description={message} icon="alert-circle-outline" action={onRetry?'Retry':undefined} onAction={onRetry}/>;
}
export function Skeleton({label='Loading…'}) {
  const {colors,spacing,typography}=useV2Theme();
  return <View style={{minHeight:64,alignItems:'center',justifyContent:'center',flexDirection:'row',gap:spacing.sm}}>
    <ActivityIndicator color={colors.brand}/><Text style={[typography.body,{color:colors.textSecondary}]}>{label}</Text>
  </View>;
}
export function QuickActionTile({icon='apps-outline',title,onPress}) {
  const {colors,spacing,radii,typography}=useV2Theme();
  return <Pressable onPress={onPress} disabled={!onPress} accessibilityRole="button" accessibilityLabel={title} style={({pressed})=>({minWidth:128,flexGrow:1,flexBasis:'45%',minHeight:96,borderWidth:1,borderColor:colors.border,borderRadius:radii.lg,backgroundColor:colors.surface,alignItems:'center',justifyContent:'center',padding:spacing.md,gap:spacing.sm,opacity:pressed?0.7:1})}>
    <Ionicons name={icon} size={24} color={colors.brand}/><Text style={[typography.button,{color:colors.text,textAlign:'center'}]}>{title}</Text>
  </Pressable>;
}
export function StatusCard({title,value,status='neutral',description}) {
  const {colors,spacing,typography}=useV2Theme();
  return <Card><View style={{gap:spacing.sm}}><Text style={[typography.caption,{color:colors.textSecondary}]}>{title}</Text>
    <Text style={[typography.pageTitle,{color:colors.text}]}>{value}</Text><Badge label={status} tone={status}/>
    {description?<Text style={[typography.body,{color:colors.textSecondary}]}>{description}</Text>:null}</View></Card>;
}
export function Tooltip({text}) {
  const {colors,typography,spacing}=useV2Theme();
  return <View accessibilityLabel={text} style={{padding:spacing.xs,flexDirection:'row',gap:spacing.xs,alignItems:'center'}}>
    <Ionicons name="information-circle-outline" size={20} color={colors.info}/><Text style={[typography.caption,{color:colors.textSecondary,flexShrink:1}]}>{text}</Text>
  </View>;
}
export function Stepper({steps=[],activeIndex=0}) {
  const {colors,spacing,typography}=useV2Theme();
  return <View style={{flexDirection:'row',gap:spacing.xs,justifyContent:'space-between'}}>
    {steps.map((step,i)=><View key={`${i}-${step}`} style={{flex:1,gap:spacing.xs}}>
      <View style={{height:4,backgroundColor:i<=activeIndex?colors.brand:colors.border,borderRadius:2}}/>
      <Text numberOfLines={2} style={[typography.caption,{color:i===activeIndex?colors.text:colors.textSecondary}]}>{step}</Text>
    </View>)}
  </View>;
}
