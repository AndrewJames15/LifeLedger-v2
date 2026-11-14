/** Compact information-only record row. Existing actions stay in children. */
import React from 'react';
import { Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useV2Theme } from '../design/ThemeProvider';

const normalize = value => String(value ?? '').replace(/_/g, ' ').trim();
const toneFor = value => {
  const status = normalize(value).toLowerCase();
  if (/^(approved|released|verified|completed|paid|active|confirmed)$/.test(status)) return 'success';
  if (/^(rejected|cancelled|revoked|expired|denied)$/.test(status)) return 'danger';
  if (/^(pending|submitted|needs info|in progress|awaiting|unpaid)$/.test(status)) return 'pending';
  return 'neutral';
};

export function CompactRecordRow({ title, subtitle, status, date, icon = 'document-text-outline', children }) {
  const { colors } = useV2Theme();
  const label = normalize(status);
  const tone = colors.status?.[toneFor(status)] || colors.status?.neutral;
  const body = { fontSize:16, lineHeight:24, color:colors.text };
  const secondary = { fontSize:14, lineHeight:20, color:colors.textSecondary };
  return <View style={{
    paddingVertical:12, gap:8, borderBottomWidth:1, borderBottomColor:colors.border,
  }}>
    <View style={{ flexDirection:'row', alignItems:'flex-start', gap:12 }}>
      <View style={{
        width:40,height:40,borderRadius:12,backgroundColor:colors.surfaceAlt || colors.surface,
        alignItems:'center',justifyContent:'center',
      }}>
        <Ionicons name={icon} size={20} color={colors.brand}/>
      </View>
      <View style={{flex:1,minWidth:0,gap:4}}>
        <Text style={[body,{fontWeight:'700'}]}>{title}</Text>
        {subtitle ? <Text style={secondary}>{subtitle}</Text> : null}
        {date ? <Text style={secondary}>{date}</Text> : null}
      </View>
      {label ? <View style={{
        maxWidth:'40%',borderRadius:999,paddingHorizontal:10,paddingVertical:6,
        backgroundColor:tone?.background || colors.surface,
      }}>
        <Text style={{
          fontSize:14,lineHeight:20,textAlign:'center',fontWeight:'600',
          color:tone?.text || colors.text,
        }}>{label}</Text>
      </View> : null}
    </View>
    {children ? <View style={{paddingLeft:0,gap:8}}>{children}</View> : null}
  </View>;
}
