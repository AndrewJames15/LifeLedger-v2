/**
 * LifeLedger HOA Admin-matched presentation primitives.
 * Presentation-only: no Supabase client, mutations, membership logic, or local finance data.
 * The existing Admin design tokens are the source of truth.
 */
import { translate } from '../language';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator, Alert, Platform, Pressable, ScrollView, Text, TextInput,
  ToastAndroid, View, useColorScheme,
} from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import { Ionicons } from '@expo/vector-icons';
import { useAppearance, resolveAppearance } from '../appearance';
import {
  adminColors, adminRadii, adminShadows, adminSizing, adminSpacing, adminTypography,
} from '../design/adminDesignTokens';
import { AdminAlignedIcon } from '../design/AdminAlignedIcons';

function useAdminStyle() {
  const choice = useAppearance(state => state.choice);
  const deviceMode = useColorScheme();
  const dark = resolveAppearance(choice, deviceMode) === 'dark';
  return { colors: dark ? adminColors.dark : adminColors.light, dark };
}

/** Prevents duplicate taps and releases loading state on both success and failure. */
export function useAsyncAction(action) {
  const actionRef = useRef(action);
  actionRef.current = action;
  const running = useRef(false);
  const [busy, setBusy] = useState(false);
  const run = useCallback(async (...args) => {
    if (running.current) return;
    running.current = true;
    setBusy(true);
    try { return await actionRef.current?.(...args); }
    catch (error) {
      Alert.alert(translate("Unable to complete action"), error?.message || translate("Check your connection and try again."));
    } finally {
      running.current = false;
      setBusy(false);
    }
  }, []);
  return { run, busy };
}

const secondaryVerb = /^(refresh|share|hide|close|cancel|upload|mark as read|choose receipt|add another|remove material)/i;
export function HOAButton({ title, onPress, disabled = false, loading = false, variant, icon }) {
  const { colors } = useAdminStyle();
  const { run, busy } = useAsyncAction(onPress);
  const isBusy = loading || busy;
  const blocked = disabled || isBusy || !onPress;
  const treatment = variant || (secondaryVerb.test(String(title || '')) ? 'secondary' : 'primary');
  const destructive = treatment === 'danger';
  const ghost = treatment === 'ghost';
  const secondary = treatment === 'secondary' || ghost;
  const backgroundColor = destructive ? colors.status.danger.background
    : ghost ? 'transparent' : secondary ? colors.secondaryButton : colors.primaryButton;
  const textColor = destructive ? colors.status.danger.text
    : secondary ? colors.secondaryButtonText : colors.primaryButtonText;
  return <Pressable
    accessibilityRole="button" accessibilityLabel={String(title || 'Action')}
    accessibilityState={{ disabled: blocked, busy: isBusy }}
    disabled={blocked} onPress={run}
    style={({ pressed }) => ({
      minHeight: adminSizing.mobileTouchTarget, minWidth: adminSizing.mobileTouchTarget,
      paddingHorizontal: adminSpacing.lg, paddingVertical: adminSpacing.sm,
      borderRadius: adminRadii.md, backgroundColor,
      borderWidth: secondary || destructive ? adminSizing.borderWidth : 0,
      borderColor: destructive ? colors.status.danger.text : secondary ? colors.inputBorder : backgroundColor,
      alignItems: 'center', justifyContent: 'center', flexDirection: 'row',
      gap: adminSpacing.sm, marginVertical: adminSpacing.xs,
      opacity: disabled || !onPress ? 0.55 : pressed ? 0.8 : 1,
    })}>
    {isBusy ? <ActivityIndicator color={textColor} importantForAccessibility="no" /> :
      icon ? <AdminAlignedIcon name={icon} color={textColor} size={adminSizing.iconInline} /> : null}
    <Text style={{ ...adminTypography.button,
      color: textColor, flexShrink: 1, textAlign: 'center' }}>{title}</Text>
  </Pressable>;
}

export function HOACard({ title, children, help, icon }) {
  const { colors, dark } = useAdminStyle();
  return <View style={{
    backgroundColor: colors.surface, borderWidth: adminSizing.borderWidth,
    borderColor: colors.border, borderRadius: adminRadii.lg,
    padding: adminSpacing.lg, marginBottom: adminSpacing.lg, gap: adminSpacing.sm,
    ...(dark ? adminShadows.cardDark : adminShadows.cardLight),
  }}>
    {title ? <View style={{ flexDirection: 'row', alignItems: 'center',
      gap: adminSpacing.md, marginBottom: adminSpacing.xs }}>
      {icon ? <AdminAlignedIcon name={icon} size={adminSizing.iconInline} color={colors.brand} /> : null}
      <Text accessibilityRole="header"
        style={{ ...adminTypography.sectionTitle, color: colors.text, flex: 1 }}>{title}</Text>
      {help ? <Pressable accessibilityRole="button" accessibilityLabel={`Help: ${title}`}
        onPress={() => Alert.alert(title, help)}
        style={{ minWidth: adminSizing.mobileTouchTarget, minHeight: adminSizing.mobileTouchTarget,
          paddingHorizontal: adminSpacing.sm, justifyContent: 'center', alignItems: 'center' }}>
        <Text style={{ ...adminTypography.caption, color:colors.brand, fontWeight:'700' }}>{translate("Help")}</Text>
      </Pressable> : null}
    </View> : null}
    {children}
  </View>;
}

export function HOAHeading({ children }) {
  const { colors } = useAdminStyle();
  return <Text accessibilityRole="header"
    style={{ ...adminTypography.sectionTitle, color: colors.text, marginBottom: adminSpacing.sm }}>{children}</Text>;
}
export function HOAMuted({ children }) {
  const { colors } = useAdminStyle();
  return <Text style={{
    ...adminTypography.body, color: colors.textSecondary, marginVertical: adminSpacing.xs,
  }}>{children}</Text>;
}
export function HOAStrong({ children }) {
  const { colors } = useAdminStyle();
  return <Text style={{
    ...adminTypography.body, fontWeight: '700', color: colors.text,
  }}>{children}</Text>;
}
export function HOAChoice({ selected = false, onPress, children }) {
  const { colors } = useAdminStyle();
  return <Pressable accessibilityRole="button" accessibilityState={{ selected }} onPress={onPress}
    style={({pressed}) => ({ minHeight: adminSizing.mobileTouchTarget, justifyContent: 'center',
      padding: adminSpacing.md, marginVertical: adminSpacing.xs,
      borderRadius: adminRadii.md, borderWidth: 1,
      borderColor: selected ? colors.brand : colors.border,
      backgroundColor: selected ? colors.surfaceAlt : colors.surface,
      opacity: pressed ? 0.8 : 1,
    })}>
    <Text style={{ ...adminTypography.body,
      fontWeight: selected ? '700' : '400', color: colors.text }}>{children}</Text>
  </Pressable>;
}

function statusTone(value) {
  const t = String(value || '').toLowerCase();
  if (/overdue|expired/.test(t)) return 'overdue';
  if (/denied|not authorized|rejected|revoked|suspended|inactive|not approved/.test(t)) return 'danger';
  if (/approved|paid|verified|ready|enabled|active|completed|released/.test(t)) return 'success';
  if (/pending|review|submitted|waiting|not reviewed|draft/.test(t)) return 'pending';
  return 'neutral';
}
export function HOAStatus({ children, tone }) {
  const { colors } = useAdminStyle();
  const text = React.Children.toArray(children).filter(x=>typeof x === 'string' || typeof x === 'number').join('');
  const pal = colors.status[tone || statusTone(text)] || colors.status.neutral;
  return <View style={{ alignSelf:'flex-start', backgroundColor:pal.background,
    paddingHorizontal:adminSpacing.md, paddingVertical:adminSpacing.sm,
    borderRadius:adminRadii.pill, marginVertical:adminSpacing.sm }}>
    <Text style={{ ...adminTypography.caption,
      fontWeight:'700', color:pal.text }}>{children}</Text>
  </View>;
}

export function HOAInput({ label, helper, error, multiline, style, onFocus, onBlur, ...props }) {
  const { colors } = useAdminStyle();
  const [focused, setFocused] = useState(false);
  const fieldLabel = label || (typeof props.placeholder === 'string' ? props.placeholder : null);
  return <View style={{ marginBottom: adminSpacing.sm }}>
    {fieldLabel ? <Text style={{
      ...adminTypography.label, color: colors.text, marginBottom: adminSpacing.xs,
    }}>{fieldLabel}</Text> : null}
    <TextInput {...props} multiline={multiline}
      accessibilityLabel={label || props.accessibilityLabel || fieldLabel || 'HOA input'}
      placeholderTextColor={colors.textSecondary}
      selectionColor={colors.focus}
      onFocus={event => { setFocused(true); onFocus?.(event); }}
      onBlur={event => { setFocused(false); onBlur?.(event); }}
      textAlignVertical={multiline ? 'top' : 'center'}
      style={[{ minHeight: multiline ? adminSizing.hoaMultilineMinHeight : adminSizing.mobileTouchTarget,
        maxHeight: multiline ? adminSizing.hoaMultilineMaxHeight : undefined, width:'100%',
        borderWidth: adminSizing.borderWidth, borderColor: error ? colors.status.danger.text : focused ? colors.focus : colors.inputBorder,
        borderRadius: adminRadii.md, backgroundColor:colors.inputBackground,
        color: colors.text, ...adminTypography.input, paddingHorizontal:adminSpacing.md,
        paddingVertical:adminSpacing.sm }, style]}/>
    {error || helper ? <Text accessibilityRole={error?'alert':undefined} accessibilityLiveRegion={error?'polite':undefined}
      style={{ ...adminTypography.caption,
        color:error?colors.status.danger.text:colors.textSecondary,
        minHeight:adminTypography.caption.lineHeight, marginTop:adminSpacing.xs }}>
      {error || helper}
    </Text> : null}
  </View>;
}

export function HOAStat({ label, value }) {
  const { colors } = useAdminStyle();
  return <View style={{ flexGrow:1, flexBasis:'44%', minWidth:adminSizing.hoaStatMinWidth, backgroundColor:colors.background,
    borderRadius:adminRadii.md, borderWidth:1, borderColor:colors.border,
    padding:adminSpacing.md, gap:adminSpacing.xs }}>
    <Text style={{ ...adminTypography.caption, color:colors.textSecondary }}>{label}</Text>
    <Text style={{ ...adminTypography.pageTitle, color:colors.text }}>{value}</Text>
  </View>;
}

export function HOAEmpty({ message }) {
  const { colors } = useAdminStyle();
  return <View style={{ paddingVertical:adminSpacing.lg, alignItems:'center',
    gap:adminSpacing.sm, borderWidth:1, borderColor:colors.border,
    borderRadius:adminRadii.md, backgroundColor:colors.background }}>
    <AdminAlignedIcon name="file" color={colors.textSecondary} size={24}/>
    <Text style={{ ...adminTypography.body,
      color:colors.textSecondary, textAlign:'center', paddingHorizontal:adminSpacing.md }}>{message}</Text>
  </View>;
}

export function HOAPortalHeader({ title, backAction, right }) {
  const { colors, dark } = useAdminStyle();
  const selectAppearance = useAppearance(state => state.select);
  return <View style={{ minHeight:adminSizing.headerHeight,
    paddingHorizontal:adminSpacing.lg, paddingVertical:adminSpacing.sm,
    backgroundColor:colors.forest, flexDirection:'row', alignItems:'center',
    justifyContent:'space-between', gap:adminSpacing.md }}>
    <View style={{ minWidth:0, flex:1, gap:adminSpacing.xs }}>
      <Text maxFontSizeMultiplier={1.3} style={{ ...adminTypography.label,
        fontWeight:'700', color:colors.primaryButtonText }}>LifeLedger HOA</Text>
      <Text accessibilityRole="header" numberOfLines={2} maxFontSizeMultiplier={1.3}
        style={{...adminTypography.sectionTitle,color:colors.primaryButtonText}}>{title}</Text>
    </View>
    {backAction ? <Pressable accessibilityRole="button" accessibilityLabel={translate("Back")}
      onPress={backAction} style={{ minWidth:adminSizing.mobileTouchTarget,minHeight:adminSizing.mobileTouchTarget,alignItems:'center',justifyContent:'center',
        borderRadius:adminRadii.md,borderWidth:1,borderColor:colors.themeToggle.border }}>
      <Text style={{color:colors.primaryButtonText,...adminTypography.button}}>{translate("Back")}</Text>
    </Pressable> : null}
    <Pressable accessibilityRole="switch" accessibilityLabel={translate("Dark appearance")}
      accessibilityHint="Switch between Light and Dark mode"
      accessibilityState={{checked:dark}}
      onPress={() => selectAppearance(dark ? 'light' : 'dark').catch(error =>
        Alert.alert(translate("Could not change theme"), error?.message || translate("Try again.")))}
      style={{ minWidth:adminSizing.mobileTouchTarget,minHeight:adminSizing.mobileTouchTarget, alignItems:'center',justifyContent:'center' }}>
      <View style={{ width:adminSizing.themeSwitchWidth,height:adminSizing.themeSwitchHeight,
        borderRadius:adminRadii.pill, backgroundColor:colors.themeToggle.background,
        borderWidth:1,borderColor:colors.themeToggle.border, flexDirection:'row',
        alignItems:'center',justifyContent:'space-around' }}>
        <Ionicons name="sunny-outline" size={adminSizing.themeGlyph} color={colors.primaryButtonText}/>
        <Ionicons name="moon-outline" size={adminSizing.themeGlyph} color={colors.primaryButtonText}/>
        <View pointerEvents="none" style={{ position:'absolute',top:adminSizing.themeThumbInset,left:dark?adminSizing.themeThumbDarkLeft:adminSizing.themeThumbInset,
          width:adminSizing.themeThumbSize,height:adminSizing.themeThumbSize,borderRadius:adminRadii.pill,backgroundColor:colors.themeToggle.thumb }}/>
      </View>
    </Pressable>
    {right}
  </View>;
}

export function useHOAConnectivity() {
  const [online, setOnline] = useState(null);
  const last = useRef(null);
  const update = useCallback(snapshot => {
    // Avoid assuming online when Android has no usable transport.
    const next = snapshot?.isConnected === false || snapshot?.isInternetReachable === false
      ? false : snapshot?.isConnected === true ? true : null;
    if (last.current === false && next === true && Platform.OS === 'android') {
      ToastAndroid.show('Back online', ToastAndroid.SHORT);
    }
    last.current = next;
    setOnline(next);
  }, []);
  useEffect(() => {
    let mounted = true;
    const listener = NetInfo.addEventListener(s => { if (mounted) update(s); });
    NetInfo.fetch().then(s => { if (mounted) update(s); })
      .catch(() => { if (mounted) setOnline(false); });
    return () => { mounted = false; listener(); };
  }, [update]);
  const retry = useCallback(async () => {
    try { update(await NetInfo.fetch()); }
    catch { setOnline(false); }
  }, [update]);
  return { online, retry };
}
export function HOAOnlineOnlyNotice({ online, onRetry }) {
  const { colors } = useAdminStyle();
  return <View style={{ flex:1, padding:adminSpacing.lg, backgroundColor:colors.background }}>
    <HOACard title={online === null ? translate("Checking connection") : translate("Needs an internet connection")} icon="bell">
      <HOAMuted>{online === null
        ? 'Checking whether HOA services are available.'
        : 'HOA services are online only. Your personal Finance and Business data remain available offline.'}</HOAMuted>
      {online === null ? <ActivityIndicator color={colors.brand}/> : null}
      <HOAButton title={translate("Retry connection")} onPress={onRetry} variant="secondary"/>
    </HOACard>
  </View>;
}
