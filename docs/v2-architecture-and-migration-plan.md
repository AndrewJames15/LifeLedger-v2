# LifeLedger v2 — Proposed Architecture and Data-Preserving Migration Plan

**Design for approval, not implemented.** Location proposal: `C:\Projects\LL-v2` on Windows (new folder; old `C:\LL` untouched). Supabase target: verified *staging* only. No new database migration included.

## Navigation and role gates

```text
AppRoot
  SafeAreaProvider → ErrorBoundary → ThemeProvider → AuthProvider → NetworkProvider → ToastHost
  AuthGate (loading | signed-out | signed-in)
    SignedOutStack: PortalSelect / Login / Signup / ResetPassword
    SignedInGate: fetch/refresh server-confirmed HOA memberships
      Personal: PersonalTabs [Home, Finance, Business, Profile]
      Resident pending/not applied: AccountStatus/Verify + PersonalTools entry; no HOA data
      Resident active: ResidentTabs [Home, HOA, Finance, Business, Profile]
      Guard uninvited: StaffInvitation; no Guard operational screens
      Guard active: GuardTabs [Scan, Inside, Passes, Incidents, Profile]
      Rejected/suspended: AccountStatus only + safely available PersonalTools, no HOA access
  FullScreenStacks: PayNow / CameraScan / DocumentView / FormSheets / Recovery
```

All tabs must retain state. Full-screen flows hide tabs. Deep links and parameters resolve only **after** auth+membership checks. Personal mode has no HOA tab. Guard has no Finance, Business, payments or Resident HOA navigation path, including via deep links. A user can change portal but never bypass backend role checks. Pending residents can use offline finance/business without mounting HOA services.

## Folder structure (proposal)

```text
LL-v2/
  App.js                       # providers and entry (or src/AppRoot.tsx)
  app.json                     # staging-safe development identity; existing scheme mapping
  assets/                      # existing branded icons and images
  src/
    app/                       # app bootstrap, error boundary, route gates
    navigation/                # route definitions, role tab sets, deep links
    design/                    # ONE adminTokens file, typography, icon mapping, theme
    components/                # Screen, Header, TabBar, Button, Card, FormField, Badge,
                               # Sheet, Modal, ConfirmDialog, Toast, Empty/Error/Skeleton,
                               # QuickActionTile, StatusCard, network notices
    hooks/                     # useAsyncAction, useNetwork, useRoleAccess
    auth/                      # facade over existing auth.js + secure storage + OAuth
    data/
      local/                   # COPY ORIGINAL db/schema.js, db/models.js, db/index.js
      sync/                    # COPY ORIGINAL db/sync.js, extrasSync.js and contracts
      stores/                  # move current store.js without changing persisted keys
    services/
      supabase/                # public-key staging client; existing signed-in session
      hoa/                     # repository facade over existing tables, RPCs, signed URLs
      notifications/           # personal local reminders, HOA resident push
    features/
      personal/                # dashboard, finance, grocery, budget, bills, etc.
      business/                # selling, food, rentals, services, freelance, other
      hoa/                     # resident role home and restricted service modules
      guard/                   # server-validated scan, inside, passes, incidents, shift
      profile/                 # logout, account status, settings, help/privacy
    utils/                     # formatters, non-UI helpers
  docs/
    feature-parity.md
    design-tokens-mapping.md
    screen-coverage.md
    mobile-test-report.md
    mobile-guide.md
```

**Library choice:** Reuse installed React Navigation 7 (bottom tabs + native stack), Zustand, WatermelonDB and Expo-compatible libraries. Do not add Expo Router, a second state manager, a large design framework, or another icon library. The Admin's 16 SVG paths can be rendered by the existing `react-native-svg` dependency.

## Single-source contracts

| Concern | Preserve exactly / contract |
|---|---|
| Local DB schema | WDB `appSchema(version:4)` with six existing table definitions, primary identifiers, column types, model decorators, and SQLite adapter name |
| Core sync | Same `sync-pull` and `sync-push` Edge Function request/response envelope, with existing user and timestamp logic |
| Extras | Exactly the `EXTRA_KEYS` from `src/store.js`, per-user `lifeledger:extras:<uid>`, and Supabase `user_extras.payload` JSON; do not silently reserialize IDs or dates |
| Auth | Supabase session persisted by `secureAuthStorage`, email/password, reset, Google callback, deep-link parsing; one reactive auth state entry |
| HOA | Existing RLS, RPC signatures, storage paths and role checks; never embed a service-role key |
| Appearance | One admin token module + single provider; first launch uses device preference, explicit Light/Dark persists; no exposed System option |
| Offline | Finance/Business allowed from local data with valid saved identity; HOA never grants/approves offline, no private HOA persistence |

## Data-preservation plan: the highest-risk workstream

**Do not copy the old app's entire `src` blindly. Port by bounded feature with golden-record comparisons.**

1. **Freeze and inventory:** back up source, record current local app package name and schema version, account identifier, core six-table record counts/IDs and extras-key presence for test users. Never include private data in support artifacts or screenshots.
2. **Verify cloud truth:** after connectivity returns, confirm `sync-pull`/`sync-push` and `user_extras` updates for *each test account*. Compare counts, unique IDs, transaction totals, grocery trip associations, bill/debt payment links, and JSON extra keys. An empty cloud does **not** prove local records are empty.
3. **Parallel testing:** build v2 with **distinct development package ID** (e.g. `com.lifeledger.v2.dev`) so it can run beside old LifeLedger. This uses a separate private sandbox, so signed-in cloud data may sync into v2, **but unsynced old-local data will not transfer**. Do not assert otherwise.
4. **Preserve unsynced data:** if old-local-only records exist, plan either (a) an *update-in-place* release using the original Android package identifier, signing identity, SQLite schema v4 and storage keys, or (b) an explicitly consented, encrypted and validated legacy export/import bridge. Do not distribute an unencrypted backup of financial data.
5. **No destructive upgrade:** do not change WDB schema versions or migrate SQLite until a real migration is written and tested on a copy of the database. `expo start -c` clears JavaScript bundler cache only, not stored data; uninstall/clear storage is **not** a migration step.
6. **Cutover gates:** compare old vs v2 record IDs, per-account counts, monthly totals and `user_extras` keys; verify offline edits then reconnect/sync, sign-out and a second account isolation test. Only after these pass should a production package using the old application ID be considered.
7. **Rollback:** keep old `C:\LL` source, old signed build and a tested database-recovery plan; do not claim APK downgrade can recover a database after a destructive schema migration.

**Google OAuth concern:** A parallel debug package can have a different Android identifier, yet the custom URL scheme and Supabase allowlist need review. Confirm exact redirect behavior for the development build before changing auth configuration.

## v2 UI role blueprints (design to approve later)

| Role | Tabs | Home top area | Authorization principle |
|---|---|---|---|
| Normal | Home · Finance · Business · Profile | Finance summary, upcoming bills, goals, quick actions, optional address verification | No HOA tabs or HOA private calls |
| Resident active | Home · HOA · Finance · Business · Profile | Name/unit, dues/status, Pay now, six quick actions, announcements, collection, finance snapshot | Server-confirmed active resident membership; private HOA online only |
| Guard active | Scan · Inside · Passes · Incidents · Profile | Large Scan action, verification outcome, latest checks | Server-confirmed active guard membership, scans always require server validation |
| Pending/rejected/suspended | Account Status + permitted Personal tools | Clear next step and sign-out | Never enter restricted HOA/Guard routes |

Admin UI tokens use the exact current forest-green palette documented in `design-tokens-mapping.md`. Adapt web 44px controls to **mobile 48dp min taps**. Existing portal names and labels remain recognizable. Preserve status badge tones and never suggest residents can cast binding online election votes.

## Security & approval gates

- The verified staging Supabase URL is **not** embedded in any generated source, plan or report. Environment files contain only public `EXPO_PUBLIC_*` values and are not included in exports.
- **No SQL in Phase 0.** If strict applicant subdivision/phase dropdown lists require a new RPC, propose **migration 032 or later** (since 029–031 already exist), explicitly quantify the privacy cost of address enumeration, and obtain approval before application. The old exact-address lookup remains the safe default.
- Test active/pending/rejected/suspended members; guards with/without staff code; second-account access; offline HOA denial; push registration/unregistration; payment/QR RLS; no cached HOA secrets.
- Any new design batch includes source backup, dry-run, syntax/lint, emulator QA, precise rollback, feature-parity entry status and a new user approval gate.

## Phase approval checklist

- [ ] Review this plan and the parity inventory.
- [ ] Provide a current **source-only** `C:\LL` snapshot (no `.env`, database, private files, `node_modules` or build outputs) before Phase 1.
- [ ] Confirm that `C:\LL` remains the fallback while v2 is built in `C:\Projects\LL-v2`.
- [ ] Explicitly authorize Phase 1 foundation and the initial data-preservation verification.
