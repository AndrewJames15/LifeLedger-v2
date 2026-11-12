import { synchronize } from '@nozbe/watermelondb/sync';
import NetInfo from '@react-native-community/netinfo';
import { database } from './index';
import { supabase } from '../lib/supabase';

let syncing = false;

/** Push/pull once. Safe to call anytime — no-ops if offline or signed out. */
export async function runSync() {
  if (syncing) return;
  const net = await NetInfo.fetch();
  if (!net.isConnected) return;

  const { data: { session } } = await supabase.auth.getSession();
  if (!session) return;

  syncing = true;
  try {
    await synchronize({
      database,
      pullChanges: async ({ lastPulledAt }) => {
        const { data, error } = await supabase.functions.invoke('sync-pull', {
          body: { last_pulled_at: lastPulledAt ?? 0 },
        });
        if (error) throw error;
        return { changes: data.changes, timestamp: data.timestamp };
      },
      pushChanges: async ({ changes }) => {
        const { error } = await supabase.functions.invoke('sync-push', { body: { changes } });
        if (error) throw error;
      },
    });
  } catch (e) {
    // Offline mid-sync, expired token, etc. — just retry on the next trigger.
    console.warn('[LifeLedger] Sync failed, will retry:', e?.message || e);
  } finally {
    syncing = false;
  }
}

/**
 * Starts listening for reconnects and a periodic timer.
 * `onSynced` is called after every successful sync so the caller can
 * refresh its in-memory state from the local DB (e.g. after a pull
 * brought in changes made on another device).
 * Returns a cleanup function.
 */
export function startSyncListeners(onSynced) {
  const unsubscribeNet = NetInfo.addEventListener((state) => {
    if (state.isConnected) runSync().then(onSynced).catch(() => {});
  });
  const interval = setInterval(() => {
    runSync().then(onSynced).catch(() => {});
  }, 120000); // every 2 minutes while the app is open

  return () => {
    unsubscribeNet();
    clearInterval(interval);
  };
}
