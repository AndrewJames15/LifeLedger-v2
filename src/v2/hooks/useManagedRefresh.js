/**
 * Shared Resident / Field Staff pull-to-refresh controller.
 * Reuses existing authorized screen loaders; it never changes RPCs,
 * storage, role checks, or the contents of the screen.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Pressable, RefreshControl, Text, View } from 'react-native';
import React from 'react';
import { useIsFocused } from '@react-navigation/native';
import { useV2Theme } from '../design/ThemeProvider';

export function useManagedRefresh(load, { enabled = true } = {}) {
  const { colors } = useV2Theme();
  const focused = useIsFocused();
  const loadRef = useRef(load);
  loadRef.current = load;
  const busy = useRef(false);
  const mounted = useRef(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState(null);

  useEffect(() => {
    mounted.current = true;
    return () => { mounted.current = false; };
  }, []);

  const refresh = useCallback(async () => {
    if (busy.current || !mounted.current) return;
    busy.current = true;
    setRefreshing(true);
    setError('');
    try {
      // A successful loader must resolve; rejected loader keeps old data.
      await loadRef.current();
      if (mounted.current) setLastUpdated(new Date());
    } catch (_) {
      if (mounted.current) setError('Could not update. Try Again');
    } finally {
      busy.current = false;
      if (mounted.current) setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    if (!enabled || !focused) return;
    const subscription = AppState.addEventListener('change', next => {
      if (next === 'active') refresh();
    });
    return () => subscription.remove();
  }, [enabled, focused, refresh]);

  const refreshControl = <RefreshControl
    refreshing={refreshing} onRefresh={refresh} enabled={enabled}
    colors={[colors.brand]} tintColor={colors.brand}
    progressBackgroundColor={colors.surface}
  />;

  return { refresh, refreshing, error, clearError: () => setError(''),
    lastUpdated, refreshControl };
}

/** Small inline retry; the text stays light while touch height remains >=44dp. */
export function RefreshFailureNotice({ message, onRetry }) {
  const { colors } = useV2Theme();
  if (!message) return null;
  return <View style={{ flexDirection: 'row', alignItems: 'center', flexWrap: 'wrap',
    paddingHorizontal: 4, marginVertical: 8, gap: 8 }}>
    <Text style={{ fontSize: 14, lineHeight: 20, color: colors.textSecondary }}>
      {String(message).replace(/\\s*Try Again\\s*$/, '')}
    </Text>
    <Pressable accessibilityRole="button" accessibilityLabel="Try Again"
      onPress={onRetry} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 8 }}>
      <Text style={{ fontSize: 14, lineHeight: 20, fontWeight: '600', color: colors.brand }}>Try Again</Text>
    </Pressable>
  </View>;
}
