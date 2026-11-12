# LifeLedger v2 — combined standalone build report

**Delivery:** single source ZIP, not a sequence of patch installers. **Staging only.** Original `C:\LL`, HOA Admin website, migrations, and original Android application remain untouched.

## Sources consolidated

- Full archived LifeLedger mobile application (including WatermelonDB v4 tables, `src/store.js`, `user_extras`, Supabase auth and HOA RPCs).
- Combined Google login, guided verification and resident status patch.
- Admin-matched login design patch.
- HOA Resident admin-matched UI primitives and common palette patch.
- Shared Profile / Settings Log out and touch repair patch.
- V2 foundation components, provider and design tokens.
- New active v2 role tabs, Home/HOA/Finance/Profile hubs, direct HOA module routing, and guarded offline/member states.

Business-layer module source (store, schema, models, sync, Supabase RPC handlers) has not been rewritten. Admin site files are **not part of the mobile ZIP**.

## Active routes by role

| Role | Bottom tabs | Protected detail routes |
|---|---|---|
| Personal | Home / Finance / Business / Profile | Money, Bills, Grocery, Budget, Savings, Debts, Subscription, Household, Checklists, Apartment, Insights, Planner, Assistant, Afford, Life cost, Settings, Security, Help |
| Resident | Home / HOA / Finance / Business / Profile | HOA Dues, Receipts, Announcements, Garbage, Elections, Officers, Notifications, Service Requests, Bookings, Vehicle Stickers, Visitor Passes, Delivery Gate Pass, Documents, plus all personal routes |
| Guard (active only) | Scan / Inside / Passes / Incidents / Profile | Account Security, Help, Privacy, About, Settings; **no finance/Business/HOA payment routes** |
| Guard without active membership | Staff invitation / account status and Log out | No guarded Scan/Passes workflows mounted |

The admin web groups are reused within the Resident HOA module grid: **Community**, **Facilities & Scheduling**, **Finance**, **Operations**. Admin-only settings and data are not copied into Resident/Guard modules.

## Verification actually performed in this build environment

- `TypeScript createSourceFile(..., ScriptKind.JSX)` parsed all `src/*.js`, `App.js` and `LegacyApp.js` without syntax errors.
- All static relative JS module imports resolve within the source project.
- Existing archived finance schema and storage implementation are present in the ZIP.
- All ZIP entries checked for path traversal and absolute paths.
- `.env` and secret credentials are excluded; `.env.example` contains a placeholder public key.
- No existing SQL migration or admin website source was modified.

**Not performed:** `npm install` (this environment cannot reach npm), Metro bundling, `expo run:android`, login or Google OAuth, RPC responses, on-device gestures, 360dp/tablet screenshots, RLS multi-user tests, or offline airplane-mode tests. Treat all app screens as **Partial / unverified**, not Done.

## Differences and limitations

1. The source archive is from November 9, 2026. It may not include additional private edits you made later directly in `C:\LL`. The standalone app is assembled from source archives and available patch packages, not from your Windows folder.
2. New v2 UI shell and dashboards follow the HOA Admin design. Some individual legacy finance/Business/HOA forms are retained to keep their original mutations and offline behavior intact; a full design-system purge of all hardcoded style values is **not complete**.
3. HOA location catalog migration 032 is unapproved; list-only cascading address selection is unavailable under existing RLS. No schema change is assumed.
4. V2's independent app ID prevents accidental overwrite of old local records but does **not** transfer those records. Cloud-only or unsynced record parity needs validation.
5. The existing WatermelonDB v4 schema does not partition records by account. V2 locks finance data to the first signed-in account on this installation until a safe reviewed migration exists.
6. A single native build is needed for development installation; this package includes no precompiled APK.
7. Native Android dialogs, camera scanning and third-party dependencies cannot be behaviorally verified off-device.

## Device acceptance is required before production use

Follow `docs/mobile-test-checklist.md`. Do not move production users to v2 until the original device records are backed up, account transitions are privacy-tested, Google OAuth callbacks and RPC access are verified, and all role screen flows pass on-device.
