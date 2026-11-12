import { useEffect } from 'react';
import * as Linking from 'expo-linking';
import { supabase } from './lib/supabase';
import { parseAuthParams } from './oauth';

/**
 * Listens for the app being opened via the configured Expo URL scheme — which
 * happens when the user taps the "reset your password" link in their email.
 * Calls onRecovery() once the session from that link is active, so the
 * caller can route to a "set new password" screen.
 */
export function useAuthDeepLinks(onRecovery) {
  useEffect(() => {
    const handle = async (url) => {
      const params = parseAuthParams(url);
      if (!params?.access_token || !params?.refresh_token) return;
      const { error } = await supabase.auth.setSession({
        access_token: params.access_token,
        refresh_token: params.refresh_token,
      });
      if (!error && params.type === 'recovery') onRecovery?.();
    };

    Linking.getInitialURL().then((url) => url && handle(url));
    const sub = Linking.addEventListener('url', (e) => handle(e.url));
    return () => sub.remove();
  }, []);
}
