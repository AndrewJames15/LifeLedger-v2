/**
 * LifeLedger shared, guarded touch primitive. React Native dp >= 48.
 * Preserves existing handlers; no navigation or API logic belongs here.
 */
import { translate } from '../language';
import React, { useCallback, useRef, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, Text, View } from 'react-native';
import { C, LAYOUT, RADII, SPACE, TYPE } from '../theme';

/** All presses share a visible pressed state and an in-flight lock for promises. */
export function ReliablePressable({ onPress, disabled = false, loading = false, children,
  style, accessibilityLabel, onError, ...props }) {
  const locked = useRef(false);
  const [pending, setPending] = useState(false);
  const blocked = disabled || loading || pending;
  const press = useCallback(async event => {
    if (locked.current || blocked || !onPress) return;
    locked.current = true;
    try {
      const result = onPress(event);
      if (result && typeof result.then === 'function') {
        setPending(true);
        await result;
      }
    } catch (error) {
      if (onError) onError(error);
      else Alert.alert(translate("Action could not finish"), error?.message || 'Please try again.');
    } finally {
      locked.current = false;
      setPending(false);
    }
  }, [onPress, onError, blocked]);
  return <Pressable {...props}
    accessibilityRole={props.accessibilityRole || 'button'}
    accessibilityLabel={accessibilityLabel || props.accessibilityLabel}
    accessibilityState={{ ...props.accessibilityState, disabled: blocked, busy: loading || pending }}
    disabled={blocked || !onPress}
    onPress={press}
    style={state => [
      { minHeight: LAYOUT.touchMinHeight, justifyContent: 'center' },
      typeof style === 'function' ? style(state) : style,
      state.pressed && !blocked ? { opacity: 0.78 } : null,
      blocked ? { opacity: 0.55 } : null,
    ]}>{children}</Pressable>;
}

export function ReliableActionButton({ label, onPress, disabled, loading, variant = 'primary',
  accessibilityLabel, onError }) {
  const secondary = variant === 'secondary' || variant === 'ghost';
  const danger = variant === 'danger';
  const textColor = danger ? C.danger : secondary ? C.ink : C.onButton;
  const bg = danger ? C.dangerDim : variant === 'ghost' ? C.card : secondary ? C.primaryDim : C.button;
  return <ReliablePressable onPress={onPress} disabled={disabled} loading={loading}
    accessibilityLabel={accessibilityLabel || label} onError={onError}
    style={{ minHeight: LAYOUT.touchMinHeight, borderWidth:secondary || danger ? 1 : 0,
      borderColor: danger ? C.danger : C.line, backgroundColor:bg,
      borderRadius:RADII.md, paddingHorizontal:SPACE.lg, paddingVertical:SPACE.md,
      alignItems:'center', flexDirection:'row', justifyContent:'center', gap:SPACE.sm }}>
    {loading ? <ActivityIndicator color={textColor}/> : null}
    <Text maxFontSizeMultiplier={1.3}
      style={{fontSize:TYPE.sm,fontWeight:'700',color:textColor,textAlign:'center',flexShrink:1}}>{label}</Text>
  </ReliablePressable>;
}
