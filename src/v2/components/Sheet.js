import React, { useState } from 'react';
import { KeyboardAvoidingView, Modal as RNModal, Platform, Pressable, ScrollView, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useV2Theme } from '../design/ThemeProvider';
import { FormField } from './Forms';
import { Button } from './Button';
export function BottomSheet({visible,onClose,title,children}) {
  const {colors,spacing,radii,typography}=useV2Theme();
  return <RNModal visible={!!visible} transparent onRequestClose={onClose||(()=>{})} animationType="slide" statusBarTranslucent>
    <KeyboardAvoidingView behavior={Platform.OS==='ios'?'padding':undefined} style={{flex:1}}>
      <Pressable onPress={onClose} style={{flex:1,backgroundColor:'rgba(18,30,45,0.65)'}} accessibilityLabel="Close sheet"/>
      <View style={{maxHeight:'80%',backgroundColor:colors.surface,borderTopLeftRadius:radii.xl,borderTopRightRadius:radii.xl,padding:spacing.xl}}>
        <View style={{flexDirection:'row',alignItems:'center',justifyContent:'space-between',marginBottom:spacing.md}}>
          <Text accessibilityRole="header" style={[typography.sectionTitle,{flex:1,color:colors.text}]}>{title}</Text>
          <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel="Close" style={{minWidth:48,minHeight:48,alignItems:'center',justifyContent:'center'}}><Ionicons name="close" size={24} color={colors.text}/></Pressable>
        </View>
        {children}
      </View>
    </KeyboardAvoidingView>
  </RNModal>;
}
export const AppModal=BottomSheet;
export function ConfirmDialog({visible,title='Confirm',message,onCancel,onConfirm,confirmLabel='Confirm',danger=false}) {
  const {colors,spacing,typography}=useV2Theme();
  return <BottomSheet visible={visible} onClose={onCancel} title={title}>
    <Text style={[typography.body,{color:colors.textSecondary,marginBottom:spacing.xl}]}>{message}</Text>
    <View style={{gap:spacing.sm}}><Button title={confirmLabel} variant={danger?'danger':'primary'} onPress={onConfirm}/><Button title="Cancel" variant="secondary" onPress={onCancel}/></View>
  </BottomSheet>;
}
/** Selection-only searchable list, deliberately no free-text fallback. */
export function ComboBox({label,value,options=[],onChange,disabled=false,placeholder='Choose an option',error,clearable=true}) {
  const [visible,setVisible]=useState(false);
  const [query,setQuery]=useState('');
  const {colors,radii,spacing,typography}=useV2Theme();
  const normalized=options.map(x=>typeof x==='string'?{value:x,label:x}:x);
  const shown=normalized.filter(x=>String(x.label).toLowerCase().includes(query.trim().toLowerCase())).sort((a,b)=>String(a.label).localeCompare(String(b.label),undefined,{numeric:true,sensitivity:'base'}));
  const selected=normalized.find(x=>x.value===value);
  return <View>
    <Text style={[typography.label,{color:colors.text,marginBottom:spacing.xs}]}>{label}</Text>
    <Pressable accessibilityRole="button" accessibilityLabel={label}
      accessibilityValue={{text:selected?.label||placeholder}} accessibilityState={{disabled,expanded:visible}}
      onPress={()=>{setQuery('');setVisible(true);}} disabled={disabled}
      style={({pressed})=>({
        minHeight:48,flexDirection:'row',alignItems:'center',gap:spacing.sm,
        paddingVertical:spacing.sm,paddingHorizontal:spacing.md,borderRadius:radii.md,
        borderWidth:1,borderColor:colors.inputBorder,backgroundColor:colors.inputBackground,
        opacity:disabled||pressed?0.65:1
      })}>
      <Text style={[typography.body,{flex:1,color:selected?colors.text:colors.textSecondary}]}>{selected?.label||placeholder}</Text>
      <Ionicons name="chevron-down" size={18} color={colors.brand}/>
    </Pressable>
    {error?<Text style={[typography.caption,{color:colors.status.danger.text}]}>{error}</Text>:null}
    <BottomSheet visible={visible} onClose={()=>setVisible(false)} title={label}>
      <FormField label="Search" value={query} onChangeText={setQuery} placeholder="Search options"/>
      <ScrollView keyboardShouldPersistTaps="handled" style={{maxHeight:300,flexShrink:1}}>
        {!shown.length?<Text style={[typography.body,{color:colors.textSecondary,padding:spacing.lg}]}>No matching options.</Text>:null}
        {shown.map(x=><Pressable key={String(x.value)} onPress={()=>{onChange?.(x.value);setVisible(false);}} accessibilityRole="button" accessibilityState={{selected:x.value===value}} style={{minHeight:48,paddingVertical:spacing.md,justifyContent:'center',borderBottomWidth:1,borderBottomColor:colors.border}}>
          <Text style={[typography.body,{color:colors.text}]}>{x.label}{x.value===value?'  ✓':''}</Text>
        </Pressable>)}
      </ScrollView>
      {clearable?<Button variant="ghost" title="Clear selection" onPress={()=>{onChange?.(null);setVisible(false);}}/>:null}
    </BottomSheet>
  </View>;
}
export const Select=ComboBox;
