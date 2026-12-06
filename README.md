# LifeLedger Android

LifeLedger connects residents and security guards at North Fields Executive Village with the HOA Admin web panel. The admin panel manages staff access, resident records, HOA services, and payment verification.

## Set up the Android development build

Use Android Studio with an emulator or a connected Android phone. From this repository in PowerShell, copy the example environment file and open it.

```powershell
Copy-Item .env.example .env
notepad .env
```

Set `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` to the staging project URL and its public publishable or anon key. The setup script checks the staging URL.

```powershell
powershell -ExecutionPolicy Bypass -File .\setup-v2.ps1
```

After pulling a JavaScript update, start Metro for the installed development build.

```powershell
npx.cmd expo start --dev-client --clear
```

For the installable APK used in the capstone defense, follow the [Android deployment guide](docs/CAPSTONE_DEPLOYMENT.md).

## Check each portal

| Portal | What to check |
| --- | --- |
| Resident | Sign in with an approved property-linked account. Check Home, HOA, Shuttle, Contacts, and Profile. Open a notification, request a document, view facility availability, and walk through the two-step vehicle sticker form. |
| Resident payments | In **HOA → Charges & dues**, check the balance and payment submission. After admin approval, open **HOA → Payment receipts** and use **Download PDF** on a numbered receipt. Choose an Android folder and open the saved file. |
| Guard | Sign in with an active HOA guard assignment. In **Scan**, verify a resident's visitor QR and record entry. In **Inside**, record the exit. In **Passes**, review the shuttle queue, generate the driver pickup QR, and use **Share map link**. |
| HOA Admin web | Review the resident's vehicle documents, facility reservation, and submitted payment. Confirm that approvals and payment verification appear in the resident app. |

On a small Android screen, check the calendar, form buttons, and tab labels in light and dark modes. Test background phone alerts on a build configured for Expo push notifications.

## Run the source checks

```powershell
npm.cmd run check:source
npm.cmd run check:sms-auth
npm.cmd run check:list-controls
node scripts/collection-schedule-smoke.cjs
node scripts/resident-dates-smoke.cjs
node scripts/resident-payments-smoke.cjs
```

For Google sign-in, add `lifeledger-v2://auth/callback` to the staging Supabase Auth redirect URLs and configure the staging Google provider. Use the Android development build to check the redirect.
