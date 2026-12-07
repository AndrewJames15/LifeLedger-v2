# Android capstone deployment

The EAS `defense` profile builds an installable Android APK with the JavaScript bundled. The app appears as **LifeLedger HOA** and uses its own Android package and sign-in callback. Both Resident and Guard use this build with their own staging accounts.

## Link the Expo project

In PowerShell from your Android repository, install the pinned project dependencies and link the checkout to the Expo project you own.

```powershell
npm.cmd ci
npx.cmd eas-cli@latest login
npx.cmd eas-cli@latest init
```

If EAS asks you to add its project ID manually, put the ID shown by EAS in `expo.extra.eas.projectId` in `app.json`. Commit the Expo project binding before building from another computer.

## Configure the Preview environment

In the linked Expo project, open **Environment variables** and add `EXPO_PUBLIC_SUPABASE_ANON_KEY` to **Preview** with the `sb_publishable_` key from **Life Ledger Staging**. This is the existing Expo variable name for the app's public client key. The `defense` profile already sets the staging URL.

For the embedded Android shuttle map, use `LIFELEDGER_ANDROID_MAPS_API_KEY` in the same environment if you have a Maps SDK for Android key. Restrict it in Google Cloud to `com.lifeledger.app.defense` and your defense build's signing certificate SHA-1. With the key omitted, residents can still use their current location or search for a shuttle pickup address.

For Google sign-in or password-reset links, add `lifeledger-defense://auth/callback` in the staging Supabase redirect allowlist. Keep the existing development and web redirects.

## Build and install

```powershell
npx.cmd eas-cli@latest build --platform android --profile defense
```

Select or generate the Android signing credentials when EAS asks for them. Use the APK download on the completed build page and install that same APK on the Resident and Guard demo phones. Open it with Metro stopped to confirm that it has its own bundle.

## Windows build fallback

Use a fresh checkout at a short path such as `C:\LLdef` on the machine with Android Studio and its build tools. Run these commands from that checkout.

```powershell
$env:LIFELEDGER_BUILD_VARIANT = 'defense'
$env:EXPO_PUBLIC_SUPABASE_URL = 'https://gwblgxlzlchwvdqpnqao.supabase.co'
$env:EXPO_PUBLIC_SUPABASE_ANON_KEY = Read-Host 'Paste the staging publishable key'
node .\scripts\check-defense-environment.cjs
npm.cmd ci
npx.cmd expo prebuild --platform android --no-install
.\android\gradlew.bat -p .\android app:assembleRelease
```

The generated template uses its test signing key and writes the rehearsal APK to `android\app\build\outputs\apk\release\app-release.apk`. Use one signing method on both demo devices so later APK updates can replace the installed copy.

## Check the demo

- Sign in to the Resident portal with a verified staging resident. Check facility availability and download a numbered HOA receipt.
- Open the Guard portal on the other phone. Claim an invitation for the confirmed Guard email if needed. Scan a Resident visitor QR, verify the person, and record entry and exit.
- Keep the Admin web session ready with the enrolled authenticator. Use the existing staging receipt and test records for the demonstration.

For direct payment rehearsal, connect [PayMongo test checkout](https://github.com/AndrewJames15/LifeLedger-HOA-Admin/blob/main/PAYMONGO_DEFENSE_SETUP.md) to a sample dues charge. The checkout button appears on that charge after staging is configured.

Background phone alerts need the linked Expo/Firebase push configuration and a registered test device. Plan the core walkthrough around the in-app records until a phone receives a staging alert during rehearsal.

## Production Android profile

The EAS `production` profile selects the Life Ledger production URL and its own public key. Configure `EXPO_PUBLIC_SUPABASE_ANON_KEY` in the EAS Production environment using that project's publishable key.

The production app checks `hoa_ops_schema_ready` before sign-in. The production database needs the applicable feature migrations, including the visitor-pass compatibility changes and migrations 074–075. Confirm the schema difference and run the release checks on a test environment before the production rollout.

See the [EAS APK guide](https://docs.expo.dev/build-reference/apk/), [EAS environments](https://docs.expo.dev/eas/environment-variables/), and [Maps SDK setup](https://docs.expo.dev/versions/latest/sdk/map-view/).
