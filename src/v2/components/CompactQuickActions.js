/** Compact quick actions; large invisible touch areas retain accessibility. */
import React from 'react';
import { Pressable, Text, View, useWindowDimensions } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useV2Theme } from '../design/ThemeProvider';

export function CompactQuickActions({ actions, onSelect }) {
  const { colors } = useV2Theme();
  const { width } = useWindowDimensions();
  const columns = width < 390 ? 3 : width < 700 ? 4 : 6;
  return <View style={{flexDirection:'row',flexWrap:'wrap',marginHorizontal:-4}}>
    {actions.map(([title,icon,key]) => <View key={key} style={{
      width:(100 / columns)+'%',paddingHorizontal:4,paddingBottom:12,
    }}>
      <Pressable accessibilityRole="button" accessibilityLabel={title}
        onPress={()=>onSelect(key)} style={({pressed})=>({
          alignItems:'center',justifyContent:'flex-start',gap:6,
          minHeight:76,paddingHorizontal:2,paddingVertical:8,
          borderRadius:12,opacity:pressed?0.75:1,
        })}>
        <View style={{width:44,height:44,borderRadius:12,
          alignItems:'center',justifyContent:'center',backgroundColor:colors.surfaceAlt}}>
          <Ionicons name={icon} size={22} color={colors.brand}/>
        </View>
        <Text allowFontScaling style={{
          fontSize:14,lineHeight:20,color:colors.text,fontWeight:'600',textAlign:'center',
        }}>{title}</Text>
      </Pressable>
    </View>)}
  </View>;
}
