import React from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View, useWindowDimensions } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useV2Theme } from '../design/ThemeProvider';
export function Screen({children,scroll=true,tabBarHeight=0,style,contentStyle,refreshControl}) {
  const { colors,spacing }=useV2Theme();
  const {width}=useWindowDimensions();
  const insets=useSafeAreaInsets();
  const gutter=width>=900?spacing.xxl:width>=480?spacing.xl:spacing.lg;
  return <SafeAreaView edges={['top','left','right']} style={[{flex:1,backgroundColor:colors.background},style]}>
    <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':undefined}>
      {scroll?<ScrollView keyboardShouldPersistTaps="handled" refreshControl={refreshControl} contentContainerStyle={[{paddingHorizontal:gutter,paddingTop:spacing.lg,paddingBottom:Math.max(insets.bottom,16)+tabBarHeight+spacing.xl,width:'100%',maxWidth:940,alignSelf:'center'},contentStyle]}>{children}</ScrollView>
        :<View style={[{flex:1,paddingHorizontal:gutter,paddingBottom:Math.max(insets.bottom,0)+tabBarHeight},contentStyle]}>{children}</View>}
    </KeyboardAvoidingView>
  </SafeAreaView>;
}
