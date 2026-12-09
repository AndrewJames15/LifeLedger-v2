import { translate } from '../../language';
import React from 'react';
import { View, Text } from 'react-native';
import { useV2Theme } from '../design/ThemeProvider';
import { useV2Network } from '../services/NetworkProvider';
import { Button } from './Button';
export function OfflineBanner() {
  const {online}=useV2Network();
  const {colors,spacing,typography}=useV2Theme();
  if(online!==false) return null;
  return <View style={{backgroundColor:colors.status.pending.background,padding:spacing.md,borderRadius:12}}>
    <Text style={[typography.body,{color:colors.status.pending.text}]}>{translate("You're offline. HOA services require internet access.")}</Text>
  </View>;
}
export function OnlineOnlyNotice({onRetry}) {
  const {online,refresh}=useV2Network();
  const {colors,spacing,typography}=useV2Theme();
  if(online!==false) return null;
  return <View style={{backgroundColor:colors.noticeError.background,padding:spacing.lg,borderRadius:12,gap:spacing.sm}}>
    <Text style={[typography.body,{color:colors.noticeError.text}]}>{translate("No connection. HOA services need internet access.")}</Text>
    <Button title={translate("Retry")} onPress={onRetry||refresh}/>
  </View>;
}
