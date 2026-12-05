import React, { useState } from 'react';
import { TextInput as NativeInput, Text, View } from 'react-native';
import { useV2Theme } from '../design/ThemeProvider';
export function FormField({label,helper,error,style,multiline=false,...props}) {
  const {colors,typography,spacing,radii,sizing}=useV2Theme();
  const [height,setHeight]=useState(0);
  return <View style={[{gap:spacing.xs},style]}>
    {label?<Text style={[typography.label,{color:colors.text}]}>{label}</Text>:null}
    <NativeInput accessibilityLabel={label} placeholderTextColor={colors.textSecondary}
      onContentSizeChange={multiline?e=>setHeight(e.nativeEvent.contentSize.height):undefined}
      multiline={multiline} textAlignVertical={multiline?'top':'center'}
      style={[typography.input,{minHeight:sizing.mobileTouchTarget,maxHeight:160,height:multiline?Math.max(64,Math.min(160,height+16)):undefined,borderWidth:1,borderColor:error?colors.danger:colors.inputBorder,borderRadius:radii.md,backgroundColor:colors.inputBackground,color:colors.text,paddingHorizontal:spacing.md,paddingVertical:spacing.sm}]} {...props}/>
    {error||helper?<Text accessibilityRole={error?'alert':undefined}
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
