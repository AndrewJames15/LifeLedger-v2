import { translate } from '../../language';
import React from 'react';
import { View, Text, Pressable, useColorScheme } from 'react-native';
import { getAdminMobileDesign } from '../../design/adminDesignTokens';
import { useAppearance, resolveAppearance } from '../../appearance';

function ErrorFallback({ onRetry }) {
  // This boundary sits outside ThemeProvider, so subscribe to the same saved preference.
  const choice = useAppearance(s => s.choice);
  const system = useColorScheme();
  const {colors,spacing,radii,typography} = getAdminMobileDesign(resolveAppearance(choice,system));
  return <View style={{flex:1,justifyContent:'center',padding:spacing.xl,backgroundColor:colors.background}}>
    <Text accessibilityRole="header" style={[typography.pageTitle,{color:colors.text}]}>{translate("Something went wrong")}</Text>
    <Text style={[typography.body,{color:colors.textSecondary,marginVertical:spacing.lg}]}>
      {translate("Try again to reload LifeLedger.")}
    </Text>
    <Pressable accessibilityRole="button" onPress={onRetry}
      style={{backgroundColor:colors.primaryButton,padding:spacing.lg,borderRadius:radii.md,minHeight:48,justifyContent:'center'}}>
      <Text style={[typography.button,{color:colors.primaryButtonText,textAlign:'center'}]}>{translate("Try again")}</Text>
    </Pressable>
  </View>;
}

export class V2ErrorBoundary extends React.Component {
  state = { crashed:false };
  static getDerivedStateFromError() { return { crashed:true }; }
  componentDidCatch(error, info) { console.error('[LifeLedger V2] UI exception', error?.message, info?.componentStack); }
  render() {
    if (!this.state.crashed) return this.props.children;
    return <ErrorFallback onRetry={()=>this.setState({crashed:false})}/>;
  }
}
