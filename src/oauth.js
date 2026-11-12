import * as WebBrowser from 'expo-web-browser';
import * as Linking from 'expo-linking';
import { supabase } from './lib/supabase';
import { authTrace } from './v2/debug/authTapTrace';

WebBrowser.maybeCompleteAuthSession();

// Where Supabase/Google send the user back to after sign-in — must be added
// to both Supabase's "Redirect URLs" allowlist and match app.json's "scheme".
export const redirectTo = Linking.createURL('auth/callback');

/**
 * Supabase auth redirects carry tokens as a URL fragment (#access_token=...)
 * or, for some flows, as query params. Pulls them out either way.
 * Relies on the URL/URLSearchParams polyfill loaded in src/lib/supabase.js.
 */
export function parseAuthParams(url) {
  if (!url) return null;
  const raw = url.includes('#') ? url.split('#')[1] : url.split('?')[1];
  if (!raw) return null;
  return Object.fromEntries(new URLSearchParams(raw));
}

/** Opens Google's sign-in page in a system browser tab, then signs the Supabase session in from the result. */
export async function signInWithGoogle() {
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: 'google',
    options: { redirectTo, skipBrowserRedirect: true },
  });
  if (error) return { error: error.message };

  if (!data?.url) return { error: 'Google sign-in could not start. Please try again.' };
  let timeoutHandle;
  let didTimeout = false;
  authTrace('Google OAuth', 'browser started');
  let result;
  try {
    result = await Promise.race([
      WebBrowser.openAuthSessionAsync(data.url, redirectTo),
      new Promise(resolve => {
        timeoutHandle = setTimeout(() => { didTimeout = true; resolve({ type: 'timeout' }); }, 90000);
      }),
    ]);
  } catch (_) {
    return { error: 'Could not complete Google sign-in. Check your connection and try again.' };
  } finally {
    if (timeoutHandle) clearTimeout(timeoutHandle);
    if (didTimeout) { try { WebBrowser.dismissAuthSession(); } catch (_) {} }
    authTrace('Google OAuth', 'browser finished');
  }
  if (result.type === 'timeout') return { error: 'Google sign-in timed out. Please try again.' };
  if (result.type === 'cancel' || result.type === 'dismiss') {
    authTrace('Google OAuth', 'cancelled');
    return { error: null, cancelled: true };
  }
  if (result.type !== 'success' || !result.url) {
    return { error: 'Google sign-in was not completed.' };
  }

  const params = parseAuthParams(result.url);
  if (!params?.access_token || !params?.refresh_token) {
    return { error: 'Could not complete Google sign-in.' };
  }

  const { error: sessionError } = await supabase.auth.setSession({
    access_token: params.access_token,
    refresh_token: params.refresh_token,
  });
  return { error: sessionError ? sessionError.message : null };
}
