# LifeLedger v2 — standalone Expo development application

This is a **single complete source-project ZIP**, not an installer or a patch for `C:\LL`. It includes the mobile source, role-based navigation, shared UI components, existing finance/business offline data layer, existing HOA RPC-backed workflows, assets, Expo configuration, a one-time setup script, and reference documents.

## 1. Unzip (do not overwrite your old app)

Extract the ZIP to a short path such as **`C:\LL-v2`**. Keep the old project at `C:\LL` and its installed Android app untouched. The new Android application ID is `com.lifeledger.app.v2dev`.

## 2. Configure your STAGING public key

In PowerShell:

```powershell
cd C:\LL-v2
Copy-Item .env.example .env
notepad .env
```

Set `EXPO_PUBLIC_SUPABASE_URL=https://gwblgxlzlchwvdqpnqao.supabase.co` and set `EXPO_PUBLIC_SUPABASE_ANON_KEY` to the **public anon/publishable key for this staging project**. Never put a service-role key, database password, private OAuth secret, or production URL in `.env`. `.env` is excluded from Git by `.gitignore`.

## 3. One-time installation and Android build

Start the Android Studio emulator. Use Node.js, Java JDK 17, Android SDK and Android Studio. Then:

```powershell
cd C:\LL-v2
powershell -ExecutionPolicy Bypass -File .\setup-v2.ps1
```

The script installs dependencies, aligns Expo SDK-compatible versions, applies the known WatermelonDB Android `BuildConfig` Gradle compatibility setting, checks source syntax, and runs the **new** Android development build. It does **not** scan, patch, or require any dry-run on `C:\LL`.

For later JavaScript-only changes, from `C:\LL-v2` run `npx.cmd expo start --dev-client -c`. A native rebuild is only necessary after changing native dependencies or native configuration.

The ZIP excludes `node_modules` (downloaded once during setup), generated `android/` and `ios/` directories, local database records, secrets and an APK. This is a React Native source project, not a compiled release APK.

## What is connected

- **Personal**: Home, Finance, Business, Profile; existing accounts, transactions, bills, grocery, budgets, goals, household, subscriptions, debts and related screens remain available through native tabs and detail routes.
- **Resident**: Home, HOA, Finance, Business, Profile. HOA Home and the module grid are RLS-backed and online only; active membership is checked before protected screens are mounted. Dues, document requests, bookings, delivery passes, visitor QR, stickers, notifications and election information reuse the existing HOA RPCs/queries.
- **Guard**: Scan, Inside, Passes, Incidents, Profile only for an **active** guard membership. An unapproved guard sees the invitation screen instead, with a visible Log out control. The original guarded QR lookup/check-in/check-out RPC logic is retained.
- **Authentication**: Existing Supabase email/password, reset, and Google sign-in UI retained; a shared confirmation-style Log out action is accessible from Profile.
- **Design**: HOA Admin green colors, dark palette, radii and type tokens; one saved Light/Dark choice with first-launch device appearance; accessible tab targets and safe-area handling.

## Data preservation and security

This v2 build uses a **different Android package ID**, so it cannot automatically read WatermelonDB or AsyncStorage records inside the old app's private storage. Never uninstall, clear, or reset the old app to migrate data. Cloud sync **does not guarantee** unsynced records are backed up.

The original WatermelonDB schema v4, models, sync functions, and `user_extras` store are included **without schema changes**. Since that schema lacks account-ID columns, v2 associates its new local finance workspace with the first signed-in user and **blocks a different account** from viewing those local records. For a second account, a reviewed multi-account data-transfer strategy is still required. This conservatively prevents cross-account data exposure; it does not delete user data.

All HOA features require internet and Supabase RLS/active membership. No HOA QR credentials or receipts are intentionally saved for offline authorization. Guard checks must never approve a QR pass when offline.

## Google OAuth configuration (one-time, external)

For the development build, authorize **`lifeledger-v2://auth/callback`** in Supabase **Authentication → URL Configuration → Redirect URLs**. In Google Cloud OAuth, the web application's authorized redirect URI points to **`https://gwblgxlzlchwvdqpnqao.supabase.co/auth/v1/callback`** (Supabase's callback, *not* the app custom scheme). Enable Google in the staging Supabase Auth providers with the appropriate client configuration. These settings are not done by the source ZIP. Expo Go and development builds have different URL behavior; use the development build for OAuth.

## Known limitations — important

- The complete source project was **syntax- and import-checked**, but not compiled or tapped on your emulator in this environment. **No screen is marked device-verified or Done**.
- The current HOA application-address catalog RPC is **proposed as migration 032** and has **not** been approved/applied. The existing guided verification form therefore retains a manual fallback; it never exposes an unrestricted property directory. No new SQL is bundled or applied.
- Several detailed finance/business/HOA forms retain their proven underlying screen implementation and styling while v2 provides the new shared shell, headers, role tabs and module entry points. A full pixel-by-pixel replacement of every legacy embedded form has **not** been verified. See `docs/BUILD_REPORT.md`.
- The previous app's device-only records are not automatically transferred, and login/OAuth/RLS need live staging credentials and real test users to verify.
- The included local WatermelonDB plugin may require platform-specific native build dependencies; the one-time setup handles the previously observed Android `BuildConfig` flag. Other local build-environment issues may require normal Android troubleshooting.

## Documents

See `docs/BUILD_REPORT.md`, `docs/mobile-test-checklist.md`, `docs/feature-parity.md`, `docs/design-tokens-mapping.md`, and `docs/screen-coverage.md`. No admin website code or SQL migration is altered.
