/** Reusable auth link/card press surface with synchronous double-tap guard. */
import React from 'react';
import { Pressable } from 'react-native';
import { useAsyncAction } from '../hooks/useAsyncAction';
import { useToast } from './Toast';
import { authTrace } from '../debug/authTapTrace';

export function AuthPressable({ action, onPress, accessibilityLabel, disabled = false, style, children, hitSlop = 4, ...rest }) {
  const toast = useToast();
  const { run, loading } = useAsyncAction(async () => {
    authTrace(action, 'onPress fired');
    try { return await onPress?.(); }
    finally { authTrace(action, 'state reset'); }
  }, error => toast.show(error?.message || 'Action failed. Try again.', 'error'));
  return <Pressable {...rest} accessibilityRole="button" accessibilityLabel={accessibilityLabel || action}
    accessibilityState={{ disabled: disabled || loading, busy: loading }}
    onPress={run} disabled={disabled || loading} hitSlop={hitSlop}
    style={typeof style === 'function' ? state => style({ ...state, pressed: state.pressed && !loading }) : style}>
    {children}
  </Pressable>;
}
