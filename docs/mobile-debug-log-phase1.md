# LifeLedger v2 — Phase 1 login-touch investigation

**Basis:** `LifeLedger_v2_Standalone_Complete_Source_2026-11-10.zip` (archived v2 source). Your Windows `C:\LLv2` files and Android emulator have not been accessed.

## Current evidence (source inspection, not an on-device reproduction)

| Test area | Source finding | Classification | Patch approach |
| --- | --- | --- | --- |
| Portal selection | `src/hoa/portalState.js` called `await AsyncStorage.setItem()` **before** `set({mode})` | Confirmed asynchronous navigation dependency; not proof of the user's first-tap symptom | Update the UI state immediately, then persist the preference. No authorization depends on this choice. |
| Personal Sign in / Sign up | `src/screens/AuthScreens.js` sets `busy=true` and clears it **after** awaiting an auth request, without `finally` | Confirmed busy-flag defect if the request throws | Existing `useAsyncAction` controls busy and resets in `finally`, with synchronous double-tap lock |
| Forgot Password / Update Password | Same lack of `finally` | Confirmed busy-flag defect | Same shared async action; show timeout/error feedback |
| HOA Sign in / Sign up | Existing `finally` clears busy, but login uses a separate Pressable and lacks UI deadline | Partial implementation | Use shared Button and useAsyncAction; log request lifecycle |
| Google OAuth cancel | `src/oauth.js` returned `{error:null}` for browser cancellation; auth layer treated no error as true | Confirmed canceled-versus-success ambiguity | Return `cancelled:true`, respect it in auth store, do not treat browser return as HOA authorization |
| Google OAuth timeout | `openAuthSessionAsync` could remain pending without deadline | Confirmed missing timeout | 90-second browser deadline; try dismissing browser; shared Google action always resets in finally |
| Auth initialization | `getSession()` and `onAuthStateChange` both update the same store; late storage result could overwrite newer events | Confirmed race possibility; actual occurrence not established | Prevent late `getSession` result overwriting an observed auth event. Keep one subscription and unsubscribe on unmount |
| Auth navigation | `AuthNavigation` is keyed by portal mode; root navigation is conditional on auth session | Design appears correct from source; device timing unverified | Diagnostic log for portal, session, initializing flags; no new navigator added |
| Touch overlays | Toast overlay has `pointerEvents="box-none"`; toast content has `pointerEvents="none"` | No blocking overlay found in inspected source | No change |
| Keyboard taps | Login screens already use `keyboardShouldPersistTaps="handled"` | Already implemented | No change |
| Heavy JS / sync | Finance initialization is guarded behind signed-in state | No direct login-thread blocker established | No change |

### Behavior tested in isolated JavaScript harness

- Portal state switches before an unresolved AsyncStorage write resolves: **PASS**.
- Return to portal state switches before an unresolved AsyncStorage removal resolves: **PASS**.
- Google cancel and browser dismiss return `cancelled` without calling `setSession`: **PASS**.
- Google OAuth success still calls Supabase `setSession`: **PASS**.
- UI request deadlines resolve normally and reject on timeout: **PASS**.
- TypeScript parser accepted 79 JS/JSX project files: **PASS**.

### Not tested

- Tapping each login control 10 times on Android, without reloading.
- Google OAuth in actual development build, cancel/timeout/offline conditions.
- Small/large screen visual check or keyboard/overlay hit-testing.
- Supabase real login and refresh under staging (no credentials supplied).
- Actual original user report: **root cause of first-tap failure has not yet been proved on the emulator**.

## Debug logs to collect

In VS Code terminal, run `cd C:\LLv2` then `npx.cmd expo start --dev-client -c`. After opening the v2 app, tap a Portal tile, Personal/HOA Sign in, Google, Forgot Password, Sign up, Show password, Back, and Choose a different portal. Watch Metro for lines beginning `[LL][AuthTap]`.

Expected examples (no credentials should appear):

```
[LL][AuthTap] Portal Personal LifeLedger :: onPress fired
[LL][AuthTap] Portal choice :: navigation called :: personal
[LL][AuthTap] Root navigator :: state changed :: portal=personal; session=no; loading=no
[LL][AuthTap] Personal Sign in :: onPress fired
[LL][AuthTap] Personal Sign in :: request started
[LL][AuthTap] Personal Sign in :: request finished
[LL][AuthTap] Personal Sign in :: state reset
```

Interpretation:
- **No `onPress fired`:** touch is being intercepted or button is disabled/not mounted. Capture screenshot and native view hierarchy before changing auth business logic.
- **`onPress fired` but no `navigation called`:** inspect the handler, state and storage event.
- **`navigation called` but no root state change:** inspect Zustand store subscription and router re-render.
- **`request started` but no `request finished` or `failed`:** OAuth/browser/network promise is stalled; check airplane mode, DNS and redirect config.
- **`state reset` followed by dead buttons:** inspect navigation remount, overlays and screen focus.

**Do not share passwords, tokens, complete OAuth callback URLs, or `.env` files.** Only share the `[LL][AuthTap]` lines and the first sanitized error.

### Safety and rollout

The patch targets `C:\LLv2` **only**. It does not modify SQL, HOA Admin web app, staging Supabase data, WatermelonDB schema/sync, finance/business state, membership RPCs, or role checks. It requires restarting Metro with `-c`; no native rebuild if a v2 development build is already installed. A native build remains necessary if the v2 app has never been successfully installed on the emulator.

**Approval gate:** Treat Phase 1 as **pending device verification** until logs demonstrate the actual root cause and the ten-tap checklist passes. Phase 2 (app-wide bug hunt) and Phase 3 (usability redesign) have not started.
