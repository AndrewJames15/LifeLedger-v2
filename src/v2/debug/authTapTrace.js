/** Phase 1 diagnostics. Logs only action names and lifecycle states—never credentials, tokens, emails or codes. */
export function authTrace(action, phase, detail = '') {
  if (typeof __DEV__ !== 'undefined' && __DEV__) {
    console.info(`[LL][AuthTap] ${action} :: ${phase}${detail ? ` :: ${detail}` : ''}`);
  }
}

/** UI deadline, not a cancellation of the underlying Supabase request. Session changes remain server-authoritative. */
export async function authWithDeadline(action, operation, timeoutMs = 25000) {
  let timer;
  authTrace(action, 'request started');
  try {
    const result = await Promise.race([
      Promise.resolve().then(operation),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('This request is taking too long. Check your connection and try again.')), timeoutMs);
      }),
    ]);
    authTrace(action, 'request finished');
    return result;
  } catch (error) {
    authTrace(action, 'request failed', error?.name === 'Error' ? 'error' : 'exception');
    throw error;
  } finally {
    if (timer) clearTimeout(timer);
  }
}
