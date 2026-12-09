import { translate } from '../../language';
import React from 'react';
import { ActivityIndicator, Pressable, Text, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useMobileDesign } from '../design/ThemeProvider';
import { Button } from './Button';

export { AppHeader as Header } from '../../components/AppHeader';
export function Card({children,style}) {
  const {colors,radii,spacing,cardShadow}=useMobileDesign();
  return <View style={[{backgroundColor:colors.surface,borderColor:colors.border,borderWidth:1,borderRadius:radii.lg,padding:spacing.lg},cardShadow,style]}>{children}</View>;
}
export function SectionHeader({title,action,onAction}) {
  const {colors,typography,spacing,sizing}=useMobileDesign();
  const {width,fontScale}=useWindowDimensions();
  const stacked=Boolean(action)&&(width<sizing.compactWidth||fontScale>=sizing.largeFontScale);
  return <View style={{flexDirection:stacked?'column':'row',justifyContent:'space-between',alignItems:stacked?'flex-start':'center',gap:spacing.sm}}>
    <Text accessibilityRole="header" style={[typography.sectionTitle,{color:colors.text,flex:stacked?undefined:1,minWidth:0}]}>{title}</Text>
    {action?<Pressable onPress={onAction} accessibilityRole="button" accessibilityState={{disabled:!onAction}} disabled={!onAction}
      style={({pressed})=>({minHeight:sizing.mobileTouchTarget,minWidth:sizing.mobileTouchTarget,maxWidth:stacked?'100%':'42%',
        justifyContent:'center',paddingVertical:spacing.xs,paddingHorizontal:spacing.sm,backgroundColor:pressed?colors.surfaceAlt:'transparent'})}>
      <Text style={[typography.button,{color:colors.brand,textAlign:stacked?'left':'right'}]}>{action}</Text>
    </Pressable>:null}
  </View>;
}
export function Badge({label,tone='neutral'}) {
  const {colors,radii,spacing,typography}=useMobileDesign();
  const pair=colors.status[tone]||colors.status.neutral;
  return <View style={{backgroundColor:pair.background,borderRadius:radii.pill,alignSelf:'flex-start',paddingHorizontal:spacing.md,paddingVertical:spacing.xs}}>
      <Text style={[typography.label,{color:pair.text}]}>{label}</Text>
  </View>;
}
export function ListItem({title,subtitle,icon,right,onPress,divider=true}) {
  const {colors,typography,spacing,sizing}=useMobileDesign();
  return <Pressable disabled={!onPress} onPress={onPress} accessibilityRole={onPress?'button':undefined} style={({pressed})=>({minHeight:sizing.rowMinHeight,flexDirection:'row',gap:spacing.md,alignItems:'center',paddingVertical:spacing.md,borderBottomWidth:divider?1:0,borderBottomColor:colors.border,backgroundColor:pressed?colors.hover:'transparent'})}>
    {icon?<Ionicons name={icon} size={20} color={colors.brand}/>:null}
    <View style={{flex:1,gap:spacing.xs}}><Text style={[typography.body,{color:colors.text}]}>{title}</Text>{subtitle?<Text style={[typography.caption,{color:colors.textSecondary}]}>{subtitle}</Text>:null}</View>
    {right|| (onPress?<Ionicons name="chevron-forward" size={20} color={colors.textSecondary}/>:null)}
  </Pressable>;
}
export function EmptyState({title='Nothing here yet',description,action,onAction,icon='folder-open-outline'}) {
  const {colors,spacing,typography}=useMobileDesign();
  return <View style={{padding:spacing.xl,gap:spacing.md,alignItems:'center'}}>
    <Ionicons name={icon} size={32} color={colors.textSecondary}/>
    <Text style={[typography.sectionTitle,{color:colors.text,textAlign:'center'}]}>{title}</Text>
    {description?<Text style={[typography.body,{color:colors.textSecondary,textAlign:'center'}]}>{description}</Text>:null}
    {action?<Button title={action} onPress={onAction}/>:null}
  </View>;
}
export function ErrorState({message='Unable to load this screen.',onRetry}) {
  return <EmptyState title={translate("Something went wrong")} description={message} icon="alert-circle-outline" action={onRetry?translate("Retry"):undefined} onAction={onRetry}/>;
}
export function Skeleton({label='Loading…'}) {
  const {colors,spacing,typography}=useMobileDesign();
  return <View style={{minHeight:64,alignItems:'center',justifyContent:'center',flexDirection:'row',gap:spacing.sm}}>
    <ActivityIndicator color={colors.brand}/><Text style={[typography.body,{color:colors.textSecondary}]}>{label}</Text>
  </View>;
}
export function QuickActionTile({icon='apps-outline',title,onPress}) {
  const {colors,spacing,radii,typography,sizing}=useMobileDesign();
  const {width,fontScale}=useWindowDimensions();
  const singleColumn=width<sizing.compactWidth||fontScale>=sizing.largeFontScale;
  return <Pressable onPress={onPress} disabled={!onPress} accessibilityRole="button" accessibilityState={{disabled:!onPress}} accessibilityLabel={title}
    style={({pressed})=>({minWidth:0,flexGrow:1,flexBasis:singleColumn?'100%':'45%',minHeight:singleColumn?sizing.rowMinHeight:96,
      borderWidth:sizing.borderWidth,borderColor:colors.border,borderRadius:radii.lg,backgroundColor:pressed?colors.hover:colors.surface,
      flexDirection:singleColumn?'row':'column',alignItems:'center',justifyContent:singleColumn?'flex-start':'center',padding:spacing.md,gap:spacing.sm})}>
    <View importantForAccessibility="no-hide-descendants" style={{width:40,height:40,borderRadius:radii.md,backgroundColor:colors.surfaceAlt,alignItems:'center',justifyContent:'center'}}>
      <Ionicons name={icon} size={21} color={colors.brand}/>
    </View>
    <Text style={[typography.button,{color:colors.text,textAlign:singleColumn?'left':'center',flexShrink:1}]}>{title}</Text>
  </Pressable>;
}
export function StatusCard({title,value,status='neutral',description}) {
  const {colors,spacing,typography}=useMobileDesign();
  return <Card><View style={{gap:spacing.sm}}><Text style={[typography.caption,{color:colors.textSecondary}]}>{title}</Text>
    <Text style={[typography.pageTitle,{color:colors.text}]}>{value}</Text><Badge label={status} tone={status}/>
    {description?<Text style={[typography.body,{color:colors.textSecondary}]}>{description}</Text>:null}</View></Card>;
}
export function Tooltip({text}) {
  const {colors,typography,spacing}=useMobileDesign();
  return <View accessibilityLabel={text} style={{padding:spacing.xs,flexDirection:'row',gap:spacing.xs,alignItems:'center'}}>
    <Ionicons name="information-circle-outline" size={20} color={colors.info}/><Text style={[typography.caption,{color:colors.textSecondary,flexShrink:1}]}>{text}</Text>
  </View>;
}
export function Stepper({steps=[],activeIndex=0}) {
  const {colors,spacing,typography}=useMobileDesign();
  return <View style={{flexDirection:'row',gap:spacing.xs,justifyContent:'space-between'}}>
    {steps.map((step,i)=><View key={`${i}-${step}`} style={{flex:1,gap:spacing.xs}}>
      <View style={{height:4,backgroundColor:i<=activeIndex?colors.brand:colors.border,borderRadius:2}}/>
      <Text numberOfLines={2} style={[typography.caption,{color:i===activeIndex?colors.text:colors.textSecondary}]}>{step}</Text>
    </View>)}
  </View>;
}
