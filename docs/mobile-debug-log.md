# LifeLedger mobile debugging — Phase 1: touch and sign-out (2026-11-10)

**Device verification status: NOT TESTED.** These findings were reproduced by source
inspection of the 031 full-application archive with Combined Mobile, Admin Login V2,
and HOA Resident Batch1 applied in that order. The actual Windows `C:\LL` directory
must pass the installed dry-run. No full-app UI or Android taps are marked fixed.

## Source evidence and resolution

| Check in requested order | Evidence | Phase 1 change | Device verification |
|---|---|---|---|
| Overlay blocks taps | `src/AccountMenu.js` renders an Android `Modal` with full-screen backdrop. The former menu `onPress` closed the modal and immediately called an `Alert.alert` logout callback from `App.js` or `PersonalScreens.js`. That sequencing may hide the confirmation on Android, but cannot be proved without device logs. Other non-interactive page overlays were NOT confirmed as the cause. | Confirmation now **inside the same account menu modal**; profile/settings callbacks logged; backdrop remains interactive only for closing. | Pending |
| Buttons under bars | `App.js` HOA shell used `SafeAreaView` edges top/left/right but **not bottom**; `HOASettings` had a short scroll bottom gap. | HOA shell includes bottom edge; settings and shared screen scroll add bottom inset and content gap. | Pending |
| Hit area | `AccountMenu` trigger 40 × 40dp and menu rows minHeight 46. | Both are 48dp minimum; shared `ReliablePressable` and action button have minimum 48dp and pressed opacity. | Pending |
| Gesture / scroll | Shared `Screen` already uses `keyboardShouldPersistTaps="handled"`; `HOASettings` did not. No `react-native-gesture-handler` dependency is declared, so it was not added. | HOA Settings scroll gets `keyboardShouldPersistTaps="handled"`. Existing navigation remains. | Pending |
| Stuck state | `src/ui.js` shared `Btn` did not serialize asynchronous `onPress`; account/logout handlers differ by screen. | Shared `ReliablePressable` locks async submissions and resets in `finally`; all new sign-out actions share an auth-level lock. | Pending |
| Navigation timing | One Zustand `useAuth` and one NavigationContainer exist in `App.js`. Portal routing was manually repaired earlier in the user's copy; this phase deliberately does not change the root routing condition. | Logs when Profile menu is tapped and Profile mounts, plus sign-out lifecycle logs. | Pending |
| Silent sign-out failure | `src/auth.js` called default global `supabase.auth.signOut()`, threw on failure, and did not force-clear encrypted storage offline. Profile and HOASettings had **no** sign-out control. | Shared encrypted-session local clearance, Supabase local scope, best-effort push unregister, Profile + HOA Settings + Personal Settings + Security sign-out buttons, existing menu confirmation. | Pending |

## Important privacy / offline limitations

* `supabase.auth.signOut({scope:'local'})` keeps other device sessions intact. This is
  intentional and different from the old default **global** sign-out.
* When offline, this patch removes the **local encrypted token** and updates the
  **Zustand auth view**; it cannot revoke server refresh tokens or unregister a
  remote push token. The user should disable device notifications if a push
  cleanup warning appears. The cached token marker is retained for the original
  account to retry when online. Remote revocation is not falsely claimed.
* React component-local HOA member/charge/pass state should unmount when the
  session becomes null. Actual cross-account regression remains unverified.
* This patch **does not delete WatermelonDB or other offline financial records**.
  The existing SQLite per-user isolation and sync behavior must be tested
  separately before claiming multi-user privacy on the same device.
* If Expo SecureStore cannot erase the auth token, sign-out raises an error and
  the app DOES NOT incorrectly claim the session is cleared.
* Published Supabase auth-js offline-expired-session issue: https://github.com/supabase/supabase-js/issues/2795 . Check installed dependency behavior on the device.

## Reproduction and evidence capture

1. Start Metro with `npx.cmd expo start --dev-client -c` and open the existing Android development build; do not clear data.
2. From HOA home, tap the account icon. In Metro logs look for `[LifeLedger][Tap] AccountMenu.open`.
3. Tap **Profile**. Look for `AccountMenu.Profile` then `Profile mounted`.
4. Tap **Log out**, then cancel once. Confirm no sign-out log was printed.
5. Tap **Log out** and confirm. Look for `Sign out confirmed`, `sign-out handler started`, and `local session cleared; signed-out view available`. The login screen should appear.
6. Repeat on a signed-in Personal portal through More → Profile and Settings; then with a Guard account.
7. Repeat when offline (Airplane Mode, after starting the app while already signed in). Restart the app while still offline; the account must not be automatically restored from encrypted storage.
8. Watch for a notification warning when offline. Record if push notifications continue to arrive: no remote unregister is possible without connectivity.

No logging contains the user's email, password, auth token, HOA records or Supabase keys.

## Verification checklist (fill on an actual device)

| Screen / test | 360dp / light | 360dp / dark | large phone / light | large phone / dark | Notes |
|---|---|---|---|---|---|
| Account icon, ten taps (open/close each time) | Untested | Untested | Untested | Untested | |
| Profile menu, ten taps (return each time) | Untested | Untested | Untested | Untested | |
| Profile Settings and Security rows, ten taps | Untested | Untested | Untested | Untested | |
| HOA Settings: controls reachable above system bar | Untested | Untested | Untested | Untested | |
| Personal More → Profile and Settings | Untested | Untested | Untested | Untested | |
| Confirmation Cancel preserves session | Untested | Untested | Untested | Untested | |
| Profile Log out (online) returns to login | Untested | Untested | Untested | Untested | |
| HOA Settings Log out (online) returns to login | Untested | Untested | Untested | Untested | |
| Personal Settings Log out | Untested | Untested | Untested | Untested | |
| Offline Log out then app restart stays logged out | Untested | Untested | Untested | Untested | |
| Guard has no resident finance/business access | Untested | Untested | Untested | Untested | |
| Different-account sign-in no previous HOA data | Untested | Untested | Untested | Untested | |

## Phase boundary

**STOP before bottom-navigation Phase 2.** Verify and report the above results,
especially first-tap Profile access, logout confirmation, offline sign-out and
login restoration. If a tap is still missed, collect the logs plus screenshot
and repair based on that evidence rather than proposing another cosmetic change.

## Source-level validation of packaged repair

| Verification | Result | What this does / does not prove |
|---|---|---|
| Installer dry-run on reconstructed November 10 stack | PASS | Exact patch anchors found; no source writes |
| 11 modified/new JS and JSX files parsed with TypeScript JSX parser | PASS | Syntax only; no Android render/runtime |
| Mock Supabase logout: online success | PASS | Local store cleared; `scope:'local'` used |
| Mock Supabase logout: reported offline | PASS | No remote call; encrypted auth key deletion requested; local store cleared |
| Mock Supabase logout: failed network request | PASS | Local fallback activated; warning flag set |
| Mock Supabase logout: secure store deletion fails | PASS | Returns an error without claiming successful logout |
| Compatibility with manual `App.js` portal selection fix | PASS | Dry-run anchors unaffected by the user's known root-flow change |
| Existing HOA RPC calls, WatermelonDB sync, Supabase client and portal store | UNCHANGED | Compared byte-for-byte; not end-to-end-tested |
| Installer rollback | PASS | Original 13 files restored or new ones removed exactly |
| Modified-source safety stop | PASS | Unexpected AccountMenu change blocked before writing |
| Android emulator, touch tests, network interruption on device | NOT TESTED | Must be performed before Phase 1 approval |

**Root-cause classification:** The missing logout actions, smaller-than-required menu hit
areas, and offline sign-out failure path are **confirmed code defects**. Whether the
Modal/Alert timing is the cause of your particular Profile tap failure is a **hypothesis**, now
instrumented for proof with `[LifeLedger][Tap]` and `[LifeLedger][Screen]` logs.
