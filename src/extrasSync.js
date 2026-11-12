import NetInfo from '@react-native-community/netinfo';
import { supabase } from './lib/supabase';

/** Reads the cloud copy. Returns null if there isn't one yet, or if we're offline/it fails. */
export async function pullExtras(userId) {
  const { data, error } = await supabase
    .from('user_extras')
    .select('payload, updated_at')
    .eq('user_id', userId)
    .maybeSingle();
  if (error || !data) return null;
  return { payload: data.payload, updatedAt: new Date(data.updated_at).getTime() };
}

/** Upserts the whole bundle. `updatedAt` is a client-generated ms timestamp — stored as-is, not server time. */
export async function pushExtras(userId, payload, updatedAt) {
  const { error } = await supabase
    .from('user_extras')
    .upsert({ user_id: userId, payload, updated_at: new Date(updatedAt).toISOString() }, { onConflict: 'user_id' });
  if (error) throw error;
}

export async function deleteExtras(userId) {
  await supabase.from('user_extras').delete().eq('user_id', userId);
}

// ---------------------------------------------------------------
// Keeps pulling on reconnect + a periodic timer, so a change made on
// a second device shows up here without needing to sign out/in again.
// ---------------------------------------------------------------
let interval = null;
let netUnsub = null;

export function startExtrasSyncListeners(userId, onPulled) {
  stopExtrasSyncListeners();
  const tryPull = async () => {
    const net = await NetInfo.fetch();
    if (!net.isConnected) return;
    const remote = await pullExtras(userId).catch(() => null);
    if (remote) onPulled(remote);
  };
  netUnsub = NetInfo.addEventListener((state) => { if (state.isConnected) tryPull(); });
  interval = setInterval(tryPull, 120000); // every 2 minutes, matching the core-table sync cadence
}

export function stopExtrasSyncListeners() {
  if (netUnsub) { netUnsub(); netUnsub = null; }
  if (interval) { clearInterval(interval); interval = null; }
}
