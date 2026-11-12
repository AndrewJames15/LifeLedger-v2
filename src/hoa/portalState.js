/** Local UI preference only. Authorizations come from Supabase RLS and HOA RPCs. */
import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { authTrace } from '../v2/debug/authTapTrace';

const KEY = 'lifeledger:access-portal:v1';
const MODES = ['personal', 'resident', 'guard'];

export const usePortalMode = create((set) => ({
  mode: null,
  ready: false,
  hydrate: async () => {
    try {
      const stored = await AsyncStorage.getItem(KEY);
      set({ mode: MODES.includes(stored) ? stored : null, ready: true });
    } catch (_) {
      // A storage outage must not prevent a sign-in or grant any permissions.
      set({ mode: null, ready: true });
    }
  },
  choose: async (mode) => {
    if (!MODES.includes(mode)) throw new Error('Invalid LifeLedger portal');
    // A UI choice is not an authorization: update synchronously instead of waiting for disk IO.
    set({ mode });
    authTrace('Portal choice', 'navigation called', mode);
    try { await AsyncStorage.setItem(KEY, mode); }
    catch (_) { authTrace('Portal choice', 'preference save failed'); }
  },
  switchPortal: async () => {
    set({ mode: null });
    authTrace('Switch portal', 'navigation called');
    try { await AsyncStorage.removeItem(KEY); }
    catch (_) { authTrace('Switch portal', 'preference removal failed'); }
  },
}));
