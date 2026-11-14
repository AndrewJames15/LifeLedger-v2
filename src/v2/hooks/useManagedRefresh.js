/**
 * Shared Resident / Field Staff pull-to-refresh controller.
 * Reuses existing authorized screen loaders; it never changes RPCs,
 * storage, role checks, or the contents of the screen.
 */
import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, RefreshControl } from 'react-native';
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
