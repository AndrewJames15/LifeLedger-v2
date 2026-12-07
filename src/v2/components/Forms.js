import React, { useState } from 'react';
import { TextInput as NativeInput, Text, View } from 'react-native';
import { useV2Theme } from '../design/ThemeProvider';
export function FormField({label,helper,error,style,multiline=false,onFocus,onBlur,...props}) {
  const {colors,typography,spacing,radii,sizing}=useV2Theme();
  const [focused,setFocused]=useState(false);
  return <View style={[{gap:spacing.xs},style]}>
    {label?<Text style={[typography.label,{color:colors.text}]}>{label}</Text>:null}
    <NativeInput accessibilityLabel={label} placeholderTextColor={colors.textSecondary} selectionColor={colors.focus}
      multiline={multiline} textAlignVertical={multiline?'top':'center'}
      onFocus={event=>{setFocused(true);onFocus?.(event);}} onBlur={event=>{setFocused(false);onBlur?.(event);}}
      style={[typography.input,{
        minHeight: multiline ? sizing.hoaMultilineMinHeight : sizing.mobileTouchTarget,
        maxHeight: multiline ? sizing.hoaMultilineMaxHeight : undefined,
        borderWidth:sizing.borderWidth,borderColor:error?colors.status.danger.text:focused?colors.focus:colors.inputBorder,borderRadius:radii.md,
        backgroundColor:colors.inputBackground,color:colors.text,paddingHorizontal:spacing.md,paddingVertical:spacing.sm,
      }]} {...props}/>
    {error||helper?<Text accessibilityRole={error?'alert':undefined} accessibilityLiveRegion={error?'polite':undefined}
      style={[typography.caption,{color:error?colors.status.danger.text:colors.textSecondary}]}>{error||helper}</Text>:null}
  </View>;
}
export function PhoneInput({label='Mobile number',value='',onChangeText,...props}) {
  const digits=String(value).replace(/\D/g,'');
  const local=digits.startsWith('63')?digits.slice(2):digits.startsWith('0')?digits.slice(1):digits;
  return <FormField label={label} value={local} placeholder="9XX XXX XXXX" keyboardType="phone-pad" maxLength={10}
    onChangeText={text=>onChangeText?.('+63'+text.replace(/\D/g,'').slice(0,10))}
    helper="+63 · Enter your 10-digit mobile number" {...props}/>;
}
